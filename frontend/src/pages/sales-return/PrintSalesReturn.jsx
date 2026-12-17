import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import SalesReturnService from "@/services/SalesReturnService";
import Signature from "@/components/ui/Signature";

const columns = [
  "ID",
  "SR Id",
  "Return Date",
  "Invoice Date",
  "Sales Order",
  "Dealer",
  "Return Purpose",
  "TR Amount",
  "Discount(Rec)",
  "Note",
  "Status",
];

const PrintSalesReturn = () => {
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
      const data = await new SalesReturnService().getAll(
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
      setError("Failed to fetch sales return data");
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
        <Link to="/sales-returns">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-2 text-center text-xl font-bold">Egg Sales Return</h2>

      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {salesreturns.map((sr, i) => (
            <tr key={i}>
              <Td>{sr.id}</Td>
              <Td>{sr.saleReturnId}</Td>
              <Td>{dayjs(sr.returnDate).format("MMM D, YYYY")}</Td>
              <Td>{dayjs(sr.invoiceDate).format("MMM D, YYYY")}</Td>
              <Td>{`(${sr?.sale?.saleId}) (${sr?.sale?.dealerCode}) ${sr?.sale?.tradeName} ${sr?.sale?.phone} ${sr?.sale?.zoneName}`}</Td>
              <Td>{`(${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}`}</Td>
              <Td>{sr.returnPurpose}</Td>
              <Td>{sr.totalReturnAmount}</Td>
              <Td>{sr.discount}</Td>
              <Td>{sr.note}</Td>
              <Td>{sr.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* Signature Section */}
      <div className="mt-6 hidden w-full justify-between text-sm print:flex">
        <div className="text-center">
          <Signature name="Prepared By" />
        </div>
        <div className="text-center">
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintSalesReturn;
