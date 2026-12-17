import React, { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import dayjs from "dayjs";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import LbLedgerService from "@/services/LbLedgerService";
import { sectorLabel } from "@/services/SectorService";

const columns = [
  "ID",
  "Sector",
  "Product",
  "Transaction Id",
  "Tr Type",
  "Date",
  "Qty",
  "Lock Qty",
  "Closing Balance",
  "Remarks",
  "Status",
];

const PrintWsLedger = () => {
  // fp-ledger list
  const [fpledgers, setFpLedgers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAllWsLedgers(sp = null) {
    try {
      // Declare variables like this
      let filterSector,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSector = sp.get("filterSector");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterTrType = sp.get("filterTrType");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LbLedgerService().getAllWsLedgers(
        filterSector,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setFpLedgers(data);
      setFpLedgers(data.mergedData);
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
    getAllWsLedgers(searchParams);
  }, []);

  // Date range
  const dateRangeText = React.useMemo(() => {
    const s = searchParams.get("start");
    const e = searchParams.get("end");

    const fmt = (d) => dayjs(d).format("MMMM D, YYYY");
    const hasValid = (d) => !!d && dayjs(d).isValid();

    if (hasValid(s) && hasValid(e)) return `${fmt(s)} - ${fmt(e)}`;
    if (hasValid(s)) return fmt(s);
    if (hasValid(e)) return fmt(e);
    return "";
  }, [searchParams]);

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
        <Link to="/ws-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Ws Production Ledger</h5>
      {dateRangeText && (
        <p className="print:text-black mb-4 text-center text-sm font-bold">
          {dateRangeText}
        </p>
      )}
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {fpledgers.map((fpl, i) => (
            <tr key={i}>
              <Td>{fpl.id}</Td>
              <Td>{sectorLabel(fpl.sector)}</Td>
              <Td>{fpl.product?.productName}</Td>
              <Td>{fpl.transactionId}</Td>
              <Td>{fpl.trType}</Td>
              <Td>{fpl.date}</Td>
              <Td>{fpl.qty}</Td>
              <Td>{fpl.lockQty}</Td>
              <Td>{fpl.closingBalance}</Td>
              <Td>{fpl.remarks}</Td>
              <Td>{fpl.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintWsLedger;
