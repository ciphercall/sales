import { useState, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Th from "@/old/components/ui/print-table/Th.jsx";
import Td from "@/old/components/ui/print-table/Td.jsx";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import dayjs from "dayjs";
import FeedSalesReturnService from "@/services/FeedSalesReturnService.js";

const columns = [
  "ID",
  "FSR Id",
  "Return Date",
  "Invoice Date",
  "Feed Order",
  "Dealer",
  "Return Details",
  "TR Amount",
  "Discount(Rec)",
  "Return Purpose",
  "IsLabourBill",
  "Note",
  "Status",
];

const fmtMoney = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const PrintFeedSalesReturn = () => {
  const [salesreturns, setSalesReturns] = useState([]);
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function getAll(sp = null) {
    try {
      let saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1,
        limit = 1000;

      if (sp) {
        saleReturnId = sp.get("saleReturnId");
        filterSaleOrder = sp.get("filterSaleOrder");
        filterDealer = sp.get("filterDealer");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }

      const data = await new FeedSalesReturnService().getAll(
        saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );

      setSalesReturns(data.mergedData || []);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch feed sales return data");
    } finally {
      setLoading(false);
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    getAll(searchParams);
  }, []);

  // ------- Grouped Return Details -------
  const groupedReturnDetails = salesreturns.reduce((acc, sor) => {
    sor.sales_return_details?.forEach((detail) => {
      const productName = detail.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          rQty: 0,
          rBagQty: 0,
          totalPrice: 0,
          unit: detail?.unit?.name || "N/A",
        };
      }
      acc[productName].rQty += Number(detail.rQty) || 0;
      acc[productName].rBagQty += Number(detail.rBagQty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.rQty) || 0) * (Number(detail.salePrice) || 0);
    });
    return acc;
  }, {});

  const overallTotalQty = Object.values(groupedReturnDetails).reduce(
    (acc, p) => acc + (p?.rQty || 0),
    0,
  );
  const overallTotalBagQty = Object.values(groupedReturnDetails).reduce(
    (acc, p) => acc + (p?.rBagQty || 0),
    0,
  );

  // ------- TR Amount Total -------
  const totalTRAmount = salesreturns.reduce(
    (sum, fsr) => sum + Number(fsr?.totalReturnAmount || 0),
    0,
  );

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={print}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/old-feed-sales/feed-sales-returns">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      {/* <h2 className="mb-2 text-center text-xl font-bold">Feed Sales Return</h2> */}
      <br></br>
      <div className="mb-2 flex items-start justify-between">
        <div className="space-y-0.5 text-sm font-medium">
          {searchParams.get("saleReturnId") && (
            <div>
              SaleReturnId: <b>{searchParams.get("saleReturnId")}</b>
            </div>
          )}
          {searchParams.get("filterSaleOrderName") && (
            <div>
              Feed Order: <b>{searchParams.get("filterSaleOrderName")}</b>
            </div>
          )}

          {searchParams.get("filterDealerName") && (
            <div>
              Dealer: <b>{searchParams.get("filterDealerName")}</b>
            </div>
          )}
          {searchParams.get("filterChildCategoryName") && (
            <div>
              Category: <b>{searchParams.get("filterChildCategoryName")}</b>
            </div>
          )}
          {searchParams.get("filterProductName") && (
            <div>
              Product: <b>{searchParams.get("filterProductName")}</b>
            </div>
          )}
          {searchParams.get("filterStatus") && (
            <div>
              Status: <b>{searchParams.get("filterStatus")}</b>
            </div>
          )}
          {(searchParams.get("start") || searchParams.get("end")) && (
            <div>
              Date:
              <b>
                {" "}
                {searchParams.get("start") || "—"} to{" "}
                {searchParams.get("end") || "—"}
              </b>
            </div>
          )}
        </div>
        <h6 className="print-black text-center">Feed Sales Return</h6>
        <div className="w-24" />
      </div>
      {/* IMPORTANT: table-auto (NOT table-fixed) so width rules apply */}
      <table className="mt-4 min-w-full table-auto border-collapse border border-slate-600 dark:border-slate-700">
        {/* Make the 7th column (Return Details) wider */}
        <colgroup>
          {columns.map((_, idx) => (
            <col key={idx} className={idx === 6 ? "w-[260px]" : ""} />
          ))}
        </colgroup>

        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>

        <tbody className="bg-white">
          {salesreturns.map((fsr, i) => (
            <tr key={i}>
              <Td>{fsr.id}</Td>
              <Td>{fsr.saleReturnId}</Td>
              <Td>{dayjs(fsr.returnDate).format("MMM D, YYYY")}</Td>
              <Td>{dayjs(fsr.invoiceDate).format("MMM D, YYYY")}</Td>
              <Td>{`(${fsr?.feed?.feedId}) (${fsr?.feed?.dealerCode}) ${fsr?.feed?.tradeName} ${fsr?.feed?.phone} ${fsr?.feed?.zoneName}`}</Td>
              <Td>{`(${fsr?.dealer?.dealerCode}) ${fsr?.dealer?.tradeName}`}</Td>

              {/* Return Details – wider column + wrapping */}
              <Td className="w-[260px] whitespace-pre-wrap break-words align-top text-sm">
                {fsr.sales_return_details?.map((detail, index) => (
                  <div key={`feed-${index}`}>
                    {index + 1}. {detail.product?.shortName || "N/A"}:{" "}
                    <strong>
                      {detail.rBagQty || "N/A"} Bag ({detail.rQty || "N/A"}{" "}
                      {detail.unit?.name || "N/A"}) ×{" "}
                      {detail.salePrice || "N/A"} /-
                    </strong>
                  </div>
                ))}
              </Td>

              <Td>{fmtMoney(fsr.totalReturnAmount)}</Td>
              <Td>{fmtMoney(fsr.discount)}</Td>
              <Td>{fsr.returnPurpose}</Td>
              <Td>{String(fsr.isLabourBill ?? "false")}</Td>
              <Td>{fsr.note}</Td>
              <Td>{fsr.status}</Td>
            </tr>
          ))}
        </tbody>

        {/* Footer row: TR Amount Total */}
        <tfoot>
          <tr>
            {/* span first 7 columns so total shows under TR Amount area nicely */}
            <td
              className="border border-slate-600 p-2 text-right font-bold"
              colSpan={7}
            ></td>
            <td className="border border-slate-600 p-2 text-center text-sm font-extrabold">
              {fmtMoney(totalTRAmount)}
            </td>
            <td className="border border-slate-600 p-2" colSpan={5}></td>
          </tr>
        </tfoot>
      </table>

      {/* Bottom Summary */}
      <div className="mt-4 flex gap-4">
        {/* Left: Return Total Details (make borders bold) */}
        <div className="w-2/5 text-sm">
          <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#16a34a", fontWeight: "bold", fontSize: "16px" }}
          >
            Feed Return Details
          </h6>

          <table className="w-full table-auto rounded-sm border-2 border-slate-800">
            <tbody>
              {Object.entries(groupedReturnDetails).map(
                ([productName, product]) => (
                  <tr
                    key={productName}
                    className="border-b-2 border-slate-800 font-bold"
                  >
                    <td className="p-2" colSpan={3}>
                      {productName}: {product.rBagQty} Bag ({product.rQty})Kg
                    </td>
                    <td className="p-2">
                      AVP:{" "}
                      {product.rQty > 0
                        ? `${(product.totalPrice / product.rQty).toFixed(2)} /-`
                        : "N/A"}
                    </td>
                  </tr>
                ),
              )}
              <tr className="font-extrabold">
                <td
                  className="border-t-2 border-slate-800 p-2 text-center"
                  colSpan={4}
                >
                  Total Quantity: {overallTotalBagQty.toFixed(2)} Bag (
                  {overallTotalQty} Kg)
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Right block kept empty (60%) */}
        <div className="w-3/5 text-sm"></div>
      </div>
    </div>
  );
};

export default PrintFeedSalesReturn;
