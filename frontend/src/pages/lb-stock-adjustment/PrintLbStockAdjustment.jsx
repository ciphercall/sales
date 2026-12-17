import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import LbStockAdjustmentService from "@/services/LbStockAdjustmentService";
import { sectorLabel } from "@/services/SectorService";

const columns = [
  "ID", "Adj ID", "Sector", "Product", "Date",
  "Initial KG", "Adj KG", "Final KG",
  "Initial PCS", "Adj PCS", "Final PCS",
  "Adj Type", "Adj Category", "Note", "Status",
];

const display = (input) =>
  input === null || input === undefined || input === "" ? "—" : String(input);

const quantity = (input) => {
  if (input === null || input === undefined || input === "") return "—";
  const n = Number(input);
  return Number.isFinite(n) ? n.toLocaleString("en-BD", { maximumFractionDigits: 2 }) : String(input);
};

// Support both the usual paginated index response and a plain array.
const extractRows = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.mergedData)) return response.mergedData;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.mergedData)) return response.data.mergedData;
  return [];
};

const nameOfProduct = (row) =>
  row?.product?.shortName ||
  row?.product?.productName ||
  row?.productName ||
  (row?.productId != null ? `Product #${row.productId}` : "—");

const nameOfSector = (row) => {
  if (row?.sector && typeof row.sector === "object") {
    return sectorLabel(row.sector, "—");
  }
  return row?.sectorName || display(row?.sectorId);
};

export default function PrintLbStockAdjustment() {
  const [searchParams] = useSearchParams();
  const [stockAdjustments, setStockAdjustments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Stable string means the report is reloaded when URL filters change.
  const queryString = searchParams.toString();

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams(queryString);
        const filterAdjId = params.get("filterAdjId") || "";
        const filterSector = params.get("filterSector") || "";
        const filterCategory = params.get("filterCategory") || "";
        const filterChildCategory = params.get("filterChildCategory") || "";
        const filterProduct = params.get("filterProduct") || "";
        const filterAdjCategory = params.get("filterAdjCategory") || "";
        const filterStatus = params.get("filterStatus") || "";
        const start = params.get("start") || "";
        const end = params.get("end") || "";

        // Keep the existing index's getAll argument ordering.
        // Use the Live Bird service rather than the Feed service.
        const response = await new LbStockAdjustmentService().getAll(
          filterAdjId,
          filterSector,
          filterCategory,
          filterChildCategory,
          filterProduct,
          filterAdjCategory,
          filterStatus,
          start,
          end,
          1,
          1000,
        );

        if (active) setStockAdjustments(extractRows(response));
      } catch (err) {
        console.error("Unable to load Live Bird stock adjustments:", err);
        if (active) {
          setStockAdjustments([]);
          setError("Unable to load Live Bird stock adjustments. Check the API response and try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; };
  }, [queryString]);

  return (
    <div className="lb-stock-print-page bg-white text-black min-h-screen p-3 sm:p-5">
      <style>{`
        .lb-stock-print-page { color: #111827 !important; background: #fff !important; }
        .lb-stock-print-page table { width: 100%; border-collapse: collapse; table-layout: fixed; }
        .lb-stock-print-page th, .lb-stock-print-page td {
          border: 1px solid #94a3b8; padding: 5px 4px; font-size: 10px;
          color: #111827 !important; text-align: center; overflow-wrap: anywhere;
        }
        .lb-stock-print-page th { background: #e2e8f0 !important; font-weight: 700; }
        .lb-stock-print-page tbody tr:nth-child(even) { background: #f8fafc; }
        .lb-stock-print-page .lb-align-left { text-align: left; }
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          html, body, #root { background: #fff !important; }
          .lb-stock-print-page { padding: 0 !important; min-height: 0 !important; }
          .lb-stock-print-page th, .lb-stock-print-page td {
            font-size: 8px !important; padding: 3px 2px !important;
            border-color: #222 !important;
          }
          .lb-stock-print-page th { background: #e2e8f0 !important; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          .lb-stock-print-page thead { display: table-header-group; }
          .lb-stock-print-page tr { break-inside: avoid; page-break-inside: avoid; }
          .lb-stock-print-page .lb-print-actions { display: none !important; }
        }
      `}</style>

      <LetterHead />

      <div className="lb-print-actions mb-4 flex gap-3 print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/lb-stock-adj-index">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-3 text-center text-lg font-bold text-black">
        Live Bird Stock Adjustments
      </h2>

      {loading ? (
        <p className="py-8 text-center" role="status">Loading stock adjustments…</p>
      ) : error ? (
        <p className="py-8 text-center text-red-700" role="alert">{error}</p>
      ) : (
        <div className="w-full overflow-x-auto">
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column}>{column}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stockAdjustments.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-8">
                    No Live Bird stock adjustments found for the selected filters.
                  </td>
                </tr>
              ) : stockAdjustments.map((item, index) => (
                <tr key={item.id ?? `${item.adjId}-${index}`}>
                  <td>{display(item.id)}</td>
                  <td>{display(item.adjId)}</td>
                  <td className="lb-align-left">{nameOfSector(item)}</td>
                  <td className="lb-align-left">{nameOfProduct(item)}</td>
                  <td>{display(item.date)}</td>
                  <td>{quantity(item.initialQty)}</td>
                  <td>{quantity(item.adjQty)}</td>
                  <td>{quantity(item.finalQty)}</td>
                  <td>{quantity(item.initialPcsQty)}</td>
                  <td>{quantity(item.adjPcsQty)}</td>
                  <td>{quantity(item.finalPcsQty)}</td>
                  <td>{display(item.adjType)}</td>
                  <td>{display(item.adjCategory)}</td>
                  <td className="lb-align-left">{display(item.note)}</td>
                  <td>{display(item.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
