import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useSearchParams } from "react-router-dom";
import FeedZoneWiseReportService from "@/services/FeedZoneWiseReportService";
import LetterHead from "@/components/encaps/print/LetterHead";

const service = new FeedZoneWiseReportService();
const asNumber = (x) => Number(x ?? 0);
const nf = (x, digits = 2) =>
  x === null || x === undefined || !Number.isFinite(Number(x))
    ? "—"
    : Number(x).toLocaleString("en-BD", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      });
const hasSales = (d) =>
  asNumber(d.totalSaleQtyKg) > 0 ||
  asNumber(d.totalSaleQtyBag) > 0 ||
  asNumber(d.totalSaleAmount) > 0;
const getTon = (d) => d.totalSaleQtyTon ?? asNumber(d.totalSaleQtyKg) / 1000;
const getTarget = (d) =>
  d.yearlyTargetTon ?? d.periodTargetQuantity ?? d.yearlyTargetQuantity ?? 0;
const getBagPrice = (d) =>
  d.averageSalePricePerBag ??
  (asNumber(d.totalSaleQtyBag) > 0
    ? asNumber(d.totalSaleAmount) / asNumber(d.totalSaleQtyBag)
    : null);
const getAchColor = (v) => {
  const x = asNumber(v);
  if (x >= 100) return "#047857";
  if (x >= 80) return "#1d4ed8";
  if (x >= 50) return "#a16207";
  return "#b91c1c";
};
const HEADERS = [
  "Rank / Zone / Dealer",
  "Dealers",
  "Ton",
  "Bags",
  "Sale (Tk)",
  "Target",
  "Ach. %",
  "Remaining",
  "Avg/Bag",
  "Received (Tk)",
  "Due (Tk)",
  "Commission",
  "Balance (Tk)",
];

function DataCells({ item, dealer = false }) {
  return (
    <>
      <td className="num">{dealer ? "—" : nf(item.sellingDealerCount, 0)}</td>
      <td className="num">{nf(getTon(item), 3)}</td>
      <td className="num">{nf(item.totalSaleQtyBag, 0)}</td>
      <td className="num">{nf(item.totalSaleAmount)}</td>
      <td className="num">{nf(getTarget(item), 0)}</td>
      <td
        className="num ach"
        style={{ color: getAchColor(item.achievementPercent) }}
      >
        {nf(item.achievementPercent ?? 0)}%
      </td>
      <td className="num">{nf(item.remainingTargetQuantity)}</td>
      <td className="num">{nf(getBagPrice(item))}</td>
      <td className="num">{nf(item.companyWiseReceivedTotal)}</td>
      <td className="num">{nf(item.dueAmount)}</td>
      <td className="num">{nf(item.commissionTotal)}</td>
      <td className="num">{nf(item.ledgerRunningBalance)}</td>
    </>
  );
}

function PrintPaper({ report, filters, withDealers }) {
  const zones = useMemo(
    () =>
      [...(report?.data || [])].sort(
        (a, b) => asNumber(b.totalSaleAmount) - asNumber(a.totalSaleAmount),
      ),
    [report],
  );
  const totals = report?.totals || {};
  const visibleZones = zones.filter(
    (zone) => asNumber(zone.totalSaleAmount) > 0,
  );
  return (
    <article className="fz-paper">
      {/* <div className="fz-topline">DEMO TRADING LTD.</div> */}
      <LetterHead />

      <br />
      <h1>Feed Zone Wise Performance Report</h1>
      <div className="fz-meta">
        <span>
          <b>Date range:</b> {filters.startDate} to {filters.endDate}
        </span>
        <span>
          <b>Zone:</b> {filters.zoneId === "all" ? "All" : filters.zoneId} |{" "}
          <b>Dealer:</b> {filters.dealerId === "all" ? "All" : filters.dealerId}
        </span>
        <span>Rank: Sale Amount (High to Low)</span>
      </div>
      <div className="fz-statline">
        <b>Sale: {nf(totals.totalSaleAmount)} Tk</b>
        <b>Quantity: {nf(totals.totalSaleQtyTon, 3)} Ton</b>
        <b>Target: {nf(getTarget(totals), 0)}</b>
        <b>Achievement: {nf(totals.achievementPercent ?? 0)}%</b>
        <b>Selling dealers: {nf(totals.sellingDealerCount, 0)}</b>
      </div>
      <table className="fz-table">
        <colgroup>
          <col style={{ width: "24%" }} />
          <col style={{ width: "4%" }} />
          <col style={{ width: "5.5%" }} />
          <col style={{ width: "5%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "5%" }} />
          <col style={{ width: "5.5%" }} />
          <col style={{ width: "6.5%" }} />
          <col style={{ width: "7%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "8%" }} />
          <col style={{ width: "6.5%" }} />
          <col style={{ width: "7%" }} />
        </colgroup>
        <thead>
          <tr>
            {HEADERS.map((heading) => (
              <th key={heading}>{heading}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleZones.map((zone, index) => (
            <React.Fragment key={String(zone.zoneId ?? "unassigned")}>
              <tr className="zone-row">
                <td className="name">
                  {index + 1}. {zone.zoneName}
                </td>
                <DataCells item={zone} />
              </tr>
              {withDealers &&
                (zone.dealers || [])
                  .filter(hasSales)
                  .sort(
                    (a, b) =>
                      asNumber(b.totalSaleAmount) - asNumber(a.totalSaleAmount),
                  )
                  .map((dealer) => (
                    <tr
                      key={`${zone.zoneId}-${dealer.dealerId}`}
                      className="dealer-row"
                    >
                      <td className="name">
                        <div className="dealer-name">
                          {dealer.tradeName} — {zone.zoneName}
                        </div>
                        <div className="dealer-code">
                          {dealer.dealerCode || dealer.dealerId}
                          {dealer.phone ? ` | ${dealer.phone}` : ""}
                        </div>
                      </td>
                      <DataCells item={dealer} dealer />
                    </tr>
                  ))}
            </React.Fragment>
          ))}
          {!visibleZones.length && (
            <tr>
              <td colSpan={13} className="empty">
                No feed sales found for this date range.
              </td>
            </tr>
          )}
          <tr className="grand-row">
            <td className="name">GRAND TOTAL</td>
            <DataCells item={totals} />
          </tr>
        </tbody>
      </table>
      <div className="fz-note">
        Target = approved yearly YT. Achievement = selected-period Sale (Ton) /
        Target × 100. A missing target displays 0.00% for presentation; it is
        not a measured achievement.
      </div>
      <div className="fz-signatures">
        <span>Prepared By</span>
        <span>Checked By</span>
        <span>Approved By</span>
      </div>
    </article>
  );
}

const CSS = `
.fz-screen { min-height:100vh; background:#e9edf3; color:#111827; padding:14px; }
.fz-toolbar { max-width:1600px; margin:0 auto 12px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; border:1px solid #d1d5db; padding:10px 14px; background:#fff; border-radius:8px; }
.fz-toolbar button,.fz-toolbar a { border:1px solid #cbd5e1; color:#0f172a; border-radius:6px; background:#fff; font:600 13px Arial; padding:9px 13px; text-decoration:none; cursor:pointer; }
.fz-toolbar .fz-primary { background:#2563eb; border-color:#2563eb; color:white; }
.fz-toolbar label { display:flex; align-items:center; gap:6px; font:13px Arial; }
.fz-preview-scroll { max-width:1600px; margin:auto; overflow:auto; border:1px solid #cbd5e1; background:white; box-shadow:0 4px 20px #0002; }
.fz-paper { background:white; color:#111827; box-sizing:border-box; padding:8mm; width:400mm; max-width:none; font:10px/1.35 Arial, sans-serif; }
.fz-paper .fz-topline { font-size:13px; font-weight:bold; text-align:center; letter-spacing:.4px; }
.fz-paper h1 { text-align:center; font-size:16px; margin:3px 0 10px; }
.fz-paper .fz-meta { display:flex; justify-content:space-between; gap:10px; border-block:1px solid #9ca3af; padding:6px 0; margin-bottom:6px; font-size:10px; }
.fz-paper .fz-statline { display:flex; justify-content:space-between; gap:8px; margin:8px 0 10px; font-size:10px; }
.fz-paper .fz-table { table-layout:fixed; width:100%; border-collapse:collapse; font:10px/1.25 Arial,sans-serif; }
.fz-paper .fz-table th,.fz-paper .fz-table td { box-sizing:border-box; border:1px solid #aeb6c2; padding:5px 4px; vertical-align:middle; }
.fz-paper .fz-table th { background:#dfe8f5; color:#0f172a; font-weight:bold; text-align:right; overflow-wrap:break-word; }
.fz-paper .fz-table th:first-child { text-align:left; }
.fz-paper .fz-table td.num { text-align:right; white-space:nowrap; font-variant-numeric:tabular-nums; }
.fz-paper .fz-table td.name { text-align:left; overflow-wrap:anywhere; }
.fz-paper .zone-row { background:#eaf1fa; font-weight:bold; }
.fz-paper .grand-row { background:#d1deef; font-weight:bold; }
.fz-paper .dealer-name { font-weight:600; }
.fz-paper .dealer-code { font-size:9px; color:#475569; }
.fz-paper .ach { font-weight:700; }
.fz-paper .empty { padding:20px; text-align:center; }
.fz-paper .fz-note { margin-top:9px; font-size:9px; color:#475569; }
.fz-paper .fz-signatures { display:flex; justify-content:space-between; margin:34px 40px 0; font-size:11px; }
.fz-paper .fz-signatures span { border-top:1px solid #64748b; padding:6px 24px 0; }
.fz-print-portal { display:none; }
@page { size:A3 landscape; margin:7mm; }
@media print {
  html,body { background:white !important; margin:0 !important; padding:0 !important; }
  body > *:not(.fz-print-portal) { display:none !important; }
  .fz-print-portal { display:block !important; position:static !important; width:auto !important; background:white !important; }
  .fz-print-portal .fz-paper { width:100% !important; padding:0 !important; margin:0 !important; }
  .fz-print-portal .fz-table { font-size:10px !important; }
  .fz-print-portal .fz-table thead { display:table-header-group !important; }
  .fz-print-portal .fz-table tr { break-inside:avoid; page-break-inside:avoid; }
  .fz-print-portal .fz-table th { position:static !important; }
  .fz-print-portal .zone-row,.fz-print-portal .grand-row,.fz-print-portal th { print-color-adjust:exact; -webkit-print-color-adjust:exact; }
  .fz-print-portal .fz-signatures { break-inside:avoid; }
}
`;

export default function FeedZoneWisePrint() {
  const [params] = useSearchParams();
  const startDate = params.get("startDate") || "";
  const endDate = params.get("endDate") || "";
  const zoneId = params.get("zoneId") || "all";
  const dealerId = params.get("dealerId") || "all";
  const [withDealers, setWithDealers] = useState(
    params.get("withDealers") !== "0",
  );
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const filters = useMemo(
    () => ({ startDate, endDate, zoneId, dealerId }),
    [startDate, endDate, zoneId, dealerId],
  );

  useEffect(() => {
    let active = true;
    if (!startDate || !endDate) {
      setError("Start and end dates are required.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    service
      .getFeedWiseZoneReport(filters)
      .then((result) => {
        if (active) setReport(result);
      })
      .catch((err) => {
        if (active)
          setError(
            err?.response?.data?.message ||
              err.message ||
              "Unable to load print report",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, startDate, endDate]);

  return (
    <>
      <style>{CSS}</style>
      <div className="fz-screen">
        <div className="fz-toolbar">
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <Link to="/reports-feed-zone-wise">← Back to Report</Link>
            <strong style={{ font: "600 14px Arial" }}>
              Feed Zone Wise — Print Preview
            </strong>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <label>
              <input
                type="checkbox"
                checked={withDealers}
                onChange={(e) => setWithDealers(e.target.checked)}
              />{" "}
              Include Dealer Details
            </label>
            <button
              type="button"
              className="fz-primary"
              disabled={loading || !!error || !report}
              onClick={() => window.print()}
            >
              Print / Save PDF
            </button>
          </div>
        </div>
        {loading ? (
          <div className="fz-toolbar">Loading print report...</div>
        ) : error ? (
          <div className="fz-toolbar" style={{ color: "#b91c1c" }}>
            {error}
          </div>
        ) : (
          <div className="fz-preview-scroll">
            <PrintPaper
              report={report}
              filters={filters}
              withDealers={withDealers}
            />
          </div>
        )}
      </div>
      {!loading &&
        !error &&
        report &&
        createPortal(
          <div className="fz-print-portal">
            <PrintPaper
              report={report}
              filters={filters}
              withDealers={withDealers}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
