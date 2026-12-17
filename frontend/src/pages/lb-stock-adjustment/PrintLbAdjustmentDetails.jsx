import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import LbStockAdjustmentService from "@/services/LbStockAdjustmentService";
import { sectorLabel } from "@/services/SectorService";

function normalizeAdjustmentResponse(response) {
  const body = response?.data && !Array.isArray(response.data) ? response.data : response;
  const rows = Array.isArray(body)
    ? body
    : Array.isArray(body?.Adjustments)
      ? body.Adjustments
      : Array.isArray(body?.adjustments)
        ? body.adjustments
        : Array.isArray(body?.data)
          ? body.data
          : [];
  return { body, rows };
}
const display = (v) => (v === null || v === undefined || v === "" ? "—" : v);
const quantity = (v) =>
  v === null || v === undefined || v === ""
    ? "—"
    : Number.isFinite(Number(v))
      ? Number(v).toLocaleString("en-BD", { maximumFractionDigits: 2 })
      : String(v);
const formattedDate = (v) => (v && dayjs(v).isValid() ? dayjs(v).format("DD/MM/YYYY") : "—");
const productName = (item) => item?.product?.shortName || item?.product?.productName || item?.productName || `Product #${item?.productId ?? "—"}`;

const PrintLbAdjustmentDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    new LbStockAdjustmentService()
      .getOne(id)
      .then((result) => { if (active) setResponse(result); })
      .catch((err) => {
        console.error("Unable to load LB print details:", err);
        if (active) setError("Unable to load Live Bird stock adjustment details.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const { body, rows } = normalizeAdjustmentResponse(response);
  const first = rows[0];
  const sector = body?.["Sales Point"] || (first?.sector ? sectorLabel(first.sector, "N/A") : "N/A");
  const adjId = first?.adjId || id;

  return (
    <div className="lb-adjustment-print text-slate-900">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 9mm; }
          body { background: white !important; color: black !important; }
          .lb-adjustment-print { background: white !important; color: black !important; }
          .lb-adjustment-print table { width: 100%; border-collapse: collapse; }
          .lb-adjustment-print th, .lb-adjustment-print td {
            color: black !important; border: 1px solid #333 !important;
            padding: 4px 5px !important; font-size: 9px !important;
          }
          .lb-adjustment-print thead { display: table-header-group; }
          .lb-adjustment-print tr { break-inside: avoid; }
          .lb-adjustment-print .print-signatures { break-inside: avoid; }
        }
      `}</style>
      <div className="mb-4 flex gap-3 print:hidden">
        <Button onClick={() => window.print()} text="Print" icon="heroicons:printer" className="btn-sm bg-success-600 text-white" />
        <Link to={`/lb-stock-adj-details/${encodeURIComponent(id)}`}>
          <Button text="Back" icon="heroicons:arrow-left" className="btn-sm bg-primary-500 text-white" />
        </Link>
      </div>
      <LetterHead />
      <div className="mx-auto max-w-6xl rounded-lg border border-gray-300 bg-white p-5 text-black">
        <h2 className="mb-4 text-center text-lg font-bold">Live Bird Stock Adjustment Details</h2>
        {loading ? <p>Loading adjustment details…</p> : error ? <p role="alert">{error}</p> : rows.length === 0 ? (
          <p>No Live Bird stock adjustment records found for {id}.</p>
        ) : (
          <>
            <div className="mb-4 grid grid-cols-3 gap-2 text-sm">
              <p><strong>Sector:</strong> {display(sector)}</p>
              <p><strong>Date:</strong> {formattedDate(body?.["Adjustment Date"] || first?.date)}</p>
              <p><strong>Adj ID:</strong> {display(adjId)}</p>
              <p><strong>Adjustment Category:</strong> {display(body?.["Adjustment Category"] || first?.adjCategory)}</p>
              <p><strong>Status:</strong> {display(first?.status)}</p>
              <p><strong>Adjusted By:</strong> {display(body?.["Adjusted By"] ?? first?.crBy)}</p>
            </div>
            <div className="overflow-x-auto print:overflow-visible">
              <table className="mb-6 w-full border-collapse text-xs">
                <thead>
                  <tr>
                    {["Product", "Adj Type", "Initial KG", "Adj KG", "Final KG", "Initial PCS", "Adj PCS", "Final PCS", "Remarks"].map((heading) => (
                      <th key={heading} className="border border-gray-500 p-2 text-center">{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item, i) => (
                    <tr key={item.id ?? i}>
                      <td className="border border-gray-500 p-2">{productName(item)}</td>
                      <td className="border border-gray-500 p-2 text-center">{display(item.adjType)}</td>
                      <td className="border border-gray-500 p-2 text-right">{quantity(item.initialQty)}</td>
                      <td className="border border-gray-500 p-2 text-right">{quantity(item.adjQty)}</td>
                      <td className="border border-gray-500 p-2 text-right">{quantity(item.finalQty)}</td>
                      <td className="border border-gray-500 p-2 text-right">{quantity(item.initialPcsQty)}</td>
                      <td className="border border-gray-500 p-2 text-right">{quantity(item.adjPcsQty)}</td>
                      <td className="border border-gray-500 p-2 text-right">{quantity(item.finalPcsQty)}</td>
                      <td className="border border-gray-500 p-2">{display(item.note)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="print-signatures flex justify-around gap-4 pt-8">
              <Signature name="Prepared By" />
              <Signature name="Authorized By" />
              <Signature name="Managing Director" />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PrintLbAdjustmentDetails;
