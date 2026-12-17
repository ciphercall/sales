import React, { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import LbProductionService from "../../services/LbProductionService";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import { sectorLabel } from "@/services/SectorService";

const columns = [
  "ID",
  "productionId",
  "Product",
  "Sector",
  "Qty(Kg)",
  "Qty(Pcs)",
  "P Date",
  "Exp Date",
  "Note",
  "Status",
];

const PrintLiveBirdProduction = () => {
  // farm Feed Production list
  const [farmfeedproductions, setFarmFeedProductions] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterFeedProduction,
        filterSector,
        filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterFeedProduction = sp.get("filterFeedProduction");
        filterSector = sp.get("filterSector");
        filterCategory = sp.get("filterCategory");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LbProductionService().getAll(
        filterFeedProduction,
        filterSector,
        filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setFarmFeedProductions(data);
      setFarmFeedProductions(data.mergedData);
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

  const totalQty = farmfeedproductions.reduce(
    (sum, item) => sum + (parseFloat(item.qty) || 0),
    0,
  );

  const totalPcsQty = farmfeedproductions.reduce(
    (sum, item) => sum + (parseFloat(item.pcsQty) || 0),
    0,
  );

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
  const productionTitle = useMemo(() => {
    const types = new Set();

    (farmfeedproductions || []).forEach((item) => {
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

      const productionId = String(item?.productionId || "");

      // Live Bird detect
      if (
        categoryId === 2 ||
        /live\s*bird/i.test(categoryName) ||
        /live\s*bird/i.test(productName) ||
        productionId.startsWith("LBP")
      ) {
        types.add("live");
      }

      // Cull Bird detect
      if (
        categoryId === 3 ||
        /cull\s*bird/i.test(categoryName) ||
        /cull\s*bird/i.test(productName) ||
        productionId.startsWith("CBP")
      ) {
        types.add("cull");
      }
    });

    if (types.has("live") && types.has("cull")) {
      return "Live & Cull Bird Production";
    }

    if (types.has("cull")) {
      return "Cull Bird Production";
    }

    if (types.has("live")) {
      return "Live Bird Production";
    }

    return "Bird Production";
  }, [farmfeedproductions]);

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
        <Link to="/lb-productions">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      {/* <h5 className="print-black text-center">Live Bird Production</h5> */}
      <h5 className="print-black text-center">{productionTitle}</h5>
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
          {farmfeedproductions.map((ffp, i) => (
            <tr key={i}>
              <Td>{ffp.id}</Td>
              <Td>{ffp.productionId}</Td>
              <Td>{ffp.product?.productName}</Td>
              <Td>{sectorLabel(ffp.sector)}</Td>
              <Td>{ffp.qty}</Td>
              <Td>{ffp.pcsQty || "-"}</Td>
              <Td>{ffp.productionDate}</Td>
              <Td>{ffp.expDate}</Td>
              <Td>{ffp.note}</Td>
              <Td>{ffp.status}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot className="font-semibold">
          <tr>
            <td colSpan={4} className="pr-2 text-right">
              Total
            </td>
            <Td>{totalQty}</Td>
            <Td>{totalPcsQty}</Td>
            <Td></Td>
            <Td></Td>
            <Td></Td>
            <Td></Td>
          </tr>
        </tfoot>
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

export default PrintLiveBirdProduction;
