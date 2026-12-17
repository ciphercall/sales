import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";
import FeedDashboardService from "@/services/FeedDashboardService";
import { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";

const svc = new FeedDashboardService();

export default function PrintChicksHatchDetailReport() {
  const [sp] = useSearchParams();

  // Parse product ids from query (?pId[]=1&pId[]=2 or ?pId=1,2)
  const pIdArr = sp.getAll("pId[]");
  const pIdCsv = sp.get("pId") || "";
  const pIds =
    pIdArr.length > 0
      ? pIdArr
      : pIdCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  // NEW: Parse salesPerson ids from query (?salesPerson[]=1&... or ?salesPerson=1,2)
  const spArr = sp.getAll("salesPerson[]");
  const spCsv = sp.get("salesPerson") || "";
  const salesPersons =
    spArr.length > 0
      ? spArr
      : spCsv
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  // expected single-search params (but pId & salesPerson may be multi)
  const filters = {
    sectorId: sp.get("sectorId") || "",
    pId: pIds, // array
    salesPerson: salesPersons, // array
    dealerId: sp.get("dealerId") || "",
    startDate: sp.get("startDate") || "",
    endDate: sp.get("endDate") || "",
  };

  const [summary, setSummary] = useState([]); // raw summary (from API)
  const [summaryMerged, setSummaryMerged] = useState([]); // summary + returns + nets
  const [detail, setDetail] = useState([]); // full details
  const [returnsByPBDS, setReturnsByPBDS] = useState({}); // exact match map for details
  const [returnsByProduct, setReturnsByProduct] = useState({}); // product-wise map for summary
  const [loading, setLoading] = useState(false);

  // Detail rows only carry `salesPointId` + `salespointname`; the canonical
  // sector code is resolved from the sector master, never from the row id.
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  // PBDS key (product+batch+dealer+sector+salesPerson)
  const pbdsKey = (o) => {
    const pid = String(o.productId ?? o.pId ?? o.pid ?? "");
    const batch = String(o.batchNo ?? "");
    const dealer = String(o.dealerId ?? o.dealer_id ?? "");
    const sperson = String(o.salesPerson ?? o.sales_person ?? "");
    const sector = String(o.salesPointId ?? o.sales_point_id ?? "");
    return `${pid}::${batch}::${dealer}::${sector}::${sperson}`;
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await svc.getChicksHatchSummary({
          ...filters,
          page: 1,
          limit: 5000,
        });

        const rows = Array.isArray(res?.detail?.data) ? res.detail.data : [];
        setDetail(rows);

        // raw summary (product-wise)
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
        setSummary(srcSummary);

        // RETURNS (flatten either array or grouped object)
        const flat =
          Array.isArray(res?.returns) && res.returns.length
            ? res.returns
            : Object.values(res?.returns || {}).flat();

        // product-wise (for summary table/net)
        const byProduct = {};
        flat.forEach((r) => {
          const pid = String(r.productId ?? r.pId ?? "");
          const rq = Number(r.rQty ?? 0) || 0;
          const price = Number(r.salePrice ?? 0) || 0;
          byProduct[pid] ??= { qty: 0, amount: 0 };
          byProduct[pid].qty += rq;
          byProduct[pid].amount += rq * price;
        });
        setReturnsByProduct(byProduct);

        // PBDS exact match (for details table)
        const byPBDS = {};
        flat.forEach((r) => {
          const key = pbdsKey(r);
          const rq = Number(r.rQty ?? 0) || 0;
          const price = Number(r.salePrice ?? 0) || 0;
          byPBDS[key] ??= { qty: 0, amount: 0 };
          byPBDS[key].qty += rq;
          byPBDS[key].amount += rq * price;
        });
        setReturnsByPBDS(byPBDS);

        // merge into summary rows with return & net
        const merged = srcSummary.map((row) => {
          const pid = String(row.pId);
          const ret = byProduct[pid] || { qty: 0, amount: 0 };
          const tq = Number(row.total_qty || 0) || 0;
          const ta = Number(row.total_amount || 0) || 0;
          return {
            ...row,
            return_qty: Number(ret.qty.toFixed(2)),
            return_amount: Number(ret.amount.toFixed(2)),
            net_qty: Number((tq - ret.qty).toFixed(2)),
            net_amount: Number((ta - ret.amount).toFixed(2)),
          };
        });
        setSummaryMerged(merged);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once for print page

  // chips: show NAMES (derive from details) instead of IDs
  const chips = useMemo(() => {
    const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
    const names = {
      Hatchery: filters.sectorId
        ? uniq(detail.map((d) => sectorText(d, d.salespointname, ""))).join(
            ", ",
          )
        : "",
      Product: filters.pId?.length
        ? uniq(detail.map((d) => d.productname)).join(", ")
        : "",
      SalesPerson: filters.salesPerson?.length
        ? uniq(detail.map((d) => d.spname || "N/A")).join(", ")
        : "",
      Dealer: filters.dealerId
        ? uniq(detail.map((d) => d.dealername)).join(", ")
        : "",
      From: filters.startDate
        ? dayjs(filters.startDate).format("DD/MM/YYYY")
        : "",
      To: filters.endDate ? dayjs(filters.endDate).format("DD/MM/YYYY") : "",
    };
    return Object.entries(names)
      .filter(([, v]) => v)
      .map(([k, v]) => ({ k, v }));
  }, [filters, detail]);

  // totals for summary table footer
  const tableTotals = useMemo(() => {
    const t = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
      avg: 0,
    };
    (summaryMerged || []).forEach((r) => {
      t.qty += Number(r.total_qty || 0);
      t.amount += Number(r.total_amount || 0);
      t.rqty += Number(r.return_qty || 0);
      t.ramount += Number(r.return_amount || 0);
      t.net_qty += Number(r.net_qty || 0);
      t.net_amount += Number(r.net_amount || 0);
    });
    t.avg = t.qty > 0 ? t.amount / t.qty : 0;
    const f = (v) => Number(v || 0).toFixed(2);
    return { ...t, f };
  }, [summaryMerged]);

  const f2 = (v) => Number(v || 0).toFixed(2);

  return (
    <div className="print-black">
      <style>{`@media print{body{color:black!important;background:white!important}.print-black{color:black!important}table,th,td{color:black!important;border-color:black!important}}`}</style>

      <LetterHead />

      <div className="mb-2 flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/chicks-hatch-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-3 text-center text-lg font-bold">
        Total Chicks Hatch Details Report
      </h2>

      {chips.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {chips.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs"
            >
              <strong>{c.k}:</strong> {c.v}
            </span>
          ))}
        </div>
      )}

      {/* Product-wise summary WITH returns + totals */}
      <table className="mb-4 w-full border-collapse border text-sm">
        <thead>
          <tr>
            <th className="border p-2">#</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Qty</th>
            <th className="border p-2">Avg Price</th>
            <th className="border p-2">Amount</th>
            <th className="border p-2">Return(pcs)</th>
            <th className="border p-2">Return Amt</th>
            <th className="border p-2">Net Qty</th>
            <th className="border p-2">Net Amount</th>
          </tr>
        </thead>
        <tbody>
          {summaryMerged.map((r, i) => (
            <tr key={i} className="text-center">
              <td className="border p-2">{i + 1}</td>
              <td className="border p-2 text-left">{r.productname}</td>
              <td className="border p-2">{f2(r.total_qty)}</td>
              <td className="border p-2">{f2(r.avg_price)}</td>
              <td className="border p-2">{f2(r.total_amount)}</td>
              <td className="border p-2">{f2(r.return_qty)}</td>
              <td className="border p-2">{f2(r.return_amount)}</td>
              <td className="border p-2">{f2(r.net_qty)}</td>
              <td className="border p-2">{f2(r.net_amount)}</td>
            </tr>
          ))}

          <tr className="font-semibold">
            <td className="border p-2 text-right" colSpan={2}>
              Total:
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.qty)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.avg)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.amount)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.rqty)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.ramount)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.net_qty)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.net_amount)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* FULL details table (PBDS exact return match) */}
      <table className="w-full border-collapse border text-xs">
        <thead>
          <tr>
            <th className="border p-2">Hatchery</th>
            <th className="border p-2">Dealer</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Batch No</th>
            <th className="border p-2">Hatch Date</th>
            <th className="border p-2">SP</th>
            <th className="border p-2">Qty (pcs)</th>
            <th className="border p-2">Sale P</th>
            <th className="border p-2">Amt</th>
            <th className="border p-2">Return (pcs)</th>
            <th className="border p-2">Return Amt</th>
          </tr>
        </thead>
        <tbody>
          {detail.map((d, idx) => {
            const ret = returnsByPBDS[pbdsKey(d)] || { qty: 0, amount: 0 };
            return (
              <tr key={idx} className="text-center">
                <td className="border p-2">
                  {sectorText(d, d.salespointname, "")}
                </td>
                <td className="border p-2">{d.dealername}</td>
                <td className="border p-2">{d.productname}</td>
                <td className="border p-2">{d.batchNo || "—"}</td>
                <td className="border p-2">
                  {dayjs(d.invoice_date).format("DD/MM/YYYY")}
                </td>
                <td className="border p-2">{d.spname || "N/A"}</td>
                <td className="border p-2">{f2(d.total_qty)}</td>
                <td className="border p-2">{f2(d.salePrice)}</td>
                <td className="border p-2">{f2(d.total_amount)}</td>
                <td className="border p-2">{f2(ret.qty)}</td>
                <td className="border p-2">{f2(ret.amount)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
