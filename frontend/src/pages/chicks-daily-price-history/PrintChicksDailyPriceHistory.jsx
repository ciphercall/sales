import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import ChicksDailyPriceHistoryService from "@/services/ChicksDailyPriceHistoryService";

const columns = [
  "ID",
  "C Zone",
  "Product",
  "ChangeType",
  "Date",
  "P Cost",
  "Mrp",
  "Sale Price",
  "Status",
];

const PrintChicksDailyPriceHistory = () => {
  // chicks daily price history list
  const [chicksdphistories, setChicksDPHistories] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterChildCategory, filterProduct, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new ChicksDailyPriceHistoryService().getAll(
        filterChildCategory,
        filterProduct,
        start,
        end,
      );
      setChicksDPHistories(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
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
        <Link to="/chicks-dp-histories">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-2 text-center text-xl font-bold">
        Chicks Daily Price History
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
          {chicksdphistories.map((cdph, i) => (
            <tr key={i}>
              <Td>{cdph.id}</Td>
              {/* <Td>{cdph.cZone?.name}</Td> */}
              <Td>{cdph.cZone?.zoneName}</Td>
              <Td>{cdph.product?.productName}</Td>
              <Td>{cdph.changeType || "N/A"}</Td>
              <Td>{cdph.date}</Td>
              <Td>{cdph.pCost}</Td>
              <Td>{cdph.mrp}</Td>
              <Td>{cdph.salePrice}</Td>
              <Td>{cdph.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintChicksDailyPriceHistory;
