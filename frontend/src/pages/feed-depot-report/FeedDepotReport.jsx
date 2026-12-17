import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import Select from "react-select";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";

import FeedDashboardService from "@/services/FeedDashboardService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import EmployeeService from "@/services/EmployeeService";
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";
import GroupedDepotTable from "./GroupedDepotTable";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const svc = new FeedDashboardService();
const ALL = "__ALL__";
const allOption = { label: "All", value: ALL };

const getSelectedLabels = (options, selectedValues) => {
  const values = Array.isArray(selectedValues)
    ? selectedValues
    : selectedValues
      ? [selectedValues]
      : [];

  return values
    .map((value) => options.find((option) => option.value === value)?.label)
    .filter(Boolean)
    .join(", ");
};

const getGroupMode = (filterValues) => {
  const withProductType = Boolean(filterValues.groupProductFamily);

  // Keep existing ALL priority first.
  if (filterValues.dealerId === ALL) {
    return {
      key: "dealerId",
      labelKey: "dealername",
      title: withProductType
        ? "Dealer-wise Product Type Summary"
        : "Dealer-wise Summary",
    };
  }

  // One, multiple or ALL sales persons => Sales Person-wise grouping.
  if (
    Array.isArray(filterValues.salesPerson) &&
    filterValues.salesPerson.length > 0
  ) {
    return {
      key: "salesPerson",
      labelKey: "spLabel",
      title: withProductType
        ? "Sales P-wise Product Type Summary"
        : "Sales P-wise Summary",
    };
  }

  if (filterValues.sectorId === ALL) {
    return {
      key: "salesPointId",
      labelKey: "salespointname",
      title: withProductType
        ? "Depot-wise Product Type Summary"
        : "Depot-wise Summary",
    };
  }

  // When Product Type is checked, keep a specifically selected Dealer/Depot
  // as the primary group and show Product Type inside that group.
  if (withProductType && filterValues.dealerId) {
    return {
      key: "dealerId",
      labelKey: "dealername",
      title: "Dealer-wise Product Type Summary",
    };
  }

  if (withProductType && filterValues.sectorId) {
    return {
      key: "salesPointId",
      labelKey: "salespointname",
      title: "Depot-wise Product Type Summary",
    };
  }

  // No primary Dealer/SP/Depot grouping: put filtered rows in one parent group,
  // then split them by Product Type in GroupedDepotTable.
  if (withProductType) {
    return {
      key: "__all__",
      labelKey: "__allLabel",
      title: "Product Type-wise Summary",
    };
  }

  if (
    Array.isArray(filterValues.productId) &&
    filterValues.productId.includes(ALL)
  ) {
    return {
      key: "productId",
      labelKey: "productname",
      title: "Product-wise Summary",
    };
  }

  return null;
};

export default function FeedDepotReport() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // Report rows only carry `salesPointId` + `salespointname`, so the canonical
  // sector code is resolved from the sector master (never from the row id).
  const { codeFor } = useSectorCodeMap();

  const sectorText = (row, name, fallback = "N/A") =>
    sectorLabel({ name, sectorCode: codeFor(row) }, fallback);

  // option lists
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);

  // filters
  const initialFilters = {
    sectorId: "",
    productId: [],
    salesPerson: [],
    dealerId: "",
    startDate: "",
    endDate: "",
    groupProductFamily: false,
  };
  const [filters, setFilters] = useState(initialFilters);

  // Report grouping/chips change only after Search succeeds.
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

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
      const sec = await new SectorService().getSalesPointFilterList();
      const emp = await new EmployeeService().getSalesEmpList();
      const dea = await new DealerService().getFeedDealList();
      const pro = await new ProductService().getApprovedFeedProducts();

      setSectors([
        allOption,
        // `Name (code)` — the canonical cross-project sector code stays visible
        // in the dropdown and in the applied-filter chips.
        ...sec.map((s) => ({ label: sectorLabel(s), value: String(s.id) })),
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

  const groupMode = useMemo(
    () => getGroupMode(appliedFilters),
    [appliedFilters],
  );

  const printUrl = useMemo(() => {
    const qs = new URLSearchParams();
    const f = appliedFilters;
    const add = (k, v) => v && v !== ALL && qs.set(k, v);

    add("sectorId", f.sectorId);

    if (Array.isArray(f.productId) && f.productId.length) {
      if (!f.productId.includes(ALL)) {
        f.productId.forEach((id) => qs.append("productId[]", id));
      }
    }

    if (Array.isArray(f.salesPerson) && f.salesPerson.length) {
      if (!f.salesPerson.includes(ALL)) {
        f.salesPerson.forEach((id) => qs.append("salesPerson[]", id));
      }
    }

    add("dealerId", f.dealerId);

    if (f.startDate) qs.set("startDate", f.startDate);
    if (f.endDate) qs.set("endDate", f.endDate);
    if (f.groupProductFamily) qs.set("groupProductFamily", "1");

    const printGroupMode = getGroupMode(f);
    if (printGroupMode?.key === "dealerId") qs.set("group", "dealer");
    else if (printGroupMode?.key === "salesPerson") qs.set("group", "sp");
    else if (printGroupMode?.key === "salesPointId") qs.set("group", "sector");
    else if (printGroupMode?.key === "productId") qs.set("group", "product");
    else if (printGroupMode?.key === "__all__") qs.set("group", "all");

    const q = qs.toString();
    return q
      ? `/_print/feed-depot-total-report-print?${q}`
      : "/_print/feed-depot-total-report-print";
  }, [appliedFilters]);

  // printSingleDetailUrl – specific filters only; multi-specific values are allowed.
  const printSingleDetailUrl = useMemo(() => {
    const f = appliedFilters;

    if (
      f.sectorId === ALL ||
      f.dealerId === ALL ||
      f.productId?.includes?.(ALL) ||
      f.salesPerson?.includes?.(ALL)
    ) {
      return "";
    }

    const qs = new URLSearchParams();
    const add = (k, v) => v && v !== ALL && qs.set(k, v);

    add("sectorId", f.sectorId);

    if (Array.isArray(f.productId)) {
      f.productId.forEach((id) => id && qs.append("productId[]", id));
    }

    if (Array.isArray(f.salesPerson)) {
      f.salesPerson.forEach((id) => id && qs.append("salesPerson[]", id));
    }

    add("dealerId", f.dealerId);

    if (f.startDate) qs.set("startDate", f.startDate);
    if (f.endDate) qs.set("endDate", f.endDate);

    return `/_print/feed-depot-detail-report?${qs.toString()}`;
  }, [appliedFilters]);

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

      const submittedFilters = {
        ...filters,
        productId: Array.isArray(filters.productId)
          ? [...filters.productId]
          : [],
        salesPerson: Array.isArray(filters.salesPerson)
          ? [...filters.salesPerson]
          : [],
      };

      const submitGroupMode = getGroupMode(submittedFilters);

      // Send all selected filters together. Service/API treats __ALL__ as no restriction.
      const res = await svc.getFeedDepotSummary({
        sectorId: submittedFilters.sectorId,
        productId: submittedFilters.productId,
        salesPerson: submittedFilters.salesPerson,
        dealerId: submittedFilters.dealerId,
        startDate: submittedFilters.startDate,
        endDate: submittedFilters.endDate,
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
      const gm = submitGroupMode;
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
        spLabel:
          employeeMap[String(d.salesPerson ?? d.sales_person ?? "")] ||
          d.spLabel ||
          d.spname ||
          "N/A",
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
          min_price:
            row.min_price == null || row.min_price === ""
              ? null
              : Number.isFinite(Number(row.min_price))
                ? Number(row.min_price)
                : null,
          max_price:
            row.max_price == null || row.max_price === ""
              ? null
              : Number.isFinite(Number(row.max_price))
                ? Number(row.max_price)
                : null,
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

      // Apply grouping/chips only after the search has completed successfully.
      setAppliedFilters(submittedFilters);
    } finally {
      setLoading(false);
    }
  };

  // reset
  const handleReset = () => {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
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

  // chips: show only the filters used in the last successful Search.
  const chips = useMemo(() => {
    const singleLabel = (options, value) =>
      options.find((option) => option.value === value)?.label || "";

    return [
      appliedFilters.sectorId && {
        k: "Depot",
        v: singleLabel(sectors, appliedFilters.sectorId),
      },

      appliedFilters.productId?.length > 0 && {
        k: "Product",
        v: getSelectedLabels(products, appliedFilters.productId),
      },

      appliedFilters.salesPerson?.length > 0 && {
        k: "SalesPerson",
        v: getSelectedLabels(employees, appliedFilters.salesPerson),
      },

      appliedFilters.dealerId && {
        k: "Dealer",
        v: singleLabel(dealers, appliedFilters.dealerId),
      },

      appliedFilters.startDate && {
        k: "From",
        v: dayjs(appliedFilters.startDate).format("DD/MM/YYYY"),
      },

      appliedFilters.endDate && {
        k: "To",
        v: dayjs(appliedFilters.endDate).format("DD/MM/YYYY"),
      },
    ].filter(Boolean);
  }, [appliedFilters, sectors, products, employees, dealers]);

  // Extrema are taken from actual product sale prices; never average min/max.
  const getPriceRange = (rows) => {
    const minValues = (rows || [])
      .map((row) => row.min_price)
      .filter((value) => value !== null && value !== undefined && value !== "")
      .map(Number)
      .filter(Number.isFinite);
    const maxValues = (rows || [])
      .map((row) => row.max_price)
      .filter((value) => value !== null && value !== undefined && value !== "")
      .map(Number)
      .filter(Number.isFinite);

    return {
      min_price: minValues.length ? Math.min(...minValues) : null,
      max_price: maxValues.length ? Math.max(...maxValues) : null,
    };
  };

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
    return { ...acc, f: f2, avg_price: avg, ...getPriceRange(summary) };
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

    return { ...acc, ...getPriceRange(summary) };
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
      <h2 className="mb-4 text-xl font-bold">Total Feed Depot Report</h2>

      {/* filters */}
      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border border-primary-500 p-4 md:grid-cols-6">
        <Select {...bind("sectorId", sectors, "Depot")} />

        <Select
          isMulti
          options={products}
          value={products.filter((option) =>
            filters.productId.includes(option.value),
          )}
          onChange={(selected) => {
            const values = (selected || []).map((option) => option.value);
            const next = values.includes(ALL)
              ? [ALL]
              : values.filter((value) => value !== ALL);

            setFilters((previous) => ({
              ...previous,
              productId: next,
            }));
          }}
          placeholder="Product"
          className="react-select"
          classNamePrefix="select"
        />

        <Select
          isMulti
          options={employees}
          value={employees.filter((option) =>
            filters.salesPerson.includes(option.value),
          )}
          onChange={(selected) => {
            const values = (selected || []).map((option) => option.value);
            const next = values.includes(ALL)
              ? [ALL]
              : values.filter((value) => value !== ALL);

            setFilters((previous) => ({
              ...previous,
              salesPerson: next,
            }));
          }}
          placeholder="SalesPerson"
          className="react-select"
          classNamePrefix="select"
        />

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

          <label
            className={`inline-flex items-center gap-2 rounded border px-3 py-2 text-sm ${
              loading ? "cursor-not-allowed opacity-50" : "cursor-pointer"
            }`}
            title="Group filtered products by Feed Product Type"
          >
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={filters.groupProductFamily}
              disabled={loading}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  groupProductFamily: e.target.checked,
                }))
              }
            />
            <span>Group Product Type</span>
          </label>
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
        {chips.length ? (
          chips.map((chip, index) => (
            <span
              key={index}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs"
            >
              <strong>{chip.k}:</strong> {chip.v}
            </span>
          ))
        ) : (
          <span className="text-xs opacity-70">
            Use the filters and press Search.
          </span>
        )}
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
              Min Price:{" "}
              {headerTotals.min_price == null
                ? "—"
                : headerTotals.f(headerTotals.min_price)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Avg Price: {headerTotals.avg_price}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Max Price:{" "}
              {headerTotals.max_price == null
                ? "—"
                : headerTotals.f(headerTotals.max_price)}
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
          returnsByPBDS={returnsByPBDS}
          groupProductFamily={appliedFilters.groupProductFamily}
          showDetails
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
                <th className="border p-2">Min Price</th>
                <th className="border p-2">Avg Price</th>
                <th className="border p-2">Max Price</th>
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
                  <td colSpan={12} className="p-4 text-center">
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
                          <td className="border p-2">
                            {r.min_price == null ? "—" : fmt(r.min_price)}
                          </td>
                          <td className="border p-2">{fmt(r.avg_price)}</td>
                          <td className="border p-2">
                            {r.max_price == null ? "—" : fmt(r.max_price)}
                          </td>
                          <td className="border p-2">{fmt(r.total_amount)}</td>
                          <td className="border p-2">{fmt(r.return_qty)}</td>
                          <td className="border p-2">{fmt(r.return_amount)}</td>
                          <td className="border p-2">{fmt(r.net_qty)}</td>
                          <td className="border p-2">{fmt(r.net_amount)}</td>
                        </tr>

                        {isOpen && (
                          <tr>
                            <td className="border p-0" colSpan={12}>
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
                                                {sectorText(
                                                  d,
                                                  d.salespointname,
                                                  "",
                                                )}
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
                    <td className="border p-2">
                      {totals.min_price == null ? "—" : f2(totals.min_price)}
                    </td>
                    <td className="border p-2">{f2(totals.avg)}</td>
                    <td className="border p-2">
                      {totals.max_price == null ? "—" : f2(totals.max_price)}
                    </td>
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
