import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import ChicksStockAdjustmentService from "@/services/ChicksStockAdjustmentService";
import { sectorLabel } from "@/services/SectorService";

const columns = [
  "ID",
  "AdjId",
  "Sector",
  "Breed",
  "Product",
  //   'Image',
  "Date",
  "InitialQty",
  "AdjQty",
  "FinalQty",
  "Batch No",
  //   'AdjType',
  "Reference",
  "AdjCategory",
  "Note",
  "Status",
];

const PrintChicksStockAdjustment = () => {
  // Stock Adjustment list
  const [stockadjustments, setStockAdjustments] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterAdjId,
        filterSector,
        filterChildCategory,
        filterProduct,
        filterAdjCategory,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterAdjId = sp.get("filterAdjId");
        filterSector = sp.get("filterSector");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterAdjCategory = sp.get("filterAdjCategory");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new ChicksStockAdjustmentService().getAll(
        filterAdjId,
        filterSector,
        filterChildCategory,
        filterProduct,
        filterAdjCategory,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setStockAdjustments(data);
      setStockAdjustments(data.mergedData);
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
        <Link to="/chicks-stock-adj-index">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Chicks Stock Adjustments</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {stockadjustments.map((esa, i) => (
            <tr key={i}>
              <Td>{esa.id}</Td>
              <Td>{esa.adjId}</Td>
              <Td>{sectorLabel(esa.sector)}</Td>
              <Td>{esa.breed?.breedName}</Td>
              <Td>{esa.product?.shortName}</Td>
              {/* <Td>
                <img src={esa.image} />
              </Td> */}
              <Td>{esa.date}</Td>
              <Td>{esa.initialQty}</Td>
              <Td>{esa.adjQty}</Td>
              <Td>{esa.finalQty}</Td>
              <Td>{esa.batchNo}</Td>
              {/* <Td>{esa.adjType}</Td> */}
              <Td>
                <strong>R Id:</strong> {esa.referenceId || "N/A"}
                <br />
                <strong>R T:</strong> {esa.referenceType || "N/A"}
              </Td>
              <Td>{esa.adjCategory}</Td>
              <Td>{esa.note}</Td>
              <Td>{esa.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintChicksStockAdjustment;
