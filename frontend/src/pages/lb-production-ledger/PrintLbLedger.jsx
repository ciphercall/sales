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

  // NEW
  "PCS Qty",

  "Lock Qty",

  // NEW
  "Lock PCS Qty",

  "Closing Balance",

  // NEW
  "PCS Closing Balance",

  "Remarks",
  "Status",
];

const PrintLbLedger = () => {
  // fp-ledger list
  const [fpledgers, setFpLedgers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterSector,
        filterCategory,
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
        filterCategory = sp.get("filterCategory");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterTrType = sp.get("filterTrType");
        start = sp.get("start");
        end = sp.get("end");
      }

      const data = await new LbLedgerService().getAll(
        filterSector,
        filterCategory,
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
    getAll(searchParams);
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

  //
  const ledgerTitle = useMemo(() => {
    const types = new Set();

    (fpledgers || []).forEach((item) => {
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

      const transactionId = String(item?.transactionId || "");

      // Live Bird detect
      if (
        categoryId === 2 ||
        /live\s*bird/i.test(categoryName) ||
        /live\s*bird/i.test(productName) ||
        transactionId.startsWith("LBP") ||
        transactionId.startsWith("LFO")
      ) {
        types.add("live");
      }

      // Cull Bird detect
      if (
        categoryId === 3 ||
        /cull\s*bird/i.test(categoryName) ||
        /cull\s*bird/i.test(productName) ||
        transactionId.startsWith("CBP") ||
        transactionId.startsWith("CLO")
      ) {
        types.add("cull");
      }
    });

    if (types.has("live") && types.has("cull")) {
      return "Live & Cull Bird Production Ledger";
    }

    if (types.has("cull")) {
      return "Cull Bird Production Ledger";
    }

    if (types.has("live")) {
      return "Live Bird Production Ledger";
    }

    return "Bird Production Ledger";
  }, [fpledgers]);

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

        <Link to="/lb-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      {/* <h5 className="print-black text-center">Lb Production Ledger</h5> */}

      <h5 className="print-black text-center">{ledgerTitle}</h5>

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

              {/* KG Qty */}
              <Td>{fpl.qty}</Td>

              {/* NEW: PCS Qty */}
              <Td>{fpl.pcsQty ?? 0}</Td>

              {/* KG Lock Qty */}
              <Td>{fpl.lockQty}</Td>

              {/* NEW: Lock PCS Qty */}
              <Td>{fpl.lockPcsQty ?? 0}</Td>

              {/* KG Closing Balance */}
              <Td>{fpl.closingBalance}</Td>

              {/* NEW: PCS Closing Balance */}
              <Td>{fpl.pcsClosingBalance ?? 0}</Td>

              <Td>{fpl.remarks}</Td>

              <Td>{fpl.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintLbLedger;
