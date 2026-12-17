import LetterHead from "@/components/encaps/print/LetterHead";
import { flushSync } from "react-dom";
import { printDistributionReport } from "./printDistributionReport";
import "./distributionReportPrint.css";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import ReactSelect from "react-select";
import dayjs from "dayjs";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import {
  FiBarChart2,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiTruck,
} from "react-icons/fi";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import ChicksDeliveryService from "@/services/ChicksDeliveryService";
import DealerService from "@/services/DealerService";
import ChicksSaleService from "@/services/ChicksSaleService";
import VehicleService from "@/services/VehicleService";
import ChildCategoryService from "@/services/ChildCategoryService";
import ProductService from "@/services/ProductService";
import RouteService from "@/services/RouteService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import {
  fetchDistributionReport,
  normalizeDistributionRows,
  summarizeDistribution,
} from "./distributionReportData";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
);
const defaults = () => ({
  dealer: null,
  order: null,
  category: null,
  product: null,
  roads: [],
  vehicle: null,
  deliveryCategory: "total",
  status: "",
  startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
});
const format = (value) =>
  Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });
const panel =
  "rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800/50";
const input =
  "h-[38px] w-full rounded-md border border-slate-300 bg-transparent px-3 text-sm text-slate-800 dark:border-slate-500 dark:text-slate-100 [color-scheme:light] dark:[color-scheme:dark]";
const query = (draft) => ({
  dealerId: draft.dealer?.value || "",
  saleId: draft.order?.value || "",
  childCategoryId: draft.category?.value || "",
  pId: draft.product?.value || "",
  routeId: draft.roads.map((road) => road.value),
  vehicleId: draft.vehicle?.value || "",
  deliveryCategory: draft.deliveryCategory,
  status: draft.status,
  startDate: draft.startDate,
  endDate: draft.endDate,
});

export default function DistributionReport() {
  return (
    <Renderer permissions={[permissions.chicksDistribution.read]}>
      <Report />
    </Renderer>
  );
}

export function Report() {
  const { darkMode } = useSelector((state) => state.layout);
  const [draft, setDraft] = useState(defaults);
  const [applied, setApplied] = useState(null);
  const [options, setOptions] = useState({
    dealer: [],
    order: [],
    category: [],
    product: [],
    roads: [],
    vehicle: [],
  });
  const [optionsError, setOptionsError] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(50);
  const request = useRef(0);
  const reportRef = useRef(null);
  const [printing, setPrinting] = useState(false);
  const [includeTable, setIncludeTable] = useState(true);
  async function handlePrint() {
    flushSync(() => setPrinting(true));
    try {
      await new Promise((resolve) => setTimeout(resolve, 100));
      await printDistributionReport(reportRef.current, { includeTable });
    } finally {
      setPrinting(false);
    }
  }
  const change = (key, value) =>
    setDraft((previous) => ({
      ...previous,
      [key]: value,
      ...(key === "category" ? { product: null } : {}),
    }));

  async function load(filters) {
    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      setError("Start date must be on or before the end date.");
      return;
    }
    const id = ++request.current;
    setLoading(true);
    setError("");
    setProgress(0);
    setRows([]);
    setPage(1);
    try {
      const data = await fetchDistributionReport(
        new ChicksDeliveryService(),
        query(filters),
        { isCurrent: () => id === request.current, onProgress: setProgress },
      );
      if (data && id === request.current) {
        setRows(
          normalizeDistributionRows(data).filter(
            (row) =>
              filters.deliveryCategory === "total" ||
              row.category === filters.deliveryCategory,
          ),
        );
        setApplied(filters);
      }
    } catch (err) {
      if (id === request.current)
        setError(
          err?.response?.data?.message ||
            err.message ||
            "Could not load the report. Please try again.",
        );
    } finally {
      if (id === request.current) setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    const sources = [
      [
        "dealer",
        () => new DealerService().getFeedDealList(),
        (row) => ({
          value: row.id,
          label: `${row.tradeName} (${row.dealerCode || "—"})`,
        }),
      ],
      [
        "order",
        () => new ChicksSaleService().getChicksOrderList(),
        (row) => ({
          value: row.id,
          label: `${row.chicksId} · ${row.dealer?.tradeName || ""}`,
        }),
      ],
      [
        "category",
        () => new ChildCategoryService().getChicksChildCateList(),
        (row) => ({
          value: row.id,
          label: `${row.childCategoryName} (${row.subCategoryName || "Chicks"})`,
        }),
      ],
      [
        "product",
        () => new ProductService().getChildCateProApproveList(),
        (row) => ({
          value: row.id,
          label: row.productName,
          childCategoryId: row.childCategoryId,
        }),
      ],
      [
        "roads",
        () => new RouteService().getRouteActiveList(),
        (row) => ({ value: row.id, label: row.name }),
      ],
      [
        "vehicle",
        () => new VehicleService().getAll(),
        (row) => ({ value: row.id, label: row.vehicleNo }),
      ],
    ];
    Promise.allSettled(
      sources.map(async ([key, get, map]) => [key, (await get()).map(map)]),
    ).then((results) => {
      if (!active) return;
      const next = {},
        failed = [];
      results.forEach((result, index) => {
        if (result.status === "fulfilled")
          next[result.value[0]] = result.value[1];
        else failed.push(sources[index][0]);
      });
      setOptions((previous) => ({ ...previous, ...next }));
      setOptionsError(
        failed.length
          ? `Could not load filter options: ${failed.join(", ")}. Refresh to retry.`
          : "",
      );
      setOptionsLoading(false);
    });
    load(defaults());
    return () => {
      active = false;
      request.current += 1;
    };
  }, []);

  const summary = useMemo(() => summarizeDistribution(rows), [rows]);
  const { totals } = summary;
  const textColor = darkMode && !printing ? "#cbd5e1" : "#475569";
  const gridColor = darkMode && !printing ? "#334155" : "#e2e8f0";
  const chartOptions = {
    animation: printing ? false : undefined,
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          color: textColor,
          usePointStyle: true,
          boxWidth: 8,
          padding: 16,
        },
      },
    },
    scales: {
      x: {
        ticks: { color: textColor, maxRotation: 35 },
        grid: { display: false },
      },
      y: {
        beginAtZero: true,
        ticks: { color: textColor },
        grid: { color: gridColor },
      },
    },
  };
  const maxPage = Math.max(1, Math.ceil(rows.length / perPage));
  const visible = rows.slice((page - 1) * perPage, page * perPage);
  const select = (key, label, multi = false) => (
    <div key={key}>
      <label htmlFor={`distribution-${key}`} className="form-label">
        {label}
      </label>
      <ReactSelect
        inputId={`distribution-${key}`}
        className="react-select"
        classNamePrefix="select"
        isClearable
        isMulti={multi}
        isLoading={optionsLoading}
        placeholder={multi ? "All roads" : `All ${label.toLowerCase()}`}
        options={
          key === "product" && draft.category
            ? options.product.filter(
                (product) =>
                  String(product.childCategoryId) ===
                  String(draft.category.value),
              )
            : options[key]
        }
        value={draft[key]}
        onChange={(value) => change(key, multi ? value || [] : value)}
      />
    </div>
  );
  const scope = applied
    ? `${applied.startDate || "All dates"} → ${applied.endDate || "Today"} · ${applied.deliveryCategory === "total" ? "Main & Sub" : applied.deliveryCategory === "main" ? "Main only" : "Sub only"}`
    : "";

  return (
    <div
      ref={reportRef}
      className="distribution-report space-y-5 text-slate-800 dark:text-slate-100"
    >
      <div className="report-print-letterhead">
        <LetterHead />
      </div>
      <div className="report-print-title">
        <h1>CHICKS DISTRIBUTION REPORT</h1>
        <p>{scope}</p>
      </div>
      <header className="report-screen-heading flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Chicks Distribution
          </p>
          <h1 className="text-2xl font-semibold">Distribution Report</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track delivery quantities, roads and vehicles in one place.
          </p>
        </div>

        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {loading ? "Loading report…" : scope}
        </span>
      </header>
      {applied && (
        <div className="report-print-filters">
          <strong>Applied Filters: </strong>
          {[
            ["Dealer", applied.dealer?.label],
            ["Chicks Order", applied.order?.label],
            ["Child Category", applied.category?.label],
            ["Product", applied.product?.label],
            ["Road", applied.roads.map((road) => road.label).join(", ")],
            ["Vehicle", applied.vehicle?.label],
            ["Status", applied.status],
          ]
            .map(([label, value]) => `${label}: ${value || "All"}`)
            .join(" · ")}
        </div>
      )}
      <SearchFilterCard
        as="form"
        title="Distribution Report Filters"
        className="report-no-print grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          load(draft);
        }}
      >
        {select("dealer", "Dealer")}
        {select("order", "Chicks Order")}
        {select("category", "Child Category")}
        {select("product", "Product")}
        {select("roads", "Road", true)}
        {select("vehicle", "Vehicle")}
        <div>
          <label className="form-label" htmlFor="distribution-type">
            Delivery Type
          </label>
          <select
            id="distribution-type"
            className={input}
            value={draft.deliveryCategory}
            onChange={(event) => change("deliveryCategory", event.target.value)}
          >
            <option value="total">All (Main & Sub)</option>
            <option value="main">Main</option>
            <option value="sub">Sub</option>
          </select>
        </div>
        <div>
          <label className="form-label" htmlFor="distribution-status">
            Status
          </label>
          <select
            id="distribution-status"
            className={input}
            value={draft.status}
            onChange={(event) => change("status", event.target.value)}
          >
            <option value="">All statuses</option>
            {["pending", "approved", "ongoing", "delivered", "cancelled"].map(
              (status) => (
                <option key={status} value={status}>
                  {status === "ongoing"
                    ? "On-Going"
                    : status === "cancelled"
                      ? "Declined"
                      : status[0].toUpperCase() + status.slice(1)}
                </option>
              ),
            )}
          </select>
        </div>
        <div>
          <label className="form-label" htmlFor="distribution-start">
            Start Date
          </label>
          <input
            id="distribution-start"
            className={input}
            type="date"
            value={draft.startDate}
            max={draft.endDate || undefined}
            onChange={(event) => change("startDate", event.target.value)}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="distribution-end">
            End Date
          </label>
          <input
            id="distribution-end"
            className={input}
            type="date"
            value={draft.endDate}
            min={draft.startDate || undefined}
            onChange={(event) => change("endDate", event.target.value)}
          />
        </div>
        <div className="col-span-full flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-4">
          <button
            type="submit"
            disabled={loading}
            className={`rounded-lg py-2 disabled:opacity-50 ${searchButtonClass}`}
          >
            <FiSearch />
            {loading ? `Loading ${format(progress)} records…` : "Search"}
          </button>
          <button
            type="button"
            className={`rounded-lg py-2 ${secondaryFilterButtonClass}`}
            onClick={() => {
              const next = defaults();
              setDraft(next);
              load(next);
            }}
          >
            <FiRefreshCw />
            Reset
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Default period: current month. Charts cover all matching records.
          </span>
          <Renderer permissions={[permissions.chicksDistribution.print]}>
            <div className="report-no-print ml-auto flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={includeTable}
                  disabled={printing}
                  onChange={(event) => setIncludeTable(event.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                Include table in print
              </label>
              <button
                type="button"
                disabled={
                  loading || printing || !!error || !applied || !rows.length
                }
                onClick={handlePrint}
                className={`report-no-print rounded-lg py-2 disabled:opacity-50 ${secondaryFilterButtonClass}`}
              >
                <FiPrinter />
                {printing ? "Preparing print…" : "Print Report"}
              </button>
            </div>
          </Renderer>
        </div>
      </SearchFilterCard>
      {optionsError && (
        <p
          role="alert"
          className="rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300"
        >
          {optionsError}
        </p>
      )}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <span>{error}</span>
          <button className="font-bold underline" onClick={() => load(draft)}>
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <div role="status" className={`${panel} py-16 text-center`}>
          <FiRefreshCw className="mx-auto mb-3 animate-spin text-2xl text-emerald-500" />
          <p>Loading all matching deliveries…</p>
          <p className="mt-2 text-sm text-slate-500">
            {format(progress)} records received
          </p>
        </div>
      ) : (
        !error && (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
              {[
                ["Delivery Records", totals.records],
                ["Main Deliveries", totals.main],
                ["Sub Deliveries", totals.sub],
                ["Scheduled (Pcs)", totals.scheduled],
                ["Delivered (Pcs)", totals.delivered],
                ["Boxes", totals.boxes],
              ].map(([label, value]) => (
                <div key={label} className={panel}>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {label}
                  </p>
                  <p className="mt-3 text-2xl font-bold tabular-nums">
                    {format(value)}
                  </p>
                </div>
              ))}
            </div>
            {rows.length ? (
              <>
                <div className="report-chart-grid grid gap-5 xl:grid-cols-3">
                  <section className={`${panel} xl:col-span-2`}>
                    <h2 className="!text-lg font-semibold">
                      Daily Distribution
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Scheduled and delivered quantities (Pcs)
                    </p>
                    <div className="mt-5 h-72">
                      {summary.daily.length ? (
                        <Line
                          options={chartOptions}
                          data={{
                            labels: summary.daily.map((day) =>
                              dayjs(day.date).format("DD MMM"),
                            ),
                            datasets: [
                              {
                                label: "Scheduled",
                                data: summary.daily.map((day) => day.scheduled),
                                borderColor: "#f59e0b",
                                backgroundColor: "#f59e0b",
                                tension: 0.3,
                              },
                              {
                                label: "Delivered",
                                data: summary.daily.map((day) => day.delivered),
                                borderColor: "#10b981",
                                backgroundColor: "#10b981",
                                tension: 0.3,
                              },
                            ],
                          }}
                        />
                      ) : (
                        <p className="pt-20 text-center text-sm">
                          No dated deliveries available.
                        </p>
                      )}
                    </div>
                  </section>
                  <section className={panel}>
                    <h2 className="!text-lg font-semibold">Delivery Status</h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Number of delivery records
                    </p>
                    <div className="mt-5 h-72">
                      <Doughnut
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          cutout: "70%",
                          plugins: chartOptions.plugins,
                        }}
                        data={{
                          labels: summary.statuses.map(([status]) => status),
                          datasets: [
                            {
                              data: summary.statuses.map(([, count]) => count),
                              backgroundColor: [
                                "#10b981",
                                "#f59e0b",
                                "#6366f1",
                                "#06b6d4",
                                "#f43f5e",
                                "#64748b",
                              ],
                              borderWidth: 0,
                            },
                          ],
                        }}
                      />
                    </div>
                  </section>
                </div>
                <section className={`report-road-chart ${panel}`}>
                  <h2 className="!text-lg font-semibold">
                    Distribution by Road
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Top 10 roads by scheduled quantity (Pcs)
                  </p>
                  <div className="mt-5 h-72">
                    <Bar
                      options={{
                        ...chartOptions,
                        plugins: {
                          ...chartOptions.plugins,
                          legend: { display: false },
                        },
                      }}
                      data={{
                        labels: summary.routes
                          .slice(0, 10)
                          .map(([road]) => road),
                        datasets: [
                          {
                            label: "Scheduled (Pcs)",
                            data: summary.routes
                              .slice(0, 10)
                              .map(([, qty]) => qty),
                            backgroundColor: "#10b981",
                            borderRadius: 5,
                            maxBarThickness: 50,
                          },
                        ],
                      }}
                    />
                  </div>
                </section>
              </>
            ) : (
              <div className={`${panel} py-14 text-center`}>
                <FiTruck className="mx-auto mb-3 text-3xl text-slate-400" />
                <h2 className="!text-lg font-semibold">
                  No matching distributions
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Adjust the date range or filters and search again.
                </p>
              </div>
            )}
            <section
              className={`report-details-table ${panel} overflow-hidden !p-0`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <FiBarChart2 className="text-emerald-500" />
                  <h2 className="!text-lg font-semibold">
                    Distribution Details
                  </h2>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {format(rows.length)} delivery records · All matching pages
                  included
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1100px] text-left text-sm">
                  <thead className="bg-amber-500/15 text-xs uppercase text-amber-900 dark:bg-yellow-900/60 dark:text-amber-100">
                    <tr>
                      {[
                        "Date / Order",
                        "Type",
                        "Dealer / Receiver",
                        "Road / Hatchery",
                        "Vehicle",
                        "Products",
                        "Scheduled",
                        "Delivered",
                        "Boxes",
                        "Status",
                      ].map((label) => (
                        <th key={label} className="px-4 py-3 font-semibold">
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {(printing && includeTable ? rows : visible).map((row) => (
                      <tr
                        key={row.key}
                        className="align-top hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <td className="px-4 py-4">
                          <p className="whitespace-nowrap">{row.date || "—"}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {row.order}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${row.category === "main" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300"}`}
                          >
                            {row.category === "main" ? "Main" : "Sub"}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium">{row.dealer}</p>
                          <p className="mt-1 text-xs text-slate-500">
                            {row.phone}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {row.address}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          {row.route}
                          <p className="mt-1 text-xs text-slate-500">
                            {row.sector}
                          </p>
                        </td>
                        <td className="px-4 py-4">{row.vehicle}</td>
                        <td className="px-4 py-4">
                          {row.details.length
                            ? row.details.map((item, index) => (
                                <p
                                  key={item.id || index}
                                  className="mb-1 text-xs"
                                >
                                  {item.invoiceName ||
                                    item.product?.shortName ||
                                    item.product?.productName ||
                                    "Product"}{" "}
                                  · {format(item.sQty ?? item.saleQty)} Pcs
                                </p>
                              ))
                            : "—"}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {format(row.scheduled)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {format(row.delivered)}
                        </td>
                        <td className="px-4 py-4 text-right tabular-nums">
                          {format(row.boxes)}
                        </td>
                        <td className="px-4 py-4">
                          <span className="rounded-full bg-slate-500/10 px-2 py-1 text-xs capitalize">
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 0 && (
                <div className="report-no-print flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4 text-sm dark:border-slate-700">
                  <span>
                    Showing {(page - 1) * perPage + 1}–
                    {Math.min(page * perPage, rows.length)} of{" "}
                    {format(rows.length)}
                  </span>
                  <div className="flex items-center gap-3">
                    <label htmlFor="distribution-page-size" className="sr-only">
                      Rows per page
                    </label>
                    <select
                      id="distribution-page-size"
                      className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-600 dark:bg-slate-800"
                      value={perPage}
                      onChange={(event) => {
                        setPerPage(Number(event.target.value));
                        setPage(1);
                      }}
                    >
                      {[25, 50, 100].map((size) => (
                        <option key={size} value={size}>
                          {size} / page
                        </option>
                      ))}
                    </select>
                    <button
                      className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40 dark:border-slate-600"
                      disabled={page === 1}
                      onClick={() => setPage((value) => value - 1)}
                    >
                      Previous
                    </button>
                    <span>
                      {page} / {maxPage}
                    </span>
                    <button
                      className="rounded border border-slate-300 px-3 py-1 disabled:opacity-40 dark:border-slate-600"
                      disabled={page >= maxPage}
                      onClick={() => setPage((value) => value + 1)}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}
