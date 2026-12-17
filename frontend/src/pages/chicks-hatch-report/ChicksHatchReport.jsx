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
import GroupedHatchTable from "./GroupedHatchTable";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const svc = new FeedDashboardService();
const ALL = "__ALL__";
const allOption = { label: "All", value: ALL };

// ---------- small helpers ----------
const snake = (s) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const pick = (obj, keys, def = undefined) => {
  for (const k of keys) {
    if (obj && obj[k] != null) return obj[k];
  }
  return def;
};

// Report grouping will be applied only after clicking Search.
const getGroupMode = (filterValues) => {
  const withProductType = Boolean(filterValues.groupProductFamily);

  // Keep the original primary grouping priority.
  if (filterValues.dealerId === ALL) {
    return {
      key: "dealerId",
      labelKey: "dealername",
      title: withProductType
        ? "Dealer-wise Product Category Summary"
        : "Dealer-wise Summary",
    };
  }

  // One, multiple or All sales persons => sales-person-wise grouping.
  if (
    Array.isArray(filterValues.salesPerson) &&
    filterValues.salesPerson.length > 0
  ) {
    return {
      key: "salesPerson",
      labelKey: "spname",
      title: withProductType
        ? "Sales P-wise Product Category Summary"
        : "Sales P-wise Summary",
    };
  }

  if (filterValues.sectorId === ALL) {
    return {
      key: "salesPointId",
      labelKey: "salespointname",
      title: withProductType
        ? "Hatchery-wise Product Category Summary"
        : "H-wise Summary",
    };
  }

  // When Product Type grouping is checked, preserve a specifically selected
  // Dealer or Hatchery name as the main Group and show Broiler/Layer/Color
  // in a separate Product Type column.
  if (withProductType && filterValues.dealerId) {
    return {
      key: "dealerId",
      labelKey: "dealername",
      title: "Dealer-wise Product Category Summary",
    };
  }

  if (withProductType && filterValues.sectorId) {
    return {
      key: "salesPointId",
      labelKey: "salespointname",
      title: "Hatchery-wise Product Category Summary",
    };
  }

  // No Dealer / Sales Person / Hatchery grouping is active. Keep all filtered
  // rows under one main group and split products by Product Type inside it.
  if (withProductType) {
    return {
      key: "__all__",
      labelKey: "__allLabel",
      title: "Product Category-wise Summary",
    };
  }

  if (Array.isArray(filterValues.pId) && filterValues.pId.includes(ALL)) {
    return {
      key: "pId",
      labelKey: "productname",
      title: "P-wise Summary",
    };
  }

  return null;
};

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

export default function ChicksHatchReport() {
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
    //pId: "",
    pId: [],
    salesPerson: [],
    dealerId: "",
    startDate: "",
    endDate: "",
    groupProductFamily: false,
  };
  const [filters, setFilters] = useState(initialFilters);

  // Keeps the last successfully searched filters so changing a dropdown does
  // not immediately change the current report/grouping before Search is clicked.
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  // data + ui
  const [summary, setSummary] = useState([]);
  const [detail, setDetail] = useState([]);
  const [grand, setGrand] = useState({ qty: 0, amount: 0 });
  const [loading, setLoading] = useState(false);
  const [openRows, setOpenRows] = useState({});
  const toggleRow = (pid) => setOpenRows((p) => ({ ...p, [pid]: !p[pid] }));

  // returns
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});
  const [returnsByPBDS, setReturnsByPBDS] = useState({}); // product+batch+dealer+salesPoint+salesPerson

  // dropdown data
  useEffect(() => {
    (async () => {
      const sec = await new SectorService().getSectorTypeFilterList();
      const emp = await new EmployeeService().withoutProductionFarm();
      const dea = await new DealerService().getFeedDealList();
      const pro = await new ProductService().getApproveChicksProducts();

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
          value: String(e.id),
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

  // Grouping is based on the last successful Search, not live dropdown changes.
  const groupMode = useMemo(
    () => getGroupMode(appliedFilters),
    [appliedFilters],
  );

  // PRINT URL (tell print page which ALL is active)
  //
  const printUrl = useMemo(() => {
    const qs = new URLSearchParams();
    const add = (k, v) => v && v !== ALL && qs.set(k, v);

    add("sectorId", filters.sectorId);

    // send multi pId as pId[]=1&pId[]=2
    if (Array.isArray(filters.pId) && filters.pId.length) {
      if (!filters.pId.includes(ALL)) {
        filters.pId.forEach((id) => qs.append("pId[]", id));
      }
    }
    // salesPerson multi
    if (Array.isArray(filters.salesPerson) && filters.salesPerson.length) {
      if (!filters.salesPerson.includes(ALL)) {
        filters.salesPerson.forEach((id) => qs.append("salesPerson[]", id));
      }
    } else {
      add("salesPerson", filters.salesPerson);
    }

    add("dealerId", filters.dealerId);
    if (filters.startDate) qs.set("startDate", filters.startDate);
    if (filters.endDate) qs.set("endDate", filters.endDate);
    if (filters.groupProductFamily) qs.set("groupProductFamily", "1");

    const printGroupMode = getGroupMode(filters);
    if (printGroupMode?.key) {
      qs.set(
        "group",
        printGroupMode.key === "__all__" ? "all" : printGroupMode.key,
      );
    }

    return `/_print/chicks-hatch-total-report-print?${qs.toString()}`;
  }, [filters]);

  const printSingleDetailUrl = useMemo(() => {
    // hide when any ALL (including Product=All)
    if (
      filters.sectorId === ALL ||
      filters.salesPerson?.includes?.(ALL) ||
      filters.dealerId === ALL ||
      filters.pId?.includes?.(ALL)
    )
      return "";

    const qs = new URLSearchParams();
    const add = (k, v) => v && v !== ALL && qs.set(k, v);

    add("sectorId", filters.sectorId);

    //  multi pId on details print too
    if (Array.isArray(filters.pId) && filters.pId.length) {
      filters.pId.forEach((id) => qs.append("pId[]", id));
    } else if (filters.pId) {
      qs.set("pId", filters.pId);
    }
    //  multi sp on details print too
    if (Array.isArray(filters.salesPerson) && filters.salesPerson.length) {
      filters.salesPerson.forEach((id) => qs.append("salesPerson[]", id));
    } else if (filters.salesPerson) {
      qs.set("salesPerson", filters.salesPerson);
    }

    add("dealerId", filters.dealerId);
    if (filters.startDate) qs.set("startDate", filters.startDate);
    if (filters.endDate) qs.set("endDate", filters.endDate);

    return `/_print/chicks-hatch-detail-report?${qs.toString()}`;
  }, [filters]);

  // ------- helpers for PBDS key -------
  const pbdsKey = (obj) => {
    const pid = String(
      pick(obj, ["productId", "pId", "pid", "product_id"], ""),
    );
    const batch = String(pick(obj, ["batchNo", "batch_no"], ""));
    const dealer = String(pick(obj, ["dealerId", "dealer_id"], ""));
    const sp = String(pick(obj, ["salesPerson", "sales_person"], ""));
    const sector = String(pick(obj, ["salesPointId", "sales_point_id"], ""));
    return `${pid}::${batch}::${dealer}::${sector}::${sp}`;
  };

  // fetch
  const submit = async () => {
    setLoading(true);
    try {
      setOpenRows({});

      // Take a snapshot of the filters used for this Search.
      const submittedFilters = {
        ...filters,
        pId: Array.isArray(filters.pId) ? [...filters.pId] : [],
        salesPerson: Array.isArray(filters.salesPerson)
          ? [...filters.salesPerson]
          : [],
      };

      const submitGroupMode = getGroupMode(submittedFilters);

      // Keep the existing request behaviour unchanged:
      // only Hatchery=All or Dealer=All makes it a full "All" search.
      // Product/SalesPerson All is already handled by the service method.
      const isAllSearch =
        submittedFilters.sectorId === ALL || submittedFilters.dealerId === ALL;

      const payload = {
        startDate: submittedFilters.startDate,
        endDate: submittedFilters.endDate,
      };

      if (!isAllSearch) {
        if (submittedFilters.sectorId) {
          payload.sectorId = submittedFilters.sectorId;
        }

        if (submittedFilters.pId.length) {
          payload.pId = submittedFilters.pId;
        }

        if (submittedFilters.salesPerson.length) {
          payload.salesPerson = submittedFilters.salesPerson;
        }

        if (submittedFilters.dealerId) {
          payload.dealerId = submittedFilters.dealerId;
        }
      }

      const res = await svc.getChicksHatchSummary(payload);

      // detail: array or paginator { data: [...] }
      const detailRows = Array.isArray(res?.detail)
        ? res.detail
        : Array.isArray(res?.detail?.data)
          ? res.detail.data
          : [];
      setDetail(detailRows);
      setGrand(res?.grand || { qty: 0, amount: 0 });

      // ---------------- RETURNS: normalize + aggregate ----------------
      const rawReturns =
        Array.isArray(res?.returns) && res.returns.length
          ? res.returns
          : Object.values(res?.returns || {}).flat();

      // product-wise totals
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

      // PBDS exact map (for inline detail row)
      const byPBDS = {};
      for (const r of rawReturns) {
        const key = pbdsKey(r);
        const rq =
          Number(pick(r, ["rQty", "rqty", "returnQty", "qty"], 0)) || 0;
        const price =
          Number(pick(r, ["salePrice", "price", "unit_price"], 0)) || 0;
        if (!byPBDS[key]) byPBDS[key] = { qty: 0, amount: 0 };
        byPBDS[key].qty += rq;
        byPBDS[key].amount += rq * price;
      }
      setReturnsByPBDS(byPBDS);

      // group + product map (Dealer / SP / Hatchery)
      const byGroupAndProduct = {};
      if (
        submitGroupMode &&
        !["pId", "__all__"].includes(submitGroupMode.key)
      ) {
        const gKey = submitGroupMode.key; // e.g., "dealerId" or "salesPerson"
        const altGKey = snake(gKey); // e.g., "dealer_id" or "sales_person"

        for (const r of rawReturns) {
          const g = String(pick(r, [gKey, altGKey], ""));
          const pid = String(
            pick(r, ["productId", "pId", "pid", "product_id"], ""),
          );
          const rq =
            Number(pick(r, ["rQty", "rqty", "returnQty", "qty"], 0)) || 0;
          const price =
            Number(pick(r, ["salePrice", "price", "unit_price"], 0)) || 0;

          if (!byGroupAndProduct[g]) byGroupAndProduct[g] = {};
          if (!byGroupAndProduct[g][pid]) {
            byGroupAndProduct[g][pid] = { qty: 0, amount: 0 };
          }

          byGroupAndProduct[g][pid].qty += rq;
          byGroupAndProduct[g][pid].amount += rq * price;
        }
      }
      setReturnsByGroupAndProduct(byGroupAndProduct);

      // merge returns into product summary rows
      const srcSummary = Array.isArray(res?.summary) ? res.summary : [];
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

      setSummary(merged);

      // Apply the selected grouping/chips only after Search succeeds.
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

  // details grouping for inline expansion
  const detailsByProduct = useMemo(() => {
    const map = {};
    (detail || []).forEach((d) => {
      const key = String(d.pId ?? d.pid ?? d.productId ?? d.product_id ?? "");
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

  // chips: show the filters used by the last successful Search.
  const chips = useMemo(() => {
    const singleLabel = (options, value) =>
      options.find((option) => option.value === value)?.label || "";

    return [
      appliedFilters.sectorId && {
        k: "Hatchery",
        v: singleLabel(sectors, appliedFilters.sectorId),
      },
      appliedFilters.pId?.length > 0 && {
        k: "Product",
        v: getSelectedLabels(products, appliedFilters.pId),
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

  // header totals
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
      Number(grand.qty || 0) > 0
        ? (Number(grand.amount || 0) / Number(grand.qty || 0)).toFixed(2)
        : "0.00";
    const f2 = (v) => Number(v || 0).toFixed(2);
    return { ...acc, f: f2, avg_price: avg };
  }, [summary, grand]);

  // totals row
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
      <h2 className="mb-4 text-xl font-bold">Total Chicks Hatch Report</h2>

      {/* filters */}
      <div className="my-4 grid grid-cols-1 items-start gap-2 rounded-xl border border-primary-500 p-4 md:grid-cols-6">
        <Select {...bind("sectorId", sectors, "Hatchery")} />
        <Select
          isMulti
          options={products}
          value={products.filter((o) => filters.pId.includes(o.value))}
          onChange={(selected) => {
            const vals = (selected || []).map((s) => s.value);
            // NEW: handle ALL
            const next = vals.includes(ALL)
              ? [ALL]
              : vals.filter((v) => v !== ALL);
            setFilters((p) => ({
              ...p,
              pId: next,
            }));
          }}
          placeholder="Product"
          className="react-select"
          classNamePrefix="select"
        />
        {/* <Select {...bind("salesPerson", employees, "SalesPerson")} /> */}
        <Select
          isMulti
          options={employees}
          value={employees.filter((o) => filters.salesPerson.includes(o.value))}
          onChange={(selected) => {
            const vals = (selected || []).map((s) => s.value);
            const next = vals.includes(ALL)
              ? [ALL]
              : vals.filter((v) => v !== ALL);
            setFilters((p) => ({ ...p, salesPerson: next }));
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
            title="Group the filtered result as Broiler, Layer, Color, Cock and other product families"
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
            text="Print Total Hatch Report"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
        {printSingleDetailUrl && (
          <Link to={printSingleDetailUrl}>
            <Button
              text="Print Total Hatch Details Report"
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
              Qty: {headerTotals.f(headerTotals.qty)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Avg Price: {headerTotals.avg_price}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-xs font-bold ring-1 ring-emerald-400 dark:bg-emerald-900/40 dark:ring-emerald-700">
              Amt: {headerTotals.f(headerTotals.amount)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-400 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700">
              Ret pcs: {headerTotals.f(headerTotals.rqty)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-400 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700">
              Ret Amt: {headerTotals.f(headerTotals.ramount)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 ring-1 ring-sky-400 dark:bg-sky-900/30 dark:text-sky-200 dark:ring-sky-700">
              Net Qty: {headerTotals.f(headerTotals.net_qty)}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800 ring-1 ring-sky-400 dark:bg-sky-900/30 dark:text-sky-200 dark:ring-sky-700">
              Net Amt: {headerTotals.f(headerTotals.net_amount)}
            </span>
          </div>
        </div>
      )}

      {/* grouped: any ALL */}
      {groupMode && detail.length > 0 && (
        <GroupedHatchTable
          rows={detail}
          groupBy={{ key: groupMode.key, labelKey: groupMode.labelKey }}
          title={groupMode.title}
          returnsByProduct={returnsByProduct}
          returnsByGroupAndProduct={returnsByGroupAndProduct}
          returnsByPBDS={returnsByPBDS}
          groupProductFamily={Boolean(appliedFilters.groupProductFamily)}
          showGrandTotal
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
                <th className="border p-2">Qty (pcs)</th>
                <th className="border p-2">Avg Price</th>
                <th className="border p-2">Amount</th>
                <th className="border p-2">Return (pcs)</th>
                <th className="border p-2">Return Amt</th>
                <th className="border p-2">Net Qty</th>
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
                    const pid = String(r.pId);
                    const rows = detailsByProduct[pid] || [];
                    const isOpen = !!openRows[pid];
                    return (
                      <React.Fragment key={pid || i}>
                        <tr className="text-center">
                          <td className="border p-0">
                            <button
                              onClick={() => toggleRow(pid)}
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
                                          <th className="border p-2">
                                            Hatchery
                                          </th>
                                          <th className="border p-2">Dealer</th>
                                          <th className="border p-2">
                                            Product
                                          </th>
                                          <th className="border p-2">
                                            Batch No
                                          </th>
                                          <th className="border p-2">
                                            Hatch Date
                                          </th>
                                          <th className="border p-2">SP</th>
                                          <th className="border p-2">
                                            Qty (pcs)
                                          </th>
                                          <th className="border p-2">Sale P</th>
                                          <th className="border p-2">Amt</th>
                                          <th className="border p-2">
                                            Return (pcs)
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
                                                {d.batchNo || "—"}
                                              </td>
                                              <td className="border p-2">
                                                {dayjs(d.invoice_date).format(
                                                  "DD/MM/YYYY",
                                                )}
                                              </td>
                                              <td className="border p-2">
                                                {d.spname || "N/A"}
                                              </td>
                                              <td className="border p-2">
                                                {Number(
                                                  d.total_qty || 0,
                                                ).toFixed(2)}
                                              </td>
                                              <td className="border p-2">
                                                {Number(
                                                  d.salePrice || 0,
                                                ).toFixed(2)}
                                              </td>
                                              <td className="border p-2">
                                                {Number(
                                                  d.total_amount || 0,
                                                ).toFixed(2)}
                                              </td>
                                              <td className="border p-2">
                                                {Number(retB.qty).toFixed(2)}
                                              </td>
                                              <td className="border p-2">
                                                {Number(retB.amount).toFixed(2)}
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
