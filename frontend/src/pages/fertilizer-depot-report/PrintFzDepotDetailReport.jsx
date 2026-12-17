import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import FeedDashboardService from "@/services/FeedDashboardService";
import EmployeeService from "@/services/EmployeeService";

import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";

const svc = new FeedDashboardService();

export default function PrintFzDepotDetailReport() {
  const [searchParams] = useSearchParams();

  // ---------- helpers ----------
  const N = (v) => Number(v || 0);
  const F2 = (v) => N(v).toFixed(2);
  const dayKey = (v) => (v ? dayjs(v).format("YYYY-MM-DD") : "");

  // URL filters (single-search expected)
  const filters = {
    sectorId: searchParams.get("sectorId") || "",
    productId: searchParams.get("productId") || "",
    salesPerson: searchParams.get("salesPerson") || "",
    dealerId: searchParams.get("dealerId") || "",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
  };

  // ---------- state ----------
  const [summary, setSummary] = useState([]);
  const [summaryMerged, setSummaryMerged] = useState([]);
  const [detail, setDetail] = useState([]);
  const [returnsByPBDS, setReturnsByPBDS] = useState({});
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [employeeMap, setEmployeeMap] = useState({});
  const [loading, setLoading] = useState(false);

  // PBDS key
  const pbdsKey = (o) => {
    const pid = String(o.productId ?? o.product_id ?? "");
    const dealer = String(o.dealerId ?? o.dealer_id ?? "");
    const sp = String(o.salesPerson ?? o.sales_person ?? "");
    const sector = String(o.salesPointId ?? o.sales_point_id ?? "");
    const invDate = dayKey(o.invoice_date ?? o.invoiceDate);
    return `${pid}::${dealer}::${sector}::${sp}::${invDate}`;
  };

  // -------- fetch employee map once --------
  useEffect(() => {
    (async () => {
      try {
        const emp = await new EmployeeService().getSalesEmpList();
        const map = {};
        emp.forEach((e) => (map[String(e.employeeId)] = e.employeeName));
        setEmployeeMap(map);
      } catch {}
    })();
  }, []);

  // -------- fetch report data --------
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const payload = {
          sectorId: filters.sectorId || undefined,
          productId: filters.productId || undefined,
          salesPerson: filters.salesPerson || undefined,
          dealerId: filters.dealerId || undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
          page: 1,
          limit: 5000,
        };
        Object.keys(payload).forEach(
          (k) => payload[k] === undefined && delete payload[k],
        );

        const res = await svc.getFzDepotSummary(payload);

        // ---- DETAIL rows ----
        const rows = Array.isArray(res?.detail)
          ? res.detail
          : Array.isArray(res?.detail?.data)
            ? res.detail.data
            : [];

        // ✅ selected SP name (from query) fallback
        const selectedSpId = String(filters.salesPerson || "").trim();
        const selectedSpName = selectedSpId
          ? employeeMap[selectedSpId] || ""
          : "";

        const withSp = rows.map((d) => {
          const id = String(d.salesPerson ?? d.sales_person ?? "").trim();
          const mapped = id ? employeeMap[id] : "";
          return {
            ...d,
            spLabel: mapped || selectedSpName || "N/A", // ✅ fallback to selected SP
          };
        });
        setDetail(withSp);

        // ---- SUMMARY from API ----
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
        setSummary(srcSummary);

        // ---- RETURNS normalize ----
        const rawReturns =
          (res?.returns && typeof res.returns === "object"
            ? Object.values(res.returns).flat()
            : Array.isArray(res?.returns)
              ? res.returns
              : []) || [];

        const byProduct = {};
        rawReturns.forEach((r) => {
          const pid = String(r.productId ?? r.product_id ?? "");
          if (!pid) return;
          const rbag =
            r.rBagQty != null
              ? N(r.rBagQty)
              : (() => {
                  const rq = N(r.rQty);
                  const sw = N(r.sizeOrWeight);
                  return sw > 0 ? rq / sw : 0;
                })();
          const ramt =
            r.rBagAmount != null ? N(r.rBagAmount) : N(r.rQty) * N(r.salePrice);
          byProduct[pid] ??= { bag: 0, amt: 0 };
          byProduct[pid].bag += rbag;
          byProduct[pid].amt += ramt;
        });
        setReturnsByProduct(byProduct);

        const byPBDS = {};
        rawReturns.forEach((r) => {
          const key = pbdsKey(r);
          const rbag =
            r.rBagQty != null
              ? N(r.rBagQty)
              : (() => {
                  const rq = N(r.rQty);
                  const sw = N(r.sizeOrWeight);
                  return sw > 0 ? rq / sw : 0;
                })();
          const ramt =
            r.rBagAmount != null ? N(r.rBagAmount) : N(r.rQty) * N(r.salePrice);
          byPBDS[key] ??= { bag: 0, amt: 0 };
          byPBDS[key].bag += rbag;
          byPBDS[key].amt += ramt;
        });
        setReturnsByPBDS(byPBDS);

        // ---- MERGE summary + returns (bag-wise) ----
        const merged = srcSummary.map((row) => {
          const pid = String(row.productId);
          const ret = byProduct[pid] || { bag: 0, amt: 0 };

          const tqb = N(
            row.total_qty_bag ?? row.total_bag_qty ?? row.total_qty,
          );
          const ta = N(row.total_amount);
          const avg = N(row.avg_price_per_bag ?? row.avg_price);

          return {
            ...row,
            total_qty_bag: tqb,
            avg_price_per_bag: avg,
            total_amount: ta,
            return_qty_bag: +ret.bag.toFixed(2),
            return_amount: +ret.amt.toFixed(2),
            net_qty_bag: +(tqb - ret.bag).toFixed(2),
            net_amount: +(ta - ret.amt).toFixed(2),
          };
        });
        setSummaryMerged(merged);
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.sectorId,
    filters.productId,
    filters.salesPerson,
    filters.dealerId,
    filters.startDate,
    filters.endDate,
    employeeMap,
  ]);

  useEffect(() => {
    if (!detail.length) return;
    const selectedSpId = String(filters.salesPerson || "").trim();
    const selectedSpName = selectedSpId ? employeeMap[selectedSpId] || "" : "";
    setDetail((prev) =>
      prev.map((d) => {
        const id = String(d.salesPerson ?? d.sales_person ?? "").trim();
        const mapped = id ? employeeMap[id] : "";
        return { ...d, spLabel: mapped || selectedSpName || "N/A" };
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeMap]);

  // -------- chips --------
  const chips = useMemo(() => {
    const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
    const out = [];
    if (filters.sectorId) {
      out.push({
        k: "Depot",
        v: uniq(detail.map((d) => d.salespointname)).join(", "),
      });
    }
    if (filters.productId) {
      out.push({
        k: "Product",
        v: uniq(detail.map((d) => d.productname)).join(", "),
      });
    }
    if (filters.salesPerson) {
      const byMap = employeeMap[String(filters.salesPerson)] || "";
      const fromRows = uniq(detail.map((d) => d.spLabel)).join(", ");
      out.push({ k: "SalesPerson", v: byMap || fromRows || "N/A" });
    }
    if (filters.dealerId) {
      out.push({
        k: "Dealer",
        v: uniq(detail.map((d) => d.dealername)).join(", "),
      });
    }
    if (filters.startDate)
      out.push({ k: "From", v: dayjs(filters.startDate).format("DD/MM/YYYY") });
    if (filters.endDate)
      out.push({ k: "To", v: dayjs(filters.endDate).format("DD/MM/YYYY") });
    return out;
  }, [filters, detail, employeeMap]);

  // -------- totals --------
  const tableTotals = useMemo(() => {
    const t = {
      bag: 0,
      amount: 0,
      rbag: 0,
      ramount: 0,
      nbag: 0,
      namount: 0,
      avg: 0,
    };
    (summaryMerged || []).forEach((r) => {
      t.bag += N(r.total_qty_bag);
      t.amount += N(r.total_amount);
      t.rbag += N(r.return_qty_bag);
      t.ramount += N(r.return_amount);
      t.nbag += N(r.net_qty_bag);
      t.namount += N(r.net_amount);
    });
    t.avg = t.bag > 0 ? t.amount / t.bag : 0;
    const f = (v) => N(v).toFixed(2);
    return { ...t, f };
  }, [summaryMerged]);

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
        <Link to="/fz-depot-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h2 className="mb-3 text-center text-lg font-bold">
        Total Fertilizer Depot Details Report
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

      {/* Product-wise summary */}
      <table className="mb-4 w-full border-collapse border text-sm">
        <thead>
          <tr>
            <th className="border p-2">#</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Qty (bag)</th>
            <th className="border p-2">Avg/bag</th>
            <th className="border p-2">Amount</th>
            <th className="border p-2">Return (bag)</th>
            <th className="border p-2">Return Amt</th>
            <th className="border p-2">Net (bag)</th>
            <th className="border p-2">Net Amount</th>
          </tr>
        </thead>
        <tbody>
          {summaryMerged.map((r, i) => (
            <tr key={i} className="text-center">
              <td className="border p-2">{i + 1}</td>
              <td className="border p-2 text-left">{r.productname}</td>
              <td className="border p-2">{F2(r.total_qty_bag)}</td>
              <td className="border p-2">{F2(r.avg_price_per_bag)}</td>
              <td className="border p-2">{F2(r.total_amount)}</td>
              <td className="border p-2">{F2(r.return_qty_bag)}</td>
              <td className="border p-2">{F2(r.return_amount)}</td>
              <td className="border p-2">{F2(r.net_qty_bag)}</td>
              <td className="border p-2">{F2(r.net_amount)}</td>
            </tr>
          ))}

          <tr className="font-semibold">
            <td className="border p-2 text-right" colSpan={2}>
              Total:
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.bag)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.avg)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.amount)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.rbag)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.ramount)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.nbag)}
            </td>
            <td className="border p-2 text-center">
              {tableTotals.f(tableTotals.namount)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Full details */}
      <table className="w-full border-collapse border text-xs">
        <thead>
          <tr>
            <th className="border p-2">Depot</th>
            <th className="border p-2">Dealer</th>
            <th className="border p-2">Product</th>
            <th className="border p-2">Sale Date</th>
            <th className="border p-2">SP</th>
            <th className="border p-2">Qty (bag)</th>
            <th className="border p-2">Sale P</th>
            <th className="border p-2">Amt</th>
            <th className="border p-2">Return (bag)</th>
            <th className="border p-2">Return Amt</th>
          </tr>
        </thead>
        <tbody>
          {detail.map((d, idx) => {
            const ret = returnsByPBDS[pbdsKey(d)] || { bag: 0, amt: 0 };
            const bagQty = N(d.total_qty_bag ?? d.total_bag_qty);
            return (
              <tr key={idx} className="text-center">
                <td className="border p-2">{d.salespointname}</td>
                <td className="border p-2">{d.dealername}</td>
                <td className="border p-2">{d.productname}</td>
                <td className="border p-2">
                  {dayjs(d.invoice_date).format("DD/MM/YYYY")}
                </td>
                <td className="border p-2">{d.spLabel || "N/A"}</td>{" "}
                <td className="border p-2">{F2(bagQty)}</td>
                <td className="border p-2">{F2(d.salePrice)}</td>
                <td className="border p-2">{F2(d.total_amount)}</td>
                <td className="border p-2">{F2(ret.bag)}</td>
                <td className="border p-2">{F2(ret.amt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
