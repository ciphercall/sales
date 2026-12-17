import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import FeedDashboardService from "@/services/FeedDashboardService";
import GroupedDepotTable from "./GroupedDepotTable";
import EmployeeService from "@/services/EmployeeService";

import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";

const svc = new FeedDashboardService();

export default function PrintLbDepotTotalReport() {
  const [searchParams] = useSearchParams();

  // -------- helpers --------
  const g = (k, ...alts) => {
    const keys = [k, ...alts];
    for (const kk of keys) {
      const v = searchParams.get(kk);
      if (v !== null && v !== undefined && v !== "") return v;
    }
    return "";
  };
  const N = (v) => Number(v || 0);
  const F2 = (v) => N(v).toFixed(2);

  // -------- URL filters --------
  const filters = {
    sectorId: g("sectorId"),
    productId: g("productId"),
    salesPerson: g("salesPerson"),
    dealerId: g("dealerId"),
    startDate: g("startDate"),
    endDate: g("endDate"),
  };

  // optional group hint (?group=sp|dealer|sector|product)
  const groupHint = (g("group") || "").toLowerCase();

  // -------- state --------
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});
  const [loading, setLoading] = useState(false);

  // raw for returns-grouping
  const [rawForGrouping, setRawForGrouping] = useState({
    rows: [],
    rawReturns: [],
  });

  // ====== CHANGED: employee map (ID -> Name) ======
  const [employeeMap, setEmployeeMap] = useState({});
  useEffect(() => {
    (async () => {
      try {
        const emp = await new EmployeeService().getSalesEmpList();
        const map = {};
        emp.forEach((e) => {
          map[String(e.employeeId)] = String(e.employeeName);
        });
        setEmployeeMap(map);
      } catch {}
    })();
  }, []);

  // -------- fetch --------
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

        const res = await svc.getLbDepotSummary(payload);

        // detail rows
        const rows = Array.isArray(res?.detail)
          ? res.detail
          : Array.isArray(res?.detail?.data)
            ? res.detail.data
            : [];

        // ====== CHANGED: attach spLabel using employeeMap ======
        const rowsWithLabel = rows.map((d) => {
          const spId = String(d.salesPerson ?? d.sales_person ?? "").trim();
          const spName = spId ? employeeMap[spId] : "";
          return { ...d, spLabel: spName || "N/A" };
        });
        setDetail(rowsWithLabel);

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
          byProduct[pid] ??= { qty: 0, amount: 0 };
          byProduct[pid].qty += rbag;
          byProduct[pid].amount += ramt;
        });
        setReturnsByProduct(byProduct);

        // ---- SUMMARY + RETURNS merge ----
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
        const merged = srcSummary.map((row) => {
          const pid = String(row.productId);
          const ret = byProduct[pid] || { qty: 0, amount: 0 };
          const tq = N(row.total_bag_qty ?? row.total_qty_bag ?? row.total_qty);
          const ta = N(row.total_amount);
          const avg = N(row.avg_price);
          return {
            ...row,
            total_qty: tq,
            avg_price: avg,
            total_amount: ta,
            return_qty: N(ret.qty),
            return_amount: N(ret.amount),
            net_qty: tq - N(ret.qty),
            net_amount: ta - N(ret.amount),
          };
        });
        setSummary(merged);

        setRawForGrouping({ rows: rowsWithLabel, rawReturns });
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeMap]);
  // -------- grouping --------
  const primaryGroup = useMemo(() => {
    if (groupHint === "dealer")
      return {
        key: "dealerId",
        labelKey: "dealername",
        title: "Dealer-wise Summary",
      };
    if (groupHint === "sp")
      return {
        key: "salesPerson",
        labelKey: "spLabel",
        title: "Sales P-wise Summary",
      };
    if (groupHint === "sector")
      return {
        key: "salesPointId",
        labelKey: "salespointname",
        title: "Depot-wise Summary",
      };
    if (groupHint === "product")
      return {
        key: "productId",
        labelKey: "productname",
        title: "Product-wise Summary",
      };
    return null;
  }, [groupHint]);

  // single-search → ungrouped
  const forceNoGroup = useMemo(() => {
    const exact = [
      !!filters.sectorId,
      !!filters.productId,
      !!filters.salesPerson,
      !!filters.dealerId,
    ].filter(Boolean).length;
    return exact === 1;
  }, [filters]);

  const inferredGroup = useMemo(() => {
    if (primaryGroup || forceNoGroup) return null;
    const rows = rawForGrouping.rows || [];
    const uniq = (arr) => new Set(arr.filter(Boolean));

    if (uniq(rows.map((r) => String(r.dealerId ?? ""))).size > 1)
      return {
        key: "dealerId",
        labelKey: "dealername",
        title: "Dealer-wise Summary",
      };
    if (uniq(rows.map((r) => String(r.salesPerson ?? ""))).size > 1)
      return {
        key: "salesPerson",
        labelKey: "spLabel",
        title: "Sales P-wise Summary",
      };
    if (uniq(rows.map((r) => String(r.salesPointId ?? ""))).size > 1)
      return {
        key: "salesPointId",
        labelKey: "salespointname",
        title: "Depot-wise Summary",
      };
    if (uniq(rows.map((r) => String(r.productId ?? ""))).size > 1)
      return {
        key: "productId",
        labelKey: "productname",
        title: "Product-wise Summary",
      };

    return null;
  }, [primaryGroup, forceNoGroup, rawForGrouping.rows]);

  const groupMode = forceNoGroup ? null : primaryGroup || inferredGroup;

  // returnsByGroupAndProduct (group chosen)
  useEffect(() => {
    const { rawReturns } = rawForGrouping;
    if (!groupMode || !rawReturns?.length) {
      setReturnsByGroupAndProduct({});
      return;
    }
    if (groupMode.key === "productId") {
      setReturnsByGroupAndProduct({});
      return;
    }
    const out = {};
    rawReturns.forEach((r) => {
      const g =
        groupMode.key === "salesPerson"
          ? String(r.salesPerson ?? r.sales_person ?? "")
          : groupMode.key === "dealerId"
            ? String(r.dealerId ?? r.dealer_id ?? "")
            : groupMode.key === "salesPointId"
              ? String(r.salesPointId ?? r.sales_point_id ?? "")
              : String(r[groupMode.key] ?? "");
      const pid = String(r.productId ?? r.product_id ?? "");
      if (!g || !pid) return;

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

      ((out[g] ??= {}), (out[g][pid] ??= { qty: 0, amount: 0 }));
      out[g][pid].qty += rbag;
      out[g][pid].amount += ramt;
    });
    setReturnsByGroupAndProduct(out);
  }, [groupMode, rawForGrouping]); // eslint-disable-line react-hooks/exhaustive-deps

  // -------- chips --------
  const chips = useMemo(() => {
    const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
    const out = [];

    if (filters.sectorId) {
      out.push({
        k: "Depot",
        v: uniq((detail || []).map((d) => d.salespointname)).join(", "),
      });
    } else if (groupMode?.key === "salesPointId")
      out.push({ k: "Depot", v: "All" });

    if (filters.productId) {
      out.push({
        k: "Product",
        v: uniq((detail || []).map((d) => d.productname)).join(", "),
      });
    } else if (groupMode?.key === "productId" && !forceNoGroup)
      out.push({ k: "Product", v: "All" });

    // ====== CHANGED: prefer exact name from employeeMap ======
    if (filters.salesPerson) {
      const exact = employeeMap[String(filters.salesPerson)] || "";
      const fromRows = uniq((detail || []).map((d) => d.spLabel)).join(", ");
      out.push({ k: "SalesPerson", v: exact || fromRows || "N/A" });
    } else if (groupMode?.key === "salesPerson") {
      out.push({ k: "SalesPerson", v: "All" });
    }

    if (filters.dealerId) {
      out.push({
        k: "Dealer",
        v: uniq((detail || []).map((d) => d.dealername)).join(", "),
      });
    } else if (groupMode?.key === "dealerId")
      out.push({ k: "Dealer", v: "All" });

    if (filters.startDate)
      out.push({ k: "From", v: dayjs(filters.startDate).format("DD/MM/YYYY") });
    if (filters.endDate)
      out.push({ k: "To", v: dayjs(filters.endDate).format("DD/MM/YYYY") });

    return out;
  }, [filters, detail, groupMode, employeeMap, forceNoGroup]);

  // -------- header totals --------
  const headerTotals = useMemo(() => {
    const acc = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
    };
    (summary || []).forEach((r) => {
      acc.qty += N(r.total_qty);
      acc.amount += N(r.total_amount);
      acc.rqty += N(r.return_qty);
      acc.ramount += N(r.return_amount);
      acc.net_qty += N(r.net_qty);
      acc.net_amount += N(r.net_amount);
    });
    const avg = acc.qty > 0 ? (acc.amount / acc.qty).toFixed(2) : "0.00";
    return { ...acc, avg_price: avg };
  }, [summary]);

  // -------- table totals --------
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
      t.qty += N(r.total_qty);
      t.amount += N(r.total_amount);
      t.rqty += N(r.return_qty);
      t.ramount += N(r.return_amount);
      t.net_qty += N(r.net_qty);
      t.net_amount += N(r.net_amount);
    });
    t.avg = t.qty > 0 ? t.amount / t.qty : 0;
    return t;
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
        <Link to="/lb-depot-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h3 className="mb-3 text-center text-lg font-bold">
        Total LiveBird Depot Report
      </h3>

      {/* chips */}
      {chips.length > 0 && (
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
      )}

      {/* header summary */}
      {summary.length > 0 && (
        <div className="mb-3 rounded border px-4 py-2 font-semibold">
          <span className="mr-3">
            {groupMode ? groupMode.title : "Summary-"}
          </span>
          <span className="mr-3">Qty (bag): {F2(headerTotals.qty)}</span>
          <span className="mr-3">Avg/bag: {headerTotals.avg_price}</span>
          <span className="mr-3">Amt: {F2(headerTotals.amount)}</span>
          <span className="mr-3">Ret (bag): {F2(headerTotals.rqty)}</span>
          <span className="mr-3">Ret Amt: {F2(headerTotals.ramount)}</span>
          <span className="mr-3">Net (bag): {F2(headerTotals.net_qty)}</span>
          <span className="mr-3">Net Amt: {F2(headerTotals.net_amount)}</span>
        </div>
      )}

      {/* grouped */}
      {groupMode && detail.length > 0 && (
        <GroupedDepotTable
          rows={detail}
          groupBy={{ key: groupMode.key, labelKey: groupMode.labelKey }}
          title={groupMode.title}
          returnsByProduct={returnsByProduct}
          returnsByGroupAndProduct={returnsByGroupAndProduct}
          showGrandTotal
        />
      )}

      {/* ungrouped product table */}
      {!groupMode && (
        <table className="w-full border-collapse border text-sm">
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
            {summary.map((r, i) => (
              <tr key={i} className="text-center">
                <td className="border p-2">{i + 1}</td>
                <td className="border p-2 text-left">{r.productname}</td>
                <td className="border p-2">{F2(r.total_qty)}</td>
                <td className="border p-2">{F2(r.avg_price)}</td>
                <td className="border p-2">{F2(r.total_amount)}</td>
                <td className="border p-2">{F2(r.return_qty)}</td>
                <td className="border p-2">{F2(r.return_amount)}</td>
                <td className="border p-2">{F2(r.net_qty)}</td>
                <td className="border p-2">{F2(r.net_amount)}</td>
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="border p-2 text-right" colSpan={2}>
                Total:
              </td>
              <td className="border p-2 text-center">{F2(tableTotals.qty)}</td>
              <td className="border p-2 text-center">{F2(tableTotals.avg)}</td>
              <td className="border p-2 text-center">
                {F2(tableTotals.amount)}
              </td>
              <td className="border p-2 text-center">{F2(tableTotals.rqty)}</td>
              <td className="border p-2 text-center">
                {F2(tableTotals.ramount)}
              </td>
              <td className="border p-2 text-center">
                {F2(tableTotals.net_qty)}
              </td>
              <td className="border p-2 text-center">
                {F2(tableTotals.net_amount)}
              </td>
            </tr>
          </tbody>
        </table>
      )}

      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
