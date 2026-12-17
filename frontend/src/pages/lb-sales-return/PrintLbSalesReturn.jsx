import React, { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import LbSalesReturnService from "@/services/LbSalesReturnService";

const columns = [
  "ID",
  "SR Id",
  "Return Date",
  "Invoice Date",
  "Order",
  "Dealer",
  "Return Details",
  "TR Amount",
  "Discount(Rec)",
  "Return Purpose",
  // "IsLabourBill",
  "Note",
  "Status",
];

const fmtMoney = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const PrintLbSalesReturn = () => {
  const [salesreturns, setSalesReturns] = useState([]);
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function getAll(sp = null) {
    try {
      let saleReturnId,
        filterCategory,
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
        filterCategory = sp.get("filterCategory");
        filterSaleOrder = sp.get("filterSaleOrder");
        filterDealer = sp.get("filterDealer");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }

      const data = await new LbSalesReturnService().getAll(
        saleReturnId,
        filterCategory,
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
      setError("Failed to fetch bird sales return data");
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
          rPcsQty: 0,
          totalPrice: 0,
          unit: detail?.unit?.name || "N/A",
        };
      }
      acc[productName].rQty += Number(detail.rQty) || 0;
      acc[productName].rPcsQty += Number(detail.rPcsQty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.rQty) || 0) * (Number(detail.salePrice) || 0);
    });
    return acc;
  }, {});

  const overallTotalQty = Object.values(groupedReturnDetails).reduce(
    (acc, p) => acc + (p?.rQty || 0),
    0,
  );
  const overallTotalPcsQty = Object.values(groupedReturnDetails).reduce(
    (acc, p) => acc + (p?.rPcsQty || 0),
    0,
  );

  // ------- TR Amount Total -------
  const totalTRAmount = salesreturns.reduce(
    (sum, fsr) => sum + Number(fsr?.totalReturnAmount || 0),
    0,
  );

  //
  const returnTitle = useMemo(() => {
    const types = new Set();

    (salesreturns || []).forEach((item) => {
      const categoryId = Number(
        item?.categoryId ||
          item?.category?.id ||
          item?.product?.categoryId ||
          item?.product?.category?.id ||
          0,
      );

      const categoryName = String(
        item?.categoryName ||
          item?.category?.name ||
          item?.product?.categoryName ||
          item?.product?.category?.name ||
          "",
      );

      const productName = String(
        item?.product?.productName || item?.productName || "",
      );

      const saleReturnId = String(item?.saleReturnId || "");

      // Live Bird detect
      if (
        categoryId === 2 ||
        /live\s*bird/i.test(categoryName) ||
        /live\s*bird/i.test(productName) ||
        saleReturnId.startsWith("LSR")
      ) {
        types.add("live");
      }

      // Cull Bird detect
      if (
        categoryId === 3 ||
        /cull\s*bird/i.test(categoryName) ||
        /cull\s*bird/i.test(productName) ||
        saleReturnId.startsWith("CSR")
      ) {
        types.add("cull");
      }
    });

    if (types.has("live") && types.has("cull")) {
      return "Live & Cull Bird Return";
    }

    if (types.has("cull")) {
      return "Cull Bird Return";
    }

    if (types.has("live")) {
      return "Live Bird Return";
    }

    return "Bird Sale Return";
  }, [salesreturns]);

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
        <Link to="/lb-sales-returns">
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
              Sale Order: <b>{searchParams.get("filterSaleOrderName")}</b>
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
        <h5 className="print-black text-center">{returnTitle}</h5>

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
                      {detail.rPcsQty || "N/A"} Pcs ({detail.rQty || "N/A"}{" "}
                      {detail.unit?.name || "N/A"}) ×{" "}
                      {detail.salePrice || "N/A"} /-
                    </strong>
                  </div>
                ))}
              </Td>

              <Td>{fmtMoney(fsr.totalReturnAmount)}</Td>
              <Td>{fmtMoney(fsr.discount)}</Td>
              <Td>{fsr.returnPurpose}</Td>
              {/* <Td>{String(fsr.isLabourBill ?? "false")}</Td> */}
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
            Sale Return Details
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
                      {productName}: {product.rPcsQty} Pcs ({product.rQty})Kg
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
                  Total Quantity: {overallTotalPcsQty.toFixed(2)} Pcs (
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

export default PrintLbSalesReturn;
