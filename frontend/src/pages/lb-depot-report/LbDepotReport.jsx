import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import Select from "react-select";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";

import FeedDashboardService from "@/services/FeedDashboardService";
import SectorService from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";
import GroupedDepotTable from "./GroupedDepotTable";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { sectorLabel } from "@/services/SectorService";

const svc = new FeedDashboardService();
const ALL = "__ALL__";
const allOption = { label: "All", value: ALL };

export default function LbDepotReport() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // option lists
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);

  // filters
  const initialFilters = {
    sectorId: "",
    productId: "",
    salesPerson: "",
    dealerId: "",
    startDate: "",
    endDate: "",
  };
  const [filters, setFilters] = useState(initialFilters);

  // data + ui
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [grand, setGrand] = useState({ qty: 0, amount: 0 });
  const [loading, setLoading] = useState(false);
  const [openRows, setOpenRows] = useState({});
  const toggleRow = (productId) =>
    setOpenRows((p) => ({ ...p, [productId]: !p[productId] }));

  // returns maps
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});
  const [returnsByPBDS, setReturnsByPBDS] = useState({}); // product+dealer+sector+salesPerson+invoice_date

  // dropdown data
  useEffect(() => {
    (async () => {
      const sec = await new SectorService().getSectorFilterList();
      const emp = await new EmployeeService().getSalesEmpList();
      const dea = await new DealerService().getLiveBirdDealList();
      const pro = await new ProductService().getApprovedLbProducts();

      setSectors([
        allOption,
        ...sec.map((s) => ({
          // label: s.name,
          label: `${sectorLabel(s)} (${!!Number(s?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
          value: String(s.id),
        })),
      ]);

      const filteredEmp = emp.filter(
        (e) => e.departmentName === "Sales & Marketing",
      );

      setEmployees([
        allOption,
        ...filteredEmp.map((e) => ({
          label: e.employeeName,
          value: String(e.employeeId),
        })),
      ]);

      setDealers([
        allOption,
        ...dea.map((d) => ({
          label: `${d.tradeName} (${d.dealerCode})`,
          value: String(d.id),
        })),
      ]);
      setProducts([
        allOption,
        ...pro.map((p) => ({ label: p.productName, value: String(p.id) })),
      ]);
    })();
  }, []);

  const groupMode = useMemo(() => {
    if (filters.dealerId === ALL)
      return {
        key: "dealerId",
        labelKey: "dealername",
        title: "Dealer-wise Summary",
      };
    if (filters.salesPerson === ALL)
      return {
        key: "salesPerson",
        labelKey: "spLabel",
        title: "Sales P-wise Summary",
      };
    if (filters.sectorId === ALL)
      return {
        key: "salesPointId",
        labelKey: "salespointname",
        title: "Depot-wise Summary",
      };
    if (filters.productId === ALL)
      return {
        key: "productId",
        labelKey: "productname",
        title: "Product-wise Summary",
      };
    return null;
  }, [filters]);

  const printUrl = useMemo(() => {
    const qs = new URLSearchParams();
    const add = (k, v) => v && v !== ALL && qs.set(k, v);

    add("sectorId", filters.sectorId);
    add("productId", filters.productId);
    add("salesPerson", filters.salesPerson);
    add("dealerId", filters.dealerId);
    if (filters.startDate) qs.set("startDate", filters.startDate);
    if (filters.endDate) qs.set("endDate", filters.endDate);

    // ALL = no param, but send group hint if any ALL was chosen
    if (!qs.has("dealerId") && filters.dealerId === ALL)
      qs.set("group", "dealer");
    else if (!qs.has("salesPerson") && filters.salesPerson === ALL)
      qs.set("group", "sp");
    else if (!qs.has("sectorId") && filters.sectorId === ALL)
      qs.set("group", "sector");
    else if (!qs.has("productId") && filters.productId === ALL)
      qs.set("group", "product");

    const selected =
      (filters.sectorId && filters.sectorId !== ALL ? 1 : 0) +
      (filters.productId && filters.productId !== ALL ? 1 : 0) +
      (filters.salesPerson && filters.salesPerson !== ALL ? 1 : 0) +
      (filters.dealerId && filters.dealerId !== ALL ? 1 : 0);

    if (selected === 1) {
      qs.set("group", "product");
    }

    const q = qs.toString();
    return q
      ? `/_print/lb-depot-total-report-print?${q}`
      : "/_print/lb-depot-total-report-print";
  }, [filters]);

  // printSingleDetailUrl –
  const printSingleDetailUrl = useMemo(() => {
    if (
      [
        filters.sectorId,
        filters.productId,
        filters.salesPerson,
        filters.dealerId,
      ].includes(ALL)
    )
      return "";
    const qs = new URLSearchParams();
    const add = (k, v) => v && v !== ALL && qs.set(k, v);
    add("sectorId", filters.sectorId);
    add("productId", filters.productId);
    add("salesPerson", filters.salesPerson);
    add("dealerId", filters.dealerId);
    if (filters.startDate) qs.set("startDate", filters.startDate);
    if (filters.endDate) qs.set("endDate", filters.endDate);
    return `/_print/lb-depot-detail-report?${qs.toString()}`;
  }, [filters]);

  // ------- helpers for PBDS key (consistent both sides) -------
  const dayKey = (v) => (v ? dayjs(v).format("YYYY-MM-DD") : "");
  const pbdsKey = (obj) => {
    const productId = String(obj.productId ?? obj.product_id ?? "");
    const dealer = String(obj.dealerId ?? obj.dealer_id ?? "");
    const sp = String(obj.salesPerson ?? obj.sales_person ?? "");
    const sector = String(obj.salesPointId ?? obj.sales_point_id ?? "");
    const invDate = dayKey(obj.invoice_date ?? obj.invoiceDate);
    return `${productId}::${dealer}::${sector}::${sp}::${invDate}`;
  };

  // returns grouping helper
  const getReturnGroupVal = (r, key) => {
    switch (key) {
      case "salesPerson":
        return String(r.salesPerson ?? r.sales_person ?? "");
      case "dealerId":
        return String(r.dealerId ?? r.dealer_id ?? "");
      case "salesPointId":
        return String(r.salesPointId ?? r.sales_point_id ?? "");
      case "productId":
        return String(r.productId ?? r.product_id ?? "");
      default:
        return String(r[key] ?? "");
    }
  };

  // employeeId -> name map
  const employeeMap = useMemo(() => {
    const map = {};
    employees.forEach((emp) => {
      map[emp.value] = emp.label;
    });
    return map;
  }, [employees]);

  // fetch
  const submit = async () => {
    setLoading(true);
    try {
      setOpenRows({});
      // ALL
      const res = await svc.getLbDepotSummary({
        sectorId: filters.sectorId !== ALL ? filters.sectorId : "",
        productId: filters.productId !== ALL ? filters.productId : "",
        salesPerson: filters.salesPerson !== ALL ? filters.salesPerson : "",
        dealerId: filters.dealerId !== ALL ? filters.dealerId : "",
        startDate: filters.startDate,
        endDate: filters.endDate,
      });

      // ---- RETURNS (use rBagQty / rBagAmount) ----
      const returns = res?.returns || {};
      const flat = Object.values(returns).flat();
      const toNum = (v) => Number(v || 0);

      // A) product-wise
      const byProduct = {};
      flat.forEach((r) => {
        const pid = String(r.productId ?? r.product_id ?? "");
        const rq = toNum(r.rBagQty);
        const ramt = toNum(r.rBagAmount);
        byProduct[pid] ??= { qty: 0, amount: 0 };
        byProduct[pid].qty += rq;
        byProduct[pid].amount += ramt;
      });
      setReturnsByProduct(byProduct);

      // B) PBDS-wise
      const byPBDS = {};
      flat.forEach((r) => {
        const key = pbdsKey(r);
        const rq = toNum(r.rBagQty);
        const ramt = toNum(r.rBagAmount);
        byPBDS[key] ??= { qty: 0, amount: 0 };
        byPBDS[key].qty += rq;
        byPBDS[key].amount += ramt;
      });
      setReturnsByPBDS(byPBDS);

      // C) group + product-wise (ALL views except productId=ALL)
      const byGroupAndProduct = {};
      const gm = groupMode;
      if (gm && gm.key !== "productId") {
        flat.forEach((r) => {
          const g = getReturnGroupVal(r, gm.key);
          const pid = String(r.productId ?? r.product_id ?? "");
          const rq = toNum(r.rBagQty);
          const ramt = toNum(r.rBagAmount);
          if (!g) return;
          byGroupAndProduct[g] ??= {};
          byGroupAndProduct[g][pid] ??= { qty: 0, amount: 0 };
          byGroupAndProduct[g][pid].qty += rq;
          byGroupAndProduct[g][pid].amount += ramt;
        });
      }
      setReturnsByGroupAndProduct(byGroupAndProduct);

      // ---------- DETAIL + SP label ----------
      const rawDetail = Array.isArray(res?.detail) ? res.detail : [];
      const detailWithSp = rawDetail.map((d) => ({
        ...d,
        spLabel: employeeMap[String(d.salesPerson)] || "N/A",
      }));
      setDetail(detailWithSp);

      // ---------- SUMMARY ----------
      const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
      const merged = srcSummary.map((row) => {
        const pid = String(row.productId);
        const ret = byProduct[pid] || { qty: 0, amount: 0 };
        const tq = toNum(row.total_bag_qty);
        const ta = toNum(row.total_amount);
        const avg = toNum(row.avg_price);
        return {
          ...row,
          total_qty: tq,
          avg_price: avg,
          total_amount: ta,
          return_qty: ret.qty,
          return_amount: ret.amount,
          net_qty: tq - ret.qty,
          net_amount: ta - ret.amount,
        };
      });
      setSummary(merged);

      setGrand({
        qty: merged.reduce((s, r) => s + Number(r.total_qty || 0), 0),
        amount: merged.reduce((s, r) => s + Number(r.total_amount || 0), 0),
      });
    } finally {
      setLoading(false);
    }
  };

  // reset
  const handleReset = () => {
    setFilters(initialFilters);
    setOpenRows({});
    setGrand({ qty: 0, amount: 0 });
    setSummary([]);
    setDetail([]);
    setReturnsByProduct({});
    setReturnsByGroupAndProduct({});
    setReturnsByPBDS({});
  };

  // details grouping for inline expansion (by product)
  const detailsByProduct = useMemo(() => {
    const map = {};
    (detail || []).forEach((d) => {
      const key = String(d.productId ?? d.product_id ?? "");
      (map[key] ||= []).push(d);
    });
    return map;
  }, [detail]);

  // select helpers
  const bind = (key, options, placeholder) => ({
    options,
    value: options.find((o) => o.value === filters[key]) || null,
    onChange: (s) => setFilters((p) => ({ ...p, [key]: s?.value || "" })),
    isClearable: true,
    placeholder,
    className: "react-select",
    classNamePrefix: "select",
  });

  // chips
  const chips = useMemo(() => {
    const label = (opts, v) => opts.find((o) => o.value === filters[v])?.label;
    return [
      filters.sectorId && { k: "Depot", v: label(sectors, "sectorId") },
      filters.productId && { k: "Product", v: label(products, "productId") },
      filters.salesPerson && {
        k: "SalesPerson",
        v: label(employees, "salesPerson"),
      },
      filters.dealerId && { k: "Dealer", v: label(dealers, "dealerId") },
      filters.startDate && {
        k: "From",
        v: dayjs(filters.startDate).format("DD/MM/YYYY"),
      },
      filters.endDate && {
        k: "To",
        v: dayjs(filters.endDate).format("DD/MM/YYYY"),
      },
    ].filter(Boolean);
  }, [filters, sectors, products, employees, dealers]);

  // header totals (bags)
  const headerTotals = useMemo(() => {
    const acc = (summary || []).reduce(
      (s, r) => {
        s.qty += Number(r.total_qty || 0);
        s.amount += Number(r.total_amount || 0);
        s.rqty += Number(r.return_qty || 0);
        s.ramount += Number(r.return_amount || 0);
        s.net_qty += Number(r.net_qty || 0);
        s.net_amount += Number(r.net_amount || 0);
        return s;
      },
      { qty: 0, amount: 0, rqty: 0, ramount: 0, net_qty: 0, net_amount: 0 },
    );
    const avg =
      Number(acc.qty || 0) > 0
        ? (Number(acc.amount || 0) / Number(acc.qty || 0)).toFixed(2)
        : "0.00";
    const f2 = (v) => Number(v || 0).toFixed(2);
    return { ...acc, f: f2, avg_price: avg };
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
    }),
    [headerTotals],
  );

  const totals = useMemo(() => {
    const acc = (summary || []).reduce(
      (s, r) => {
        s.qty += Number(r.total_qty || 0);
        s.amount += Number(r.total_amount || 0);
        s.rqty += Number(r.return_qty || 0);
        s.ramount += Number(r.return_amount || 0);
        s.net_qty += Number(r.net_qty || 0);
        s.net_amount += Number(r.net_amount || 0);
        return s;
      },
      { qty: 0, amount: 0, rqty: 0, ramount: 0, net_qty: 0, net_amount: 0 },
    );
    acc.avg = acc.qty > 0 ? acc.amount / acc.qty : 0;
    return acc;
  }, [summary]);
  const f2 = (v) => Number(v || 0).toFixed(2);

  // auto collapse sidebar
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);

  return (
    <div className="p-4">
      <h3 className="mb-4 text-xl font-bold">Total LiveBird Depot Report</h3>

      {/* filters */}
      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border border-primary-500 p-4 md:grid-cols-6">
        <Select {...bind("sectorId", sectors, "Depot")} />
        <Select {...bind("productId", products, "Product")} />
        <Select {...bind("salesPerson", employees, "SalesPerson")} />
        <Select {...bind("dealerId", dealers, "Dealer")} />
        <input
          type="date"
          className="rounded border bg-transparent p-2"
          value={filters.startDate}
          onChange={(e) =>
            setFilters((p) => ({ ...p, startDate: e.target.value }))
          }
        />
        <input
          type="date"
          className="rounded border bg-transparent p-2"
          value={filters.endDate}
          onChange={(e) =>
            setFilters((p) => ({ ...p, endDate: e.target.value }))
          }
        />
        <div className="col-span-full flex space-x-2">
          <Button
            onClick={() => submit()}
            text="Search"
            className="btn-sm bg-blue-600 text-white"
            isLoading={loading}
            disabled={loading}
          />
          <Button
            onClick={handleReset}
            text="Reset"
            className="btn-sm border bg-purple-600 text-white"
            disabled={loading}
          />
        </div>
      </div>

      {/* print */}
      <div className="my-2 flex justify-end gap-2">
        <Link to={printUrl}>
          <Button
            text="Print Total Depot Report"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
        {printSingleDetailUrl && (
          <Link to={printSingleDetailUrl}>
            <Button
              text="Print Total Depot Details Report"
              icon="heroicons:printer"
              className="btn-sm bg-purple-600"
              textColor="text-white"
            />
          </Link>
        )}
      </div>

      {/* chips */}
      <div className="mb-2 flex flex-wrap gap-2">
        {(() => {
          const label = (opts, v) =>
            opts.find((o) => o.value === filters[v])?.label;
          const chips = [
            filters.sectorId && { k: "Depot", v: label(sectors, "sectorId") },
            filters.productId && {
              k: "Product",
              v: label(products, "productId"),
            },
            filters.salesPerson && {
              k: "SalesPerson",
              v: label(employees, "salesPerson"),
            },
            filters.dealerId && { k: "Dealer", v: label(dealers, "dealerId") },
            filters.startDate && {
              k: "From",
              v: dayjs(filters.startDate).format("DD/MM/YYYY"),
            },
            filters.endDate && {
              k: "To",
              v: dayjs(filters.endDate).format("DD/MM/YYYY"),
            },
          ].filter(Boolean);
          return chips.length ? (
            chips.map((c, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
              >
                <strong>{c.k}:</strong> {c.v}
              </span>
            ))
          ) : (
            <span className="text-xs opacity-70">
              Use the filters and press Search.
            </span>
          );
        })()}
      </div>

      {/* summary strip */}
      {summary.length > 0 && (
        <div className="mb-3 rounded border bg-emerald-50 px-4 py-3 text-base font-bold text-emerald-900 dark:bg-emerald-900/20 dark:text-emerald-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-2">
              {groupMode ? groupMode.title : "Summary-"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Qty (bags): {headerTotals.f(headerTotals.qty)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Avg Price: {headerTotals.avg_price}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Amt: {headerTotals.f(headerTotals.amount)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-400 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700">
              Ret (bags): {headerTotals.f(headerTotals.rqty)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-400 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700">
              Ret Amt: {headerTotals.f(headerTotals.ramount)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 ring-1 ring-sky-400 dark:bg-sky-900/30 dark:text-sky-200 dark:ring-sky-700">
              Net (bags): {headerTotals.f(headerTotals.net_qty)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 ring-1 ring-sky-400 dark:bg-sky-900/30 dark:text-sky-200 dark:ring-sky-700">
              Net Amt: {headerTotals.f(headerTotals.net_amount)}
            </span>
          </div>
        </div>
      )}

      {/* grouped: any ALL */}
      {groupMode && detail.length > 0 && (
        <GroupedDepotTable
          rows={detail}
          groupBy={{ key: groupMode.key, labelKey: groupMode.labelKey }}
          title={groupMode.title}
          returnsByProduct={returnsByProduct}
          returnsByGroupAndProduct={returnsByGroupAndProduct}
          showGrandTotal
          grandOverride={grandOverride}
        />
      )}

      {/* product-wise single table */}
      {!groupMode && (
        <div className="overflow-x-auto rounded border">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="w-10 border p-2"></th>
                <th className="w-12 border p-2">#</th>
                <th className="border p-2">Product</th>
                <th className="border p-2">Qty (bags)</th>
                <th className="border p-2">Avg Price</th>
                <th className="border p-2">Amount</th>
                <th className="border p-2">Return (bags)</th>
                <th className="border p-2">Return Amt</th>
                <th className="border p-2">Net (bags)</th>
                <th className="border p-2">Net Amount</th>
              </tr>
            </thead>
            <tbody>
              {summary.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-4 text-center">
                    No data. Use search.
                  </td>
                </tr>
              ) : (
                <>
                  {summary.map((r, i) => {
                    const productId = String(r.productId);
                    const rows = detailsByProduct[productId] || [];
                    const isOpen = !!openRows[productId];
                    const fmt = (v) => Number(v || 0).toFixed(2);
                    return (
                      <React.Fragment key={productId || i}>
                        <tr className="text-center">
                          <td className="border p-0">
                            <button
                              onClick={() => toggleRow(productId)}
                              className="mx-auto my-1 inline-flex h-7 w-7 items-center justify-center rounded border"
                              title={isOpen ? "Hide details" : "Show details"}
                            >
                              {isOpen ? "▾" : "▸"}
                            </button>
                          </td>
                          <td className="border p-2">{i + 1}</td>
                          <td className="border p-2 text-left">
                            {r.productname}
                          </td>
                          <td className="border p-2">{fmt(r.total_qty)}</td>
                          <td className="border p-2">{fmt(r.avg_price)}</td>
                          <td className="border p-2">{fmt(r.total_amount)}</td>
                          <td className="border p-2">{fmt(r.return_qty)}</td>
                          <td className="border p-2">{fmt(r.return_amount)}</td>
                          <td className="border p-2">{fmt(r.net_qty)}</td>
                          <td className="border p-2">{fmt(r.net_amount)}</td>
                        </tr>

                        {isOpen && (
                          <tr>
                            <td className="border p-0" colSpan={10}>
                              <div className="bg-neutral-50 p-2 dark:bg-neutral-900">
                                {rows.length === 0 ? (
                                  <div className="p-3 text-center text-xs opacity-70">
                                    No details for this product.
                                  </div>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-xs">
                                      <thead>
                                        <tr>
                                          <th className="border p-2">Depot</th>
                                          <th className="border p-2">Dealer</th>
                                          <th className="border p-2">
                                            Product
                                          </th>
                                          <th className="border p-2">
                                            Sale Date
                                          </th>
                                          <th className="border p-2">SP</th>
                                          <th className="border p-2">
                                            Qty (bags)
                                          </th>
                                          <th className="border p-2">Sale P</th>
                                          <th className="border p-2">Amt</th>
                                          <th className="border p-2">
                                            Return (bags)
                                          </th>
                                          <th className="border p-2">
                                            Return Amt
                                          </th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {rows.map((d, idx) => {
                                          const retB = returnsByPBDS[
                                            pbdsKey(d)
                                          ] || { qty: 0, amount: 0 };
                                          const fmt = (v) =>
                                            Number(v || 0).toFixed(2);
                                          return (
                                            <tr
                                              key={idx}
                                              className="text-center"
                                            >
                                              <td className="border p-2">
                                                {d.salespointname}
                                              </td>
                                              <td className="border p-2">
                                                {d.dealername}
                                              </td>
                                              <td className="border p-2">
                                                {d.productname}
                                              </td>
                                              <td className="border p-2">
                                                {dayjs(d.invoice_date).format(
                                                  "DD/MM/YYYY",
                                                )}
                                              </td>
                                              <td className="border p-2">
                                                {employeeMap[d.salesPerson] ||
                                                  "N/A"}
                                              </td>
                                              <td className="border p-2">
                                                {fmt(d.total_bag_qty)}
                                              </td>
                                              <td className="border p-2">
                                                {fmt(d.salePrice)}
                                              </td>
                                              <td className="border p-2">
                                                {fmt(d.total_amount)}
                                              </td>
                                              <td className="border p-2">
                                                {fmt(retB.qty)}
                                              </td>
                                              <td className="border p-2">
                                                {fmt(retB.amount)}
                                              </td>
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}

                  <tr className="bg-neutral-50 text-center font-semibold dark:bg-neutral-900">
                    <td className="border p-2" colSpan={3}>
                      <div className="text-right">Total:</div>
                    </td>
                    <td className="border p-2">{f2(totals.qty)}</td>
                    <td className="border p-2">{f2(totals.avg)}</td>
                    <td className="border p-2">{f2(totals.amount)}</td>
                    <td className="border p-2">{f2(totals.rqty)}</td>
                    <td className="border p-2">{f2(totals.ramount)}</td>
                    <td className="border p-2">{f2(totals.net_qty)}</td>
                    <td className="border p-2">{f2(totals.net_amount)}</td>
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
