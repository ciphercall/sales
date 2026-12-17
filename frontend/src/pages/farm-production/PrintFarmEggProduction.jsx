import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import FarmEggProductionService from "@/services/FarmEggProductionService";
import Signature from "@/components/ui/Signature";
import { sectorLabel } from "@/services/SectorService";

const columns = [
  "ID",
  "productionId",
  "Product",
  "Sector",
  "Date",
  "Flock",
  "Flock Total",
  "Qty",
  "Note",
  "Status",
];

const PrintFarmEggProduction = () => {
  // farm Egg Production list
  const [farmeggproductions, setFarmEggProductions] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterEggProduction,
        filterChildCategory,
        filterProduct,
        filterSector,
        filterFlock,
        filterFlockTotal,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;

      // if sp exists then take the values conditionally
      if (sp) {
        filterEggProduction = sp.get("filterEggProduction");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterSector = sp.get("filterSector");
        filterFlock = sp.get("filterFlock");
        filterFlockTotal = sp.get("filterFlockTotal");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new FarmEggProductionService().getAll(
        filterEggProduction,
        filterChildCategory,
        filterProduct,
        filterSector,
        filterFlock,
        filterFlockTotal,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      setFarmEggProductions(data.mergedData);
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

  const totalFlockTotal = farmeggproductions.reduce(
    (sum, item) => sum + (parseFloat(item.flockTotal) || 0),
    0,
  );
  const totalQty = farmeggproductions.reduce(
    (sum, item) => sum + (parseFloat(item.qty) || 0),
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
        <Link to="/farm-productions">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-2 text-center text-xl font-bold">
        Farm Egg Production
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
          {farmeggproductions.map((fep, i) => (
            <tr key={i}>
              <Td>{fep.id}</Td>
              <Td>{fep.productionId}</Td>
              <Td>{fep.product?.productName}</Td>
              <Td>{sectorLabel(fep.sector)}</Td>
              <Td>{fep.date}</Td>
              <Td>{fep.flock?.flockName}</Td>
              <Td>{fep.flockTotal}</Td>
              <Td>{fep.qty}</Td>
              <Td>{fep.note}</Td>
              <Td>{fep.status}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot className="font-semibold">
          <tr>
            <td colSpan={6} className="pr-2 text-right">
              Total
            </td>
            <Td>{totalFlockTotal}</Td>
            <Td>{totalQty}</Td>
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

export default PrintFarmEggProduction;
