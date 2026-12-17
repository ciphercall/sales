import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import DailyPriceHistoryService from "@/services/DailyPriceHistoryService";

const columns = [
  "ID",
  "Product",
  "Category",
  "Date",
  "Available Qty",
  "Current Price",
  "Old Price",
  "Time",
];

const PrintDailyPriceHistory = () => {
  // daily price history list
  const [dailypricehistories, setDailyPriceHistories] = useState([]);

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
      const data = await new DailyPriceHistoryService().getAll(
        filterChildCategory,
        filterProduct,
        start,
        end,
      );
      setDailyPriceHistories(data);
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
        <Link to="/daily-p-histories">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-2 text-center text-xl font-bold">
        Daily Price History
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
          {dailypricehistories.map((dph, i) => (
            <tr key={i}>
              <Td>{dph.id}</Td>
              <Td>{dph.product?.productName}</Td>
              <Td>{dph.category?.name}</Td>
              <Td>{dph.date}</Td>
              <Td>{dph.availableQty}</Td>
              <Td>{dph.newPrice}</Td>
              <Td>{dph.price}</Td>
              <Td>{dph.time}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintDailyPriceHistory;
