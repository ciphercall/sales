import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import FeedDashboardService from "@/services/FeedDashboardService";
import { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import GroupedHatchTable from "./GroupedHatchTable";

import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";
import EmployeeService from "@/services/EmployeeService";

const svc = new FeedDashboardService();

// helpers
const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const pick = (obj, keys, def = undefined) => {
  for (const k of keys) if (obj && obj[k] != null) return obj[k];
  return def;
};

export default function PrintChicksHatchTotalReport() {
  const [searchParams] = useSearchParams();

  // Selected hatchery is only known by id/name in the returned rows; the
  // canonical sector code is resolved from the sector master.
  const { codeFor } = useSectorCodeMap();

  // data
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [grand, setGrand] = useState({ qty: 0, amount: 0 });
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});
  const [loading, setLoading] = useState(false);

  // ---- parse pId (multi or single csv) ----
  const pIdArr = searchParams.getAll("pId[]");
  const pIdCsv = searchParams.get("pId") || "";
  const pIds = pIdArr.length
    ? pIdArr
    : pIdCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  // ---- NEW: parse salesPerson (multi or single csv) ----
  const spArr = searchParams.getAll("salesPerson[]");
  const spCsv = searchParams.get("salesPerson") || "";
  const salesPersons = spArr.length
    ? spArr
    : spCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const filters = {
    sectorId: searchParams.get("sectorId") || "",
    pId: pIds,
    salesPerson: salesPersons, // <- now array-aware
    dealerId: searchParams.get("dealerId") || "",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
  };

  const groupParam = searchParams.get("group") || ""; // "dealerId" | "salesPerson" | "salesPointId" | "pId"
  const groupProductFamily = searchParams.get("groupProductFamily") === "1";
  const groupMode = useMemo(() => {
    if (groupParam === "dealerId")
      return {
        key: "dealerId",
        labelKey: "dealername",
        title: groupProductFamily
          ? "Dealer-wise Product Category Summary"
          : "Dealer-wise Summary",
      };
    if (groupParam === "salesPerson")
      return {
        key: "salesPerson",
        labelKey: "spname",
        title: groupProductFamily
          ? "Sales P-wise Product Category Summary"
          : "Sales P-wise Summary",
      };
    if (groupParam === "salesPointId")
      return {
        key: "salesPointId",
        labelKey: "salespointname",
        title: groupProductFamily
          ? "Hatchery-wise Product Category Summary"
          : "Hatchery-wise Summary",
      };
    if (groupParam === "all")
      return {
        key: "__all__",
        labelKey: "__allLabel",
        title: "Product Category-wise Summary",
      };
    if (groupParam === "pId")
      return {
        key: "pId",
        labelKey: "productname",
        title: "Product-wise Summary",
      };
    return null;
  }, [groupParam, groupProductFamily]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await svc.getChicksHatchSummary({
          ...filters,
          page: 1,
          limit: 2000,
        });

        const rows = Array.isArray(res?.detail?.data)
          ? res.detail.data
          : Array.isArray(res?.detail)
            ? res.detail
            : [];
        setDetail(rows);
        setGrand(res?.grand || { qty: 0, amount: 0 });

        // ---------- RETURNS normalize ----------
        const rawReturns =
          Array.isArray(res?.returns) && res.returns.length
            ? res.returns
            : Object.values(res?.returns || {}).flat();

        // A) product-wise
        const byProduct = {};
        for (const r of rawReturns) {
          const pid = String(
            pick(r, ["productId", "pId", "pid", "product_id"], ""),
          );
          const rq =
            Number(pick(r, ["rQty", "rqty", "returnQty", "qty"], 0)) || 0;
          const price =
            Number(pick(r, ["salePrice", "price", "unit_price"], 0)) || 0;
          if (!byProduct[pid]) byProduct[pid] = { qty: 0, amount: 0 };
          byProduct[pid].qty += rq;
          byProduct[pid].amount += rq * price;
        }
        setReturnsByProduct(byProduct);

        // B) group + product-wise
        const byGroupAndProduct = {};
        if (groupMode && !["pId", "__all__"].includes(groupMode.key)) {
          const k = groupMode.key;
          const alt = snake(k);
          for (const r of rawReturns) {
            const g = String(pick(r, [k, alt], ""));
            const pid = String(
              pick(r, ["productId", "pId", "pid", "product_id"], ""),
            );
            const rq =
              Number(pick(r, ["rQty", "rqty", "returnQty", "qty"], 0)) || 0;
            const price =
              Number(pick(r, ["salePrice", "price", "unit_price"], 0)) || 0;
            if (!byGroupAndProduct[g]) byGroupAndProduct[g] = {};
            if (!byGroupAndProduct[g][pid])
              byGroupAndProduct[g][pid] = { qty: 0, amount: 0 };
            byGroupAndProduct[g][pid].qty += rq;
            byGroupAndProduct[g][pid].amount += rq * price;
          }
        }
        setReturnsByGroupAndProduct(byGroupAndProduct);

        // C) merge with product summary
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
        const merged = srcSummary.map((row) => {
          const pid = String(row.pId);
          const r = byProduct[pid] || { qty: 0, amount: 0 };
          const tq = Number(row.total_qty || 0) || 0;
          const ta = Number(row.total_amount || 0) || 0;
          return {
            ...row,
            return_qty: Number(r.qty.toFixed(2)),
            return_amount: Number(r.amount.toFixed(2)),
            net_qty: Number((tq - r.qty).toFixed(2)),
            net_amount: Number((ta - r.amount).toFixed(2)),
          };
        });
        setSummary(merged);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // salesPerson
  const [salesPersonNames, setSalesPersonNames] = useState("");
  useEffect(() => {
    (async () => {
      if (salesPersons.length > 0) {
        try {
          const empSvc = new EmployeeService();
          const emps = await empSvc.withoutProductionFarm();
          const filtered = emps.filter((e) =>
            salesPersons.includes(String(e.id)),
          );
          const names = filtered.map((e) => e.employeeName).join(", ");
          setSalesPersonNames(names);
        } catch (err) {
          console.error("❌ Failed to fetch employee names:", err);
        }
      }
    })();
  }, [salesPersons]);

  // salesPerson

  // Get the selected hatchery name from the returned detail rows.
  // When Hatchery = All, the print chip will show "All".
  const hatcheryName = useMemo(() => {
    if (groupParam === "salesPointId" && !filters.sectorId) return "All";
    if (!filters.sectorId) return "";

    const rowWithHatchery = (detail || []).find((row) => row?.salespointname);

    // `Name (code)` — code resolved from the sector master, not the row id.
    return sectorLabel(
      {
        name: rowWithHatchery?.salespointname,
        sectorCode: codeFor({ salesPointId: filters.sectorId }),
      },
      rowWithHatchery?.salespointname || `Sector ID: ${filters.sectorId}`,
    );
  }, [detail, filters.sectorId, groupParam, codeFor]);

  const dealerName = useMemo(() => {
    if (groupParam === "dealerId" && !filters.dealerId) return "All";
    if (!filters.dealerId) return "";

    const rowWithDealer = (detail || []).find((row) => row?.dealername);

    return rowWithDealer?.dealername || `Dealer ID: ${filters.dealerId}`;
  }, [detail, filters.dealerId, groupParam]);

  // chips (print summary of filters)
  const chips = useMemo(() => {
    const names = {
      Hatchery: hatcheryName,
      Product:
        groupParam === "pId" || (groupProductFamily && pIds.length === 0)
          ? "All"
          : "",
      SalesPerson:
        groupParam === "salesPerson" && salesPersons.length === 0 ? "All" : "",
      Dealer: dealerName,
      From: filters.startDate
        ? dayjs(filters.startDate).format("DD/MM/YYYY")
        : "",
      To: filters.endDate ? dayjs(filters.endDate).format("DD/MM/YYYY") : "",
    };

    return Object.entries(names)
      .filter(([, value]) => value)
      .map(([key, value]) => ({ k: key, v: value }));
  }, [
    hatcheryName,
    dealerName,
    groupParam,
    groupProductFamily,
    pIds.length,
    salesPersons.length,
    filters.startDate,
    filters.endDate,
  ]);

  // header totals (same math)
  const headerTotals = useMemo(() => {
    const totals = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
    };
    (summary || []).forEach((r) => {
      const tq = Number(r.total_qty || 0);
      const ta = Number(r.total_amount || 0);
      const rq = Number(r.return_qty || 0);
      const ra = Number(r.return_amount || 0);
      totals.qty += tq;
      totals.amount += ta;
      totals.rqty += rq;
      totals.ramount += ra;
      totals.net_qty += tq - rq;
      totals.net_amount += ta - ra;
    });
    const avg =
      Number(grand.qty || 0) > 0
        ? (Number(grand.amount || 0) / Number(grand.qty || 0)).toFixed(2)
        : "0.00";
    const f = (v) => Number(v || 0).toFixed(2);
    return { ...totals, avg_price: avg, f };
  }, [summary, grand]);

  // table totals (single)
  const tableTotals = useMemo(() => {
    const t = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
    };
    (summary || []).forEach((r) => {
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
  }, [summary]);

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
        Total Chicks Hatch Report
      </h2>

      {/* chips */}
      {/* {chips.length > 0 && (
        <div className="mb-3 flex flex-wrap justify-start gap-2">
          {chips.map((c, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs"
            >
              <strong>{c.k}:</strong> {c.v}
            </span>
          ))}
        </div>
      )} */}
      {(chips.length > 0 || salesPersonNames) && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {/* Left side: From, To + Sales Person  */}
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((c, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs"
              >
                <strong>{c.k}:</strong> {c.v}
              </span>
            ))}

            {salesPersonNames && (
              <span className="inline-flex items-center gap-1 rounded border px-3 py-1 text-xs font-semibold">
                Sales Person: {salesPersonNames}
              </span>
            )}
          </div>
        </div>
      )}

      {/* summary strip */}
      {summary.length > 0 && (
        <div className="mb-3 rounded border px-4 py-2 font-semibold">
          <span className="mr-3">
            {groupMode ? groupMode.title : "Summary-"}
          </span>
          <span className="mr-3">Qty: {headerTotals.f(headerTotals.qty)}</span>
          <span className="mr-3">Avg: {headerTotals.avg_price}</span>
          <span className="mr-3">
            Amt: {headerTotals.f(headerTotals.amount)}
          </span>
          <span className="mr-3">
            Ret Pcs: {headerTotals.f(headerTotals.rqty)}
          </span>
          <span className="mr-3">
            Ret Amt: {headerTotals.f(headerTotals.ramount)}
          </span>
          <span className="mr-3">
            Net Q: {headerTotals.f(headerTotals.net_qty)}
          </span>
          <span className="mr-3">
            Net A: {headerTotals.f(headerTotals.net_amount)}
          </span>
        </div>
      )}

      {/* grouped result, including optional product-family grouping */}
      {groupMode && detail.length > 0 && (
        <GroupedHatchTable
          rows={detail}
          groupBy={groupMode}
          title={groupMode.title}
          returnsByProduct={returnsByProduct}
          returnsByGroupAndProduct={returnsByGroupAndProduct}
          groupProductFamily={groupProductFamily}
          showDetails={false}
          showGrandTotal
        />
      )}

      {/* single (product-wise table) */}
      {!groupMode && (
        <table className="w-full border-collapse border text-sm">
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
            {summary.map((r, i) => (
              <tr key={i} className="text-center">
                <td className="border p-2">{i + 1}</td>
                <td className="border p-2 text-left">{r.productname}</td>
                <td className="border p-2">
                  {Number(r.total_qty || 0).toFixed(2)}
                </td>
                <td className="border p-2">
                  {Number(r.avg_price || 0).toFixed(2)}
                </td>
                <td className="border p-2">
                  {Number(r.total_amount || 0).toFixed(2)}
                </td>
                <td className="border p-2">
                  {Number(r.return_qty || 0).toFixed(2)}
                </td>
                <td className="border p-2">
                  {Number(r.return_amount || 0).toFixed(2)}
                </td>
                <td className="border p-2">
                  {Number(r.net_qty || 0).toFixed(2)}
                </td>
                <td className="border p-2">
                  {Number(r.net_amount || 0).toFixed(2)}
                </td>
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
      )}

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
