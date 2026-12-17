import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";
import FeedDashboardService from "@/services/FeedDashboardService";
import { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import GroupedDepotTable from "./GroupedDepotTable";
import EmployeeService from "@/services/EmployeeService";
import LetterHead from "@/components/encaps/print/LetterHead";
import Button from "@/components/ui/Button";
const svc = new FeedDashboardService();
const N = (v) => Number(v || 0);
const F2 = (v) => N(v).toFixed(2);
const priceValue = (value) =>
  value === null ||
  value === undefined ||
  value === "" ||
  !Number.isFinite(Number(value))
    ? null
    : Number(value);
const priceText = (value) => (value == null ? "—" : F2(value));
const getPriceRange = (rows) => {
  const minPrices = rows
    .map((r) => priceValue(r.min_price))
    .filter((x) => x !== null);
  const maxPrices = rows
    .map((r) => priceValue(r.max_price))
    .filter((x) => x !== null);
  return {
    min_price: minPrices.length ? Math.min(...minPrices) : null,
    max_price: maxPrices.length ? Math.max(...maxPrices) : null,
  };
};
export default function PrintFeedDepotTotalReport() {
  const [searchParams] = useSearchParams();
  const pArr = searchParams.getAll("productId[]");
  const pCsv = searchParams.get("productId") || "";
  const productIds = pArr.length
    ? pArr
    : pCsv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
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
    productId: productIds,
    salesPerson: salesPersons,
    dealerId: searchParams.get("dealerId") || "",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
  };
  const groupHint = (searchParams.get("group") || "").toLowerCase();
  const groupProductFamily = searchParams.get("groupProductFamily") === "1";
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});
  const [employeeMap, setEmployeeMap] = useState({});
  const [loading, setLoading] = useState(false);
  // Depot rows only carry `salesPointId` + `salespointname`; the canonical
  // sector code is resolved from the sector master, never from the row id.
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  const groupMode = useMemo(() => {
    if (groupHint === "dealer")
      return {
        key: "dealerId",
        labelKey: "dealername",
        title: groupProductFamily
          ? "Dealer-wise Product Type Summary"
          : "Dealer-wise Summary",
      };
    if (groupHint === "sp")
      return {
        key: "salesPerson",
        labelKey: "spLabel",
        title: groupProductFamily
          ? "Sales P-wise Product Type Summary"
          : "Sales P-wise Summary",
      };
    if (groupHint === "sector")
      return {
        key: "salesPointId",
        labelKey: "salespointname",
        title: groupProductFamily
          ? "Depot-wise Product Type Summary"
          : "Depot-wise Summary",
      };
    if (groupHint === "product")
      return {
        key: "productId",
        labelKey: "productname",
        title: "Product-wise Summary",
      };
    if (groupHint === "all")
      return {
        key: "__all__",
        labelKey: "__allLabel",
        title: "Product Type-wise Summary",
      };
    return null;
  }, [groupHint, groupProductFamily]);
  useEffect(() => {
    (async () => {
      try {
        const emp = await new EmployeeService().getSalesEmpList();
        const map = {};
        (emp || []).forEach((e) => {
          map[String(e.employeeId)] = e.employeeName;
        });
        setEmployeeMap(map);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await svc.getFeedDepotSummary({
          sectorId: filters.sectorId,
          productId: filters.productId,
          salesPerson: filters.salesPerson,
          dealerId: filters.dealerId,
          startDate: filters.startDate,
          endDate: filters.endDate,
        });
        const rows = Array.isArray(res?.detail)
          ? res.detail
          : Array.isArray(res?.detail?.data)
            ? res.detail.data
            : [];
        const rowsWithLabel = rows.map((d) => ({
          ...d,
          spLabel:
            employeeMap[String(d.salesPerson ?? d.sales_person ?? "")] ||
            d.spLabel ||
            d.spname ||
            "N/A",
        }));
        setDetail(rowsWithLabel);
        const rawReturns =
          res?.returns && typeof res.returns === "object"
            ? Object.values(res.returns).flat()
            : Array.isArray(res?.returns)
              ? res.returns
              : [];
        const byProduct = {};
        rawReturns.forEach((r) => {
          const pid = String(r.productId ?? r.product_id ?? "");
          if (!pid) return;
          const rq = N(r.rBagQty);
          const ramt = N(r.rBagAmount);
          byProduct[pid] ??= { qty: 0, amount: 0 };
          byProduct[pid].qty += rq;
          byProduct[pid].amount += ramt;
        });
        setReturnsByProduct(byProduct);
        const byGroupAndProduct = {};
        if (groupMode && !["productId", "__all__"].includes(groupMode.key)) {
          rawReturns.forEach((r) => {
            let g = "";
            if (groupMode.key === "salesPerson") {
              g = String(r.salesPerson ?? r.sales_person ?? "");
            } else if (groupMode.key === "dealerId") {
              g = String(r.dealerId ?? r.dealer_id ?? "");
            } else if (groupMode.key === "salesPointId") {
              g = String(r.salesPointId ?? r.sales_point_id ?? "");
            }
            const pid = String(r.productId ?? r.product_id ?? "");
            if (!g || !pid) return;
            const rq = N(r.rBagQty);
            const ramt = N(r.rBagAmount);
            byGroupAndProduct[g] ??= {};
            byGroupAndProduct[g][pid] ??= { qty: 0, amount: 0 };
            byGroupAndProduct[g][pid].qty += rq;
            byGroupAndProduct[g][pid].amount += ramt;
          });
        }
        setReturnsByGroupAndProduct(byGroupAndProduct);
        const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
        const merged = srcSummary.map((row) => {
          const pid = String(row.productId);
          const ret = byProduct[pid] || { qty: 0, amount: 0 };
          const tq = N(row.total_bag_qty);
          const ta = N(row.total_amount);
          const avg = N(row.avg_price);
          return {
            ...row,
            total_qty: tq,
            avg_price: avg,
            min_price: priceValue(row.min_price),
            max_price: priceValue(row.max_price),
            total_amount: ta,
            return_qty: ret.qty,
            return_amount: ret.amount,
            net_qty: tq - ret.qty,
            net_amount: ta - ret.amount,
          };
        });
        setSummary(merged);
      } finally {
        setLoading(false);
      }
    })();
  }, [
    filters.sectorId,
    filters.productId.join(","),
    filters.salesPerson.join(","),
    filters.dealerId,
    filters.startDate,
    filters.endDate,
    employeeMap,
    groupMode,
  ]);
  const chips = useMemo(() => {
    const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));
    const out = [];
    if (filters.sectorId) {
      out.push({
        k: "Depot",
        v: uniq(detail.map((d) => sectorText(d, d.salespointname, ""))).join(
          ", ",
        ),
      });
    } else if (groupMode?.key === "salesPointId") {
      out.push({ k: "Depot", v: "All" });
    }
    if (filters.productId.length) {
      out.push({
        k: "Product",
        v: uniq(detail.map((d) => d.productname)).join(", "),
      });
    } else if (groupMode?.key === "productId") {
      out.push({ k: "Product", v: "All" });
    }
    if (filters.salesPerson.length) {
      const names = filters.salesPerson
        .map((id) => employeeMap[String(id)])
        .filter(Boolean);
      const fromRows = uniq(detail.map((d) => d.spLabel || d.spname));
      out.push({
        k: "SalesPerson",
        v: uniq([...names, ...fromRows]).join(", ") || "N/A",
      });
    } else if (groupMode?.key === "salesPerson") {
      out.push({ k: "SalesPerson", v: "All" });
    }
    if (filters.dealerId) {
      out.push({
        k: "Dealer",
        v: uniq(detail.map((d) => d.dealername)).join(", "),
      });
    } else if (groupMode?.key === "dealerId") {
      out.push({ k: "Dealer", v: "All" });
    }
    if (filters.startDate) {
      out.push({
        k: "From",
        v: dayjs(filters.startDate).format("DD/MM/YYYY"),
      });
    }
    if (filters.endDate) {
      out.push({
        k: "To",
        v: dayjs(filters.endDate).format("DD/MM/YYYY"),
      });
    }
    return out;
  }, [filters, detail, employeeMap, groupMode]);
  const headerTotals = useMemo(() => {
    const acc = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
    };
    summary.forEach((r) => {
      acc.qty += N(r.total_qty);
      acc.amount += N(r.total_amount);
      acc.rqty += N(r.return_qty);
      acc.ramount += N(r.return_amount);
      acc.net_qty += N(r.net_qty);
      acc.net_amount += N(r.net_amount);
    });
    acc.avg_price = acc.qty > 0 ? (acc.amount / acc.qty).toFixed(2) : "0.00";
    Object.assign(acc, getPriceRange(summary));
    return acc;
  }, [summary]);
  const tableTotals = useMemo(() => {
    const t = {
      qty: 0,
      amount: 0,
      rqty: 0,
      ramount: 0,
      net_qty: 0,
      net_amount: 0,
    };
    summary.forEach((r) => {
      t.qty += N(r.total_qty);
      t.amount += N(r.total_amount);
      t.rqty += N(r.return_qty);
      t.ramount += N(r.return_amount);
      t.net_qty += N(r.net_qty);
      t.net_amount += N(r.net_amount);
    });
    t.avg = t.qty > 0 ? t.amount / t.qty : 0;
    Object.assign(t, getPriceRange(summary));
    return t;
  }, [summary]);
  const grandOverride = useMemo(
    () => ({
      qty: headerTotals.qty,
      amount: headerTotals.amount,
      rqty: headerTotals.rqty,
      ramt: headerTotals.ramount,
      nqty: headerTotals.net_qty,
      namt: headerTotals.net_amount,
      avg: headerTotals.qty > 0 ? headerTotals.amount / headerTotals.qty : 0,
      minPrice: headerTotals.min_price,
      maxPrice: headerTotals.max_price,
    }),
    [headerTotals],
  );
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
        <Link to="/feed-depot-total-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-3 text-center text-lg font-bold">
        Total Feed Depot Report
      </h2>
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
      {summary.length > 0 && (
        <div className="mb-3 rounded border px-4 py-2 font-semibold">
          <span className="mr-3">
            {groupMode ? groupMode.title : "Summary-"}
          </span>
          <span className="mr-3">Qty (bag): {F2(headerTotals.qty)}</span>
          <span className="mr-3">
            Min/bag: {priceText(headerTotals.min_price)}
          </span>
          <span className="mr-3">Avg/bag: {headerTotals.avg_price}</span>
          <span className="mr-3">
            Max/bag: {priceText(headerTotals.max_price)}
          </span>
          <span className="mr-3">Amt: {F2(headerTotals.amount)}</span>
          <span className="mr-3">Ret (bag): {F2(headerTotals.rqty)}</span>
          <span className="mr-3">Ret Amt: {F2(headerTotals.ramount)}</span>
          <span className="mr-3">Net (bag): {F2(headerTotals.net_qty)}</span>
          <span className="mr-3">Net Amt: {F2(headerTotals.net_amount)}</span>
        </div>
      )}
      {groupMode && detail.length > 0 && (
        <GroupedDepotTable
          rows={detail}
          groupBy={{ key: groupMode.key, labelKey: groupMode.labelKey }}
          title={groupMode.title}
          returnsByProduct={returnsByProduct}
          returnsByGroupAndProduct={returnsByGroupAndProduct}
          groupProductFamily={groupProductFamily}
          showGrandTotal
          grandOverride={grandOverride}
        />
      )}
      {!groupMode && (
        <table className="w-full border-collapse border text-sm">
          <thead>
            <tr>
              <th className="border p-2">#</th>
              <th className="border p-2">Product</th>
              <th className="border p-2">Qty (bag)</th>
              <th className="border p-2">Min/bag</th>
              <th className="border p-2">Avg/bag</th>
              <th className="border p-2">Max/bag</th>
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
                <td className="border p-2">{priceText(r.min_price)}</td>
                <td className="border p-2">{F2(r.avg_price)}</td>
                <td className="border p-2">{priceText(r.max_price)}</td>
                <td className="border p-2">{F2(r.total_amount)}</td>
                <td className="border p-2">{F2(r.return_qty)}</td>
                <td className="border p-2">{F2(r.return_amount)}</td>
                <td className="border p-2">{F2(r.net_qty)}</td>
                <td className="border p-2">{F2(r.net_amount)}</td>
              </tr>
            ))}
            {summary.length > 0 && (
              <tr className="font-semibold">
                <td className="border p-2 text-right" colSpan={2}>
                  Total:
                </td>
                <td className="border p-2 text-center">
                  {F2(tableTotals.qty)}
                </td>
                <td className="border p-2 text-center">
                  {priceText(tableTotals.min_price)}
                </td>
                <td className="border p-2 text-center">
                  {F2(tableTotals.avg)}
                </td>
                <td className="border p-2 text-center">
                  {priceText(tableTotals.max_price)}
                </td>
                <td className="border p-2 text-center">
                  {F2(tableTotals.amount)}
                </td>
                <td className="border p-2 text-center">
                  {F2(tableTotals.rqty)}
                </td>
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
            )}
          </tbody>
        </table>
      )}
      {loading && <div className="mt-4 text-center">Loading...</div>}
    </div>
  );
}
