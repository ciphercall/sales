import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import ChicksSalesReturnService from "@/services/ChicksSalesReturnService";
import { sectorLabel } from "@/services/SectorService";

const columns = [
  "ID",
  //   "CSR Id",
  "CSR Id & SPoint", //with cZone
  "In & Re Date",
  "Chicks Order",
  "Chicks Booking",
  "Dealer",
  "Return Details",
  "TR Qty",
  "TR Amount",
  "D Amount",
  "Return Type",
  "ReturnBy", //salesPerson
  "Reason Sum",
  "Remarks",
  "Status",
];

const fmtMoney = (n) =>
  Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const PrintChicksSaleReturn = () => {
  // SalesReturn list
  const [salesreturns, setSalesReturns] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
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
      const data = await new ChicksSalesReturnService().getAll(
        saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setSalesReturns(data);
      setSalesReturns(data.mergedData);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch chicks sales return data");
    } finally {
      setLoading(false);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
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
          rBoxQty: 0,
          totalPrice: 0,
        };
      }
      acc[productName].rQty += Number(detail.rQty) || 0;
      acc[productName].rBoxQty += Number(detail.rBoxQty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.rQty) || 0) * (Number(detail.salePrice) || 0);
    });
    return acc;
  }, {});

  const overallTotalQty = Object.values(groupedReturnDetails).reduce(
    (acc, p) => acc + (p?.rQty || 0),
    0,
  );
  const overallTotalBoxQty = Object.values(groupedReturnDetails).reduce(
    (acc, p) => acc + (p?.rBoxQty || 0),
    0,
  );

  // ------- TR Amount Total -------
  const totalTRAmount = salesreturns.reduce(
    (sum, csr) => sum + Number(csr?.totalReturnAmount || 0),
    0,
  );
  const totalTRQty = salesreturns.reduce(
    (sum, csr) => sum + Number(csr?.totalReturnQty || 0),
    0,
  );

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/chicks-sales-returns">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-2 text-center text-xl font-bold">
        Chicks Sales Return
      </h2>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {salesreturns.map((csr, i) => (
            <tr key={i}>
              <Td>{csr.id}</Td>
              {/* <Td>{csr.saleReturnId}</Td> */}
              <Td>
                <strong>RID:</strong>
                {csr.saleReturnId || "N/A"} <br /> <strong>SPOint:</strong>{" "}
                {sectorLabel(csr?.sector, "N/A")}
                <br /> <strong>CZone:</strong> {csr?.cZone?.zoneName || "N/A"}
              </Td>
              <Td>
                <strong>In D:</strong>{" "}
                {dayjs(csr.invoiceDate).format("DD-MM-YYYY")}
                <br />
                <strong>Re D:</strong>{" "}
                {dayjs(csr.returnDate).format("DD-MM-YYYY")}
              </Td>
              <Td>{`(${csr?.chicks?.chicksId}) (${csr?.chicks?.dealerCode}) ${csr?.chicks?.tradeName} ${csr?.chicks?.phone} ${csr?.chicks?.zoneName}`}</Td>
              <Td>{`(${csr?.booking?.cBookingId || "N/A"}) (${csr?.booking?.dealerCode}) ${csr?.booking?.tradeName}`}</Td>
              <Td>{`${csr?.dealer?.tradeName} (${csr?.dealer?.dealerCode})`}</Td>
              {/* Return Details – wider column + wrapping */}
              <Td className="w-[260px] whitespace-pre-wrap break-words align-top text-sm">
                {csr.sales_return_details?.map((detail, index) => (
                  <div key={`feed-${index}`}>
                    {index + 1}. {detail.product?.shortName || "N/A"}:{" "}
                    <strong>
                      {detail.rQty || "N/A"} Pcs ({detail.rBoxQty || "N/A"} ) ×{" "}
                      {detail.salePrice || "N/A"} /-
                    </strong>
                  </div>
                ))}
              </Td>
              <Td>{csr.totalReturnQty}</Td>
              {/* <Td>{csr.totalReturnAmount}</Td> */}
              <Td>{fmtMoney(csr.totalReturnAmount)}</Td>
              <Td>{csr.detectionAmount}</Td>
              <Td>{csr.returnType}</Td>
              <Td>{csr?.employee?.employeeName || "-"}</Td>
              <Td>{csr.reasonSummary}</Td>
              <Td>{csr.remarks}</Td>
              <Td>{csr.status}</Td>
            </tr>
          ))}
        </tbody>
        {/* Footer row: TR Amount Total */}
        <tfoot>
          <tr>
            <td
              className="border border-slate-600 p-2 text-right font-bold"
              colSpan={7}
            ></td>
            <td className="border border-slate-600 p-2 text-center text-sm font-extrabold">
              {totalTRQty}
            </td>
            <td className="border border-slate-600 p-2 text-center text-sm font-extrabold">
              {fmtMoney(totalTRAmount)}
            </td>

            <td className="border border-slate-600 p-2" colSpan={7}></td>
          </tr>
        </tfoot>
      </table>
      {/* Bottom Summary */}
      <div className="mt-4 flex gap-4">
        <div className="w-2/5 text-sm">
          <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#16a34a", fontWeight: "bold", fontSize: "16px" }}
          >
            Chicks Return Details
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
                      {productName}: {product.rQty} Pcs ({product.rBoxQty})Box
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
                  Total Quantity: {overallTotalQty.toFixed(2)} Pcs (
                  {overallTotalBoxQty} Box)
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

export default PrintChicksSaleReturn;
