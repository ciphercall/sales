import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import Logo from "@/assets/images/logo/logo.svg";
import LbStockAdjustmentService from "@/services/LbStockAdjustmentService";
import { sectorLabel } from "@/services/SectorService";

// Supports both an array response and the getLbAdjustmentDetails API response:
// { "Sales Point": ..., "Adjustment Date": ..., "Adjustments": [...] }.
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
const productName = (item) =>
  item?.product?.shortName || item?.product?.productName || item?.productName || `Product #${item?.productId ?? "—"}`;

const LbStockAdjustmentDetails = () => {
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
        console.error("Unable to load LB adjustment details:", err);
        if (active) setError("Unable to load Live Bird stock adjustment details.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const { body, rows } = normalizeAdjustmentResponse(response);
  const first = rows[0];
  const sector = body?.["Sales Point"] || (first?.sector ? sectorLabel(first.sector, "N/A") : "N/A");
  const adjDate = body?.["Adjustment Date"] || first?.date;
  const adjCategory = body?.["Adjustment Category"] || first?.adjCategory;
  const adjId = first?.adjId || id;

  return (
    <>
      <div className="mb-4 flex justify-start print:hidden">
        <Link to="/lb-stock-adj-index">
          <Button text="Back" icon="heroicons:arrow-left" className="btn-sm bg-primary-500" />
        </Link>
      </div>
      {loading ? <Loading /> : error ? (
        <p role="alert" className="rounded border border-red-400 p-4 text-red-500">{error}</p>
      ) : rows.length === 0 ? (
        <p className="rounded border border-gray-500 p-4">No Live Bird stock adjustment records found for {id}.</p>
      ) : (
        <div className="mx-auto max-w-6xl rounded-lg border border-gray-300 p-5 text-slate-800 dark:text-slate-100">
          <div className="mb-5 text-center">
            <img src={Logo} alt="Company logo" className="mx-auto mb-3 h-auto w-10" />
            <h2 className="text-xl font-bold">Demo Trading Ltd.</h2>
            <p className="font-semibold">Live Bird Stock Adjustment Details</p>
          </div>
          <div className="mb-4 grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
            <p><strong>Sector:</strong> {display(sector)}</p>
            <p><strong>Date:</strong> {formattedDate(adjDate)}</p>
            <p><strong>Adj ID:</strong> {display(adjId)}</p>
            <p><strong>Adjustment Category:</strong> {display(adjCategory)}</p>
            <p><strong>Status:</strong> {display(first?.status)}</p>
            <p><strong>Adjusted By:</strong> {display(body?.["Adjusted By"] ?? first?.crBy)}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="mb-5 w-full min-w-[940px] border-collapse text-sm">
              <thead>
                <tr>
                  {["Product", "Adj Type", "Initial KG", "Adj KG", "Final KG", "Initial PCS", "Adj PCS", "Final PCS", "Remarks"].map((heading) => (
                    <th key={heading} className="border border-gray-400 p-2 text-center">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((item, i) => (
                  <tr key={item.id ?? i}>
                    <td className="border border-gray-400 p-2">{productName(item)}</td>
                    <td className="border border-gray-400 p-2 text-center">{display(item.adjType)}</td>
                    <td className="border border-gray-400 p-2 text-right">{quantity(item.initialQty)}</td>
                    <td className="border border-gray-400 p-2 text-right">{quantity(item.adjQty)}</td>
                    <td className="border border-gray-400 p-2 text-right">{quantity(item.finalQty)}</td>
                    <td className="border border-gray-400 p-2 text-right">{quantity(item.initialPcsQty)}</td>
                    <td className="border border-gray-400 p-2 text-right">{quantity(item.adjPcsQty)}</td>
                    <td className="border border-gray-400 p-2 text-right">{quantity(item.finalPcsQty)}</td>
                    <td className="border border-gray-400 p-2">{display(item.note)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h6 className="font-semibold">Signature</h6><div className="mt-4 w-40 border-t-2 border-current" /></div>
            <Link className="print:hidden" to={`/_print/lb-stock-adj-d-print/${encodeURIComponent(adjId)}`}>
              <Button text="Print LB Stock Adjustment Details" icon="heroicons:printer" className="btn-sm bg-success-600" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
};

export default LbStockAdjustmentDetails;
