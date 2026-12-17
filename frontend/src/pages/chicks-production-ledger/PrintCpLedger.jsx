import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import CpLedgerService from "@/services/CpLedgerService";

const columns = [
  "ID",
  "Hatchery",
  "Product",
  "Breed",
  "Transaction Id",
  "Tr Type",
  "Date",
  "Approx Qty",
  "Final Qty",
  "Batch No",
  "Remarks",
];

const PrintCpLedger = () => {
  // cp-ledger list
  const [cpledgers, setCpLedgers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterHatchery,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterHatchery = sp.get("filterHatchery");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterTrType = sp.get("filterTrType");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new CpLedgerService().getAll(
        filterHatchery,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setCpLedgers(data);
      setCpLedgers(data.mergedData);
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
        <Link to="/cp-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Chicks Production Ledger</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {cpledgers.map((cpl, i) => (
            <tr key={i}>
              <Td>{cpl.id}</Td>
              <Td>{cpl.hatchery?.name}</Td>
              <Td>{cpl.product?.productName}</Td>
              <Td>{cpl.breed?.breedName}</Td>
              <Td>{cpl.transactionId}</Td>
              <Td>{cpl.trType}</Td>
              <Td>{cpl.date}</Td>
              <Td>{cpl.approxQty}</Td>
              <Td>{cpl.finalQty}</Td>
              <Td>{cpl.batchNo}</Td>
              <Td>{cpl.remarks}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintCpLedger;
