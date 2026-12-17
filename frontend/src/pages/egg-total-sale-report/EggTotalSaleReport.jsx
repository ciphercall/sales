import { toast } from "react-toastify";
import { TableCard } from "@/components/table";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import WaveLoader from "@/components/ui/WaveLoader";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { buildEggGroups } from "./eggGroups";
import { periodColumns, periodExport, detailColumns } from "./periodColumns";
import TotalSalesTable from "./TotalSalesTable";
import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  lazy,
  Suspense,
} from "react";
import dayjs from "dayjs";
import Select from "@/components/ui/LayeredSelect";

import Button from "@/components/ui/Button";

import FeedDashboardService from "@/services/FeedDashboardService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import useSectorCodeMap from "@/hooks/useSectorCodeMap";
import EmployeeService from "@/services/EmployeeService";
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";
import GroupedEggTable from "./GroupedEggTable";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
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
        ? "Dealer-wise Product Type Summary"
        : "Dealer-wise Summary",
    };
  }

  // One, multiple or All employees => employee-wise grouping.
  if (
    Array.isArray(filterValues.employeeId) &&
    filterValues.employeeId.length > 0
  ) {
    return {
      key: "employeeId",
      labelKey: "spname",
      title: withProductType
        ? "Sales Person-wise Product Type Summary"
        : "Sales Person-wise Summary",
    };
  }

  if (filterValues.sectorId === ALL) {
    return {
      key: "salesPointId",
      labelKey: "salespointname",
      title: withProductType
        ? "Sales Point-wise Product Type Summary"
        : "Sales Point-wise Summary",
    };
  }

  // When Product Type grouping is checked, preserve a specifically selected
  // Dealer or Sales Point name as the main Group and show Egg Product Types
  // in a separate Product Type column.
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
      title: "Sales Point-wise Product Type Summary",
    };
  }

  // No Dealer / Sales Person / Sales Point grouping is active. Keep all filtered
  // rows under one main group and split products by Product Type inside it.
  if (withProductType) {
    return {
      key: "__all__",
      labelKey: "__allLabel",
      title: "Product Type-wise Summary",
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

export default function EggTotalSaleReport() {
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
    employeeId: [],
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
  const [error, setError] = useState("");
  const [printMode, setPrintMode] = useState("");
  const sequence = useRef(0);
  const [openRows, setOpenRows] = useState({});
  const toggleRow = (pid) => setOpenRows((p) => ({ ...p, [pid]: !p[pid] }));

  // returns
  const [returnsByProduct, setReturnsByProduct] = useState({});
  const [returnsByGroupAndProduct, setReturnsByGroupAndProduct] = useState({});
  const [returnsByPBDS, setReturnsByPBDS] = useState({}); // product+batch+dealer+salesPoint+employeeId

  // dropdown data
  useEffect(() => {
    (async () => {
      const sec = await new SectorService().getSecList();
      const emp = await new EmployeeService().getSalesEmpList();
      const dea = await new DealerService().getEggDealList();
      const pro = await new ProductService().getProListEgg();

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
          value: String(e.employeeId ?? e.id),
        })),
      ]);

      setDealers([
        allOption,
        ...dea.map((d) => ({
          label: `${d.tradeName ?? d.dealerName}${
            d.dealerCode ? ` (${d.dealerCode})` : ""
          }`,
          value: String(d.id ?? d.dealerId),
        })),
      ]);
      setProducts([
        allOption,
        ...pro.map((p) => ({
          label: p.productName ?? p.name,
          value: String(p.id ?? p.productId),
        })),
      ]);
    })();
  }, []);

  // Grouping is based on the last successful Search, not live dropdown changes.
  const groupMode = useMemo(
    () => getGroupMode(appliedFilters),
    [appliedFilters],
  );

  // ------- helpers for PBDS key -------
  const pbdsKey = (obj) => {
    const pid = String(
      pick(obj, ["productId", "pId", "pid", "product_id"], ""),
    );
    const dealer = String(pick(obj, ["dealerId", "dealer_id"], ""));
    const employee = String(
      pick(
        obj,
        ["employeeId", "employee_id", "salesPerson", "sales_person"],
        "",
      ),
    );
    const sector = String(pick(obj, ["salesPointId", "sales_point_id"], ""));
    const invoiceDate = String(
      pick(obj, ["invoice_date", "invoiceDate"], ""),
    ).slice(0, 10);

    return `${pid}::${dealer}::${sector}::${employee}::${invoiceDate}`;
  };

  // fetch
  const submit = async (query = filters) => {
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      toast.error("Start date must be before end date.");
      return;
    }
    const request = ++sequence.current;
    setError("");
    setPrintMode("");
    setLoading(true);
    try {
      // Take a snapshot of the filters used for this Search.
      const submittedFilters = {
        ...query,
        pId: Array.isArray(query.pId) ? [...query.pId] : [],
        employeeId: Array.isArray(query.employeeId)
          ? [...query.employeeId]
          : [],
      };

      const submitGroupMode = getGroupMode(submittedFilters);

      // Keep the existing request behaviour unchanged:
      // The service strips __ALL__ values, so all selected filters can be sent together.
      const payload = {
        startDate: submittedFilters.startDate,
        endDate: submittedFilters.endDate,
      };

      // Send every selected filter together. The service/API treats __ALL__
      // as no restriction, so combinations such as Dealer=All + Employees
      // or Sales Point=All + selected Products continue to work correctly.
      if (submittedFilters.sectorId) {
        payload.sectorId = submittedFilters.sectorId;
      }

      if (submittedFilters.pId.length) {
        payload.pId = submittedFilters.pId;
      }

      if (submittedFilters.employeeId.length) {
        payload.employeeId = submittedFilters.employeeId;
      }

      if (submittedFilters.dealerId) {
        payload.dealerId = submittedFilters.dealerId;
      }

      const res = await svc.getEggTotalSalesSummary(payload);

      if (request !== sequence.current) return;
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

      // group + product map (Dealer / Sales Person / Sales Point)
      const byGroupAndProduct = {};
      if (
        submitGroupMode &&
        !["pId", "__all__"].includes(submitGroupMode.key)
      ) {
        const gKey = submitGroupMode.key; // e.g., "dealerId" or "employeeId"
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
    } catch (err) {
      if (request === sequence.current)
        setError(
          err?.response?.data?.message || "Could not load total egg sales.",
        );
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  };

  // reset
  const handleReset = () => {
    sequence.current++;
    setLoading(false);
    setError("");
    setPrintMode("");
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
        k: "Sales Point",
        v: singleLabel(sectors, appliedFilters.sectorId),
      },
      appliedFilters.pId?.length > 0 && {
        k: "Product",
        v: getSelectedLabels(products, appliedFilters.pId),
      },
      appliedFilters.employeeId?.length > 0 && {
        k: "Sales Person",
        v: getSelectedLabels(employees, appliedFilters.employeeId),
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

  const normalizeDetails = (items) =>
    items.map((item) => {
      const ret = returnsByPBDS[pbdsKey(item)] || { qty: 0, amount: 0 };
      return {
        ...item,
        salespointname: sectorText(item, item.salespointname),
        batchNo: item.batchNo || item.batch_no,
        spname: item.spname || item.employeeName || item.employeename,
        unitName: item.unitName || item.unitname,
        salePrice: item.salePrice ?? item.sale_price,
        return_qty: ret.qty,
        return_amount: ret.amount,
      };
    });
  const groups = useMemo(
    () =>
      groupMode
        ? buildEggGroups(
            detail,
            groupMode,
            returnsByProduct,
            returnsByGroupAndProduct,
          )
        : [],
    [detail, groupMode, returnsByProduct, returnsByGroupAndProduct],
  );
  const reportRows = groupMode
    ? groups.flatMap((group) =>
        group.products.map((product) => ({
          id: `${group.key}::${product.pid}`,
          periodLabel:
            groupMode.key === "salesPointId"
              ? sectorText({ salesPointId: group.key }, group.label)
              : group.label,
          productname: product.productname,
          familyLabel: product.familyLabel,
          qty: product.qty,
          avgPrice: product.avg,
          amount: product.amount,
          returnQty: product.rqty,
          returnAmount: product.ramt,
          netQty: product.nqty,
          netAmount: product.namt,
          details: normalizeDetails(product.details),
        })),
      )
    : summary.map((row, index) => ({
        id: String(row.pId ?? index),
        periodLabel: "All Selected Data",
        productname: row.productname,
        qty: row.total_qty,
        avgPrice: row.avg_price,
        amount: row.total_amount,
        returnQty: row.return_qty,
        returnAmount: row.return_amount,
        netQty: row.net_qty,
        netAmount: row.net_amount,
        details: normalizeDetails(detailsByProduct[String(row.pId)] || []),
      }));
  const printColumns = periodColumns.map((column) =>
    column.key === "period"
      ? {
          ...column,
          label: groupMode ? "Group / Product" : "Product",
          fields: [
            { key: "group", label: "Group", value: (row) => row.periodLabel },
            {
              key: "product",
              label: "Product",
              value: (row) => row.productname,
            },
            ...(appliedFilters.groupProductFamily
              ? [
                  {
                    key: "family",
                    label: "Product Type",
                    value: (row) => row.familyLabel,
                  },
                ]
              : []),
          ],
          lines: (row) => [
            row.periodLabel,
            row.productname,
            ...(appliedFilters.groupProductFamily ? [row.familyLabel] : []),
          ],
        }
      : column,
  );
  const summaryFields = [
    ["Qty", headerTotals.qty],
    ["Avg Price", headerTotals.avg_price],
    ["Amount", headerTotals.amount],
    ["Return Qty", headerTotals.rqty],
    ["Return Amt", headerTotals.ramount],
    ["Net Qty", headerTotals.net_qty],
    ["Net Amount", headerTotals.net_amount],
  ].map(([label, value]) => ({ label, value: f2(value) }));
  // auto collapse sidebar
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  return (
    <div className="p-4">
      <h2 className="mb-4 text-xl font-bold">Total Egg Sales Report</h2>

      {/* filters */}
      <div className="running-filter-border my-4 grid grid-cols-1 items-start gap-2 rounded-xl border border-primary-500 p-4 md:grid-cols-6">
        <Select {...bind("sectorId", sectors, "Sales Point")} />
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
        {/* <Select {...bind("employeeId", employees, "Sales Person")} /> */}
        <Select
          isMulti
          options={employees}
          value={employees.filter((o) => filters.employeeId.includes(o.value))}
          onChange={(selected) => {
            const vals = (selected || []).map((s) => s.value);
            const next = vals.includes(ALL)
              ? [ALL]
              : vals.filter((v) => v !== ALL);
            setFilters((p) => ({ ...p, employeeId: next }));
          }}
          placeholder="Sales Person"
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
            title="Group the filtered result by Egg Product Type"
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

      <Renderer permissions={[permissions.eggSaleTotalReport.print]}>
        <div className="my-2 flex flex-wrap justify-end gap-2">
          <Button
            text={
              printMode === "summary"
                ? "Close Print"
                : "Print Total Egg Sales Report"
            }
            icon="heroicons:printer"
            className="btn-sm bg-success-600 text-white"
            disabled={loading || !reportRows.length}
            onClick={() =>
              setPrintMode((value) => (value === "summary" ? "" : "summary"))
            }
          />
          <Button
            text={
              printMode === "details" ? "Close Print" : "Print With Details"
            }
            icon="heroicons:printer"
            className="btn-sm bg-purple-600 text-white"
            disabled={loading || !reportRows.length}
            onClick={() =>
              setPrintMode((value) => (value === "details" ? "" : "details"))
            }
          />
        </div>
      </Renderer>
      {error && (
        <p role="alert" className="my-3 text-danger-500">
          {error}
        </p>
      )}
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

      {summary.length > 0 && (
        <section className="mb-3 w-full rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <h3 className="mb-2 !text-sm font-semibold">
            {groupMode?.title || "Sales Summary"}
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {summaryFields.map((field, index) => (
              <div
                key={field.label}
                className={`rounded-lg border p-3 ${["border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300", "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300", "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300", "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300", "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300", "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300", "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"][index]}`}
              >
                <p className="text-xs">{field.label}</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {field.value}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
      {printMode ? (
        <Renderer permissions={[permissions.eggSaleTotalReport.print]}>
          <Suspense
            fallback={<WaveLoader label="Preparing total egg sales print" />}
          >
            <TablePdfViewer
              title="Total Egg Sales Report"
              filename="total-egg-sales.pdf"
              data={reportRows}
              columns={printColumns}
              recordTables={[
                {
                  key: "details",
                  label: "Sales Details",
                  showHeading: false,
                  showColumnBulkActions: false,
                  rows: (row) => row.details,
                  columns: detailColumns,
                },
              ]}
              summarySections={[
                { title: "Summary", inline: true, fields: summaryFields },
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: chips.map((item) => ({
                    label: item.k,
                    value: item.v,
                  })),
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title={groupMode?.title || "Total Egg Sales"}
          loading={loading}
          loadingLabel="Updating total egg sales"
          onReload={() => submit(appliedFilters)}
          compactHeaderActions
          headerActions={
            <ExportCSV
              data={reportRows.map((row, index) => ({
                ...periodExport([row])[0],
                Group: row.periodLabel,
                ...(appliedFilters.groupProductFamily
                  ? { "Product Type": row.familyLabel }
                  : {}),
              }))}
            />
          }
        >
          {groupMode ? (
            <GroupedEggTable
              rows={detail}
              groupBy={groupMode}
              title={groupMode.title}
              returnsByProduct={returnsByProduct}
              returnsByGroupAndProduct={returnsByGroupAndProduct}
              returnsByPBDS={returnsByPBDS}
              groupProductFamily={Boolean(appliedFilters.groupProductFamily)}
              showGrandTotal
            />
          ) : (
            <TotalSalesTable rows={reportRows} totals={totals} />
          )}
        </TableCard>
      )}
    </div>
  );
}
