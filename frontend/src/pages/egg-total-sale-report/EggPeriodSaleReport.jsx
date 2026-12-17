import { createContext, useContext } from "react";
import { toast } from "react-toastify";
import { TableCard, TableFooter } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import WaveLoader from "@/components/ui/WaveLoader";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import PeriodView from "./PeriodView";
import PeriodSalesDetails from "./PeriodSalesDetails";
import {
  periodColumns,
  periodSortFields,
  periodExport,
  detailColumns,
} from "./periodColumns";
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
import SectorService from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";

import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const svc = new FeedDashboardService();

const ALL = "__ALL__";

const allOption = {
  label: "All",
  value: ALL,
};

const periods = [
  {
    value: "daily",
    label: "Daily",
  },
  {
    value: "weekly",
    label: "Weekly",
  },
  {
    value: "monthly",
    label: "Monthly",
  },
  {
    value: "yearly",
    label: "Yearly",
  },
];

const f2 = (value) => Number(value || 0).toFixed(2);

const PeriodActionsContext = createContext(null);
function PeriodActions({ row }) {
  const { expandedRows, setExpandedRows } = useContext(PeriodActionsContext);
  return (
    <div className="flex items-center gap-2">
      {" "}
      <button
        type="button"
        aria-label={`Sales details for ${row.periodLabel} - ${row.productname}`}
        aria-expanded={Boolean(expandedRows[row.id])}
        onClick={() =>
          setExpandedRows((previous) => ({
            ...previous,
            [row.id]: !previous[row.id],
          }))
        }
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-amber-300 bg-amber-50 text-amber-800 dark:border-yellow-700 dark:bg-yellow-900/40 dark:text-amber-200"
      >
        {expandedRows[row.id] ? "▾" : "▸"}
      </button>
      <PeriodView row={row} />
    </div>
  );
}
export default function EggPeriodSaleReport() {
  const dispatch = useDispatch();

  /*
    |--------------------------------------------------------------------------
    | Dropdown options
    |--------------------------------------------------------------------------
    */

  const [sectors, setSectors] = useState([]);

  const [products, setProducts] = useState([]);

  const [employees, setEmployees] = useState([]);

  const [dealers, setDealers] = useState([]);

  /*
    |--------------------------------------------------------------------------
    | Filters
    |--------------------------------------------------------------------------
    */

  const initialFilters = {
    sectorId: "",
    pId: [],
    employeeId: [],
    dealerId: "",
    startDate: "",
    endDate: "",
    periodType: "daily",
  };

  const [filters, setFilters] = useState(initialFilters);

  const [appliedFilters, setAppliedFilters] = useState(initialFilters);

  /*
    |--------------------------------------------------------------------------
    | Result
    |--------------------------------------------------------------------------
    */

  const [rows, setRows] = useState([]);

  const [grand, setGrand] = useState({
    qty: 0,
    avgPrice: 0,
    amount: 0,
    returnQty: 0,
    returnAmount: 0,
    netQty: 0,
    netAmount: 0,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [printMode, setPrintMode] = useState("");
  const [expandedRows, setExpandedRows] = useState({});
  const requestSequence = useRef(0);

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [sec, emp, dea, pro] = await Promise.all([
          new SectorService().getSecList(),
          new EmployeeService().getSalesEmpList(),
          new DealerService().getEggDealList(),
          new ProductService().getProListEgg(),
        ]);

        setSectors([
          allOption,

          ...(sec || []).map((item) => ({
            label: item.name,
            value: String(item.id),
          })),
        ]);

        const filteredEmployees = (emp || []).filter(
          (item) => item.departmentName === "Sales & Marketing",
        );

        setEmployees([
          allOption,

          ...filteredEmployees.map((item) => ({
            label: item.employeeName,

            value: String(item.employeeId ?? item.id),
          })),
        ]);

        setDealers([
          allOption,

          ...(dea || []).map((item) => ({
            label: `${item.tradeName ?? item.dealerName ?? ""}${
              item.dealerCode ? ` (${item.dealerCode})` : ""
            }`,

            value: String(item.id ?? item.dealerId),
          })),
        ]);

        setProducts([
          allOption,

          ...(pro || []).map((item) => ({
            label: item.productName ?? item.name,

            value: String(item.id ?? item.productId),
          })),
        ]);
      } catch (error) {
        console.error("Dropdown load failed:", error);
      }
    };

    loadDropdowns();
  }, []);

  /*
    |--------------------------------------------------------------------------
    | Sidebar
    |--------------------------------------------------------------------------
    */

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));

    return () => {
      requestSequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  /*
    |--------------------------------------------------------------------------
    | Single select helper
    |--------------------------------------------------------------------------
    */

  const bindSingle = (key, options, placeholder) => ({
    options,

    value: options.find((option) => option.value === filters[key]) || null,

    onChange: (selected) =>
      setFilters((previous) => ({
        ...previous,

        [key]: selected?.value || "",
      })),

    isClearable: true,
    placeholder,

    className: "react-select",
    classNamePrefix: "select",
  });

  /*
    |--------------------------------------------------------------------------
    | Search
    |--------------------------------------------------------------------------
    */

  const handleSearch = async (query = filters) => {
    if (query.startDate && query.endDate && query.startDate > query.endDate) {
      toast.error("Start date must be before end date.");
      return;
    }
    const request = ++requestSequence.current;
    setError("");
    setPrintMode("");
    try {
      setLoading(true);

      const submittedFilters = {
        ...query,

        pId: Array.isArray(query.pId) ? [...query.pId] : [],

        employeeId: Array.isArray(query.employeeId)
          ? [...query.employeeId]
          : [],
      };

      const payload = {
        startDate: submittedFilters.startDate,

        endDate: submittedFilters.endDate,

        periodType: submittedFilters.periodType,
      };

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

      const response = await svc.getEggPeriodSalesSummary(payload);

      if (request !== requestSequence.current) return;
      setRows(
        (Array.isArray(response?.rows) ? response.rows : []).map(
          (row, index) => ({
            ...row,
            id: `${row.periodKey}::${row.pId}::${index}`,
          }),
        ),
      );

      setGrand(
        response?.grand || {
          qty: 0,
          avgPrice: 0,
          amount: 0,
          returnQty: 0,
          returnAmount: 0,
          netQty: 0,
          netAmount: 0,
        },
      );

      setAppliedFilters(submittedFilters);
    } catch (error) {
      console.error("Egg period report error:", error);

      if (request === requestSequence.current)
        setError("Could not load egg period sales report.");
    } finally {
      if (request === requestSequence.current) setLoading(false);
    }
  };

  /*
    |--------------------------------------------------------------------------
    | Reset
    |--------------------------------------------------------------------------
    */

  const handleReset = () => {
    requestSequence.current++;
    setLoading(false);
    setError("");
    setPrintMode("");
    setFilters(initialFilters);

    setAppliedFilters(initialFilters);

    setRows([]);

    setGrand({
      qty: 0,
      avgPrice: 0,
      amount: 0,
      returnQty: 0,
      returnAmount: 0,
      netQty: 0,
      netAmount: 0,
    });
  };

  /*
    |--------------------------------------------------------------------------
    | Display period name
    |--------------------------------------------------------------------------
    */

  const periodTitle = useMemo(() => {
    const item = periods.find(
      (period) => period.value === appliedFilters.periodType,
    );

    return item?.label || "Daily";
  }, [appliedFilters.periodType]);

  /*
    |--------------------------------------------------------------------------
    | Render
    |--------------------------------------------------------------------------
    */
  return (
    <PeriodActionsContext.Provider value={{ expandedRows, setExpandedRows }}>
      <div className="p-4">
        <h2 className="mb-4 text-xl font-bold">Egg Sales Period Report</h2>

        {/* FILTER */}
        <div className="running-filter-border my-4 grid grid-cols-1 items-start gap-2 rounded-xl border border-primary-500 p-4 md:grid-cols-6">
          <Select {...bindSingle("sectorId", sectors, "Sales Point")} />

          {/* PRODUCT MULTI */}
          <Select
            isMulti
            options={products}
            value={products.filter((option) =>
              filters.pId.includes(option.value),
            )}
            onChange={(selected) => {
              const values = (selected || []).map((item) => item.value);

              const nextValues = values.includes(ALL)
                ? [ALL]
                : values.filter((value) => value !== ALL);

              setFilters((previous) => ({
                ...previous,

                pId: nextValues,
              }));
            }}
            placeholder="Product"
            className="react-select"
            classNamePrefix="select"
          />

          {/* EMPLOYEE MULTI */}
          <Select
            isMulti
            options={employees}
            value={employees.filter((option) =>
              filters.employeeId.includes(option.value),
            )}
            onChange={(selected) => {
              const values = (selected || []).map((item) => item.value);

              const nextValues = values.includes(ALL)
                ? [ALL]
                : values.filter((value) => value !== ALL);

              setFilters((previous) => ({
                ...previous,

                employeeId: nextValues,
              }));
            }}
            placeholder="Sales Person"
            className="react-select"
            classNamePrefix="select"
          />

          <Select {...bindSingle("dealerId", dealers, "Dealer")} />

          {/* START DATE */}
          <input
            aria-label="Start Date"
            type="date"
            className="rounded border bg-transparent p-2"
            value={filters.startDate}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,

                startDate: event.target.value,
              }))
            }
          />

          {/* END DATE */}
          <input
            aria-label="End Date"
            type="date"
            className="rounded border bg-transparent p-2"
            value={filters.endDate}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,

                endDate: event.target.value,
              }))
            }
          />

          {/* PERIOD OPTIONS */}
          <div className="col-span-full flex flex-wrap items-center gap-2 pt-1">
            {periods.map((period) => (
              <label
                key={period.value}
                className={`inline-flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-sm ${
                  filters.periodType === period.value
                    ? "border-primary-500 bg-primary-500/10 font-semibold"
                    : ""
                }`}
              >
                <input
                  type="radio"
                  name="periodType"
                  value={period.value}
                  checked={filters.periodType === period.value}
                  onChange={() =>
                    setFilters((previous) => ({
                      ...previous,

                      periodType: period.value,
                    }))
                  }
                />

                <span>{period.label}</span>
              </label>
            ))}

            <Button
              onClick={() => handleSearch()}
              text="Search"
              className="btn-sm bg-blue-600 text-white"
              isLoading={loading}
              disabled={loading}
            />

            <Button
              onClick={handleReset}
              text="Reset"
              className="btn-sm bg-purple-600 text-white"
              disabled={loading}
            />
          </div>
        </div>

        {rows.length > 0 && (
          <Renderer permissions={[permissions.eggSalePeriodReport.print]}>
            <div className="mb-3 flex flex-wrap justify-end gap-2">
              <Button
                text={printMode === "summary" ? "Close Print" : "Print Summary"}
                icon="heroicons:printer"
                className="btn-sm bg-success-600 text-white"
                disabled={loading}
                onClick={() =>
                  setPrintMode((value) =>
                    value === "summary" ? "" : "summary",
                  )
                }
              />
              <Button
                text={
                  printMode === "details" ? "Close Print" : "Print With Details"
                }
                icon="heroicons:printer"
                className="btn-sm bg-purple-600 text-white"
                disabled={loading}
                onClick={() =>
                  setPrintMode((value) =>
                    value === "details" ? "" : "details",
                  )
                }
              />
            </div>
          </Renderer>
        )}
        {error && (
          <p role="alert" className="my-3 text-danger-500">
            {error}
          </p>
        )}
        {/* APPLIED RANGE */}
        {rows.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border px-3 py-1">
              <strong>Period:</strong> {periodTitle}
            </span>

            {appliedFilters.startDate && (
              <span className="rounded-full border px-3 py-1">
                <strong>From:</strong>{" "}
                {dayjs(appliedFilters.startDate).format("DD/MM/YYYY")}
              </span>
            )}

            {appliedFilters.endDate && (
              <span className="rounded-full border px-3 py-1">
                <strong>To:</strong>{" "}
                {dayjs(appliedFilters.endDate).format("DD/MM/YYYY")}
              </span>
            )}
          </div>
        )}

        {/* GRAND SUMMARY */}
        {rows.length > 0 && (
          <section className="mb-3 w-full rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <h3 className="mb-2 !text-sm font-semibold">
              {periodTitle} Summary
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {[
                [
                  "Qty",
                  "qty",
                  "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
                ],
                [
                  "Avg Price",
                  "avgPrice",
                  "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300",
                ],
                [
                  "Amount",
                  "amount",
                  "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300",
                ],
                [
                  "Return Qty",
                  "returnQty",
                  "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
                ],
                [
                  "Return Amt",
                  "returnAmount",
                  "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
                ],
                [
                  "Net Qty",
                  "netQty",
                  "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300",
                ],
                [
                  "Net Amount",
                  "netAmount",
                  "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
                ],
              ].map(([label, key, color]) => (
                <div
                  key={key}
                  className={`min-w-0 rounded-lg border px-3 py-2 ${color}`}
                >
                  <p className="text-xs">{label}</p>
                  <p className="mt-1 break-words text-sm font-semibold tabular-nums">
                    {f2(grand[key])}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {printMode ? (
          <Renderer permissions={[permissions.eggSalePeriodReport.print]}>
            <Suspense
              fallback={<WaveLoader label="Preparing period report print" />}
            >
              <TablePdfViewer
                title={`Egg ${periodTitle} Sales Report`}
                filename="egg-period-sales.pdf"
                data={rows}
                columns={periodColumns}
                recordTables={[
                  {
                    key: "details",
                    label: "Sales Details",
                    showColumnBulkActions: false,
                    showHeading: false,
                    rows: (row) => row.details || [],
                    columns: detailColumns,
                  },
                ]}
                summarySections={[
                  {
                    title: "Grand Summary",
                    inline: true,
                    fields: [
                      ...[
                        "qty",
                        "avgPrice",
                        "amount",
                        "returnQty",
                        "returnAmount",
                        "netQty",
                        "netAmount",
                      ].map((key) => ({ label: key, value: f2(grand[key]) })),
                    ],
                  },
                  {
                    title: "Applied Filters",
                    inline: true,
                    fields: Object.entries(appliedFilters).map(
                      ([key, value]) => ({
                        label: key,
                        value: Array.isArray(value)
                          ? value
                              .map(
                                (id) =>
                                  [...products, ...employees].find(
                                    (option) => option.value === id,
                                  )?.label || id,
                              )
                              .join(", ") || "All"
                          : ["sectorId", "dealerId"].includes(key)
                            ? (key === "sectorId" ? sectors : dealers).find(
                                (option) => option.value === value,
                              )?.label || "All"
                            : value || "All",
                      }),
                    ),
                  },
                ]}
              />
            </Suspense>
          </Renderer>
        ) : (
          <TableCard
            title={`Egg ${periodTitle} Sales`}
            loading={loading}
            loadingLabel="Updating egg period sales"
            compactHeaderActions
            onReload={() => handleSearch(appliedFilters)}
            headerActions={<ExportCSV data={periodExport(rows)} />}
          >
            <GroupedRecordsTable
              data={rows}
              schema={periodColumns}
              renderExpandedRow={(row) =>
                expandedRows[row.id] ? (
                  <div>
                    <h4 className="mb-3 !text-sm font-semibold">
                      {row.periodLabel} — {row.productname} · Sales Details
                    </h4>
                    <PeriodSalesDetails row={row} />
                  </div>
                ) : null
              }
              sortFields={periodSortFields}
              totalKey="netAmount"
              totalValue={(row) => Number(row.netAmount || 0)}
              formatMoney={f2}
              showStatus={false}
              actionCell={PeriodActions}
              sortId="egg-period-sort"
              emptyMessage="Select filters and press Search."
              renderFooter={(columns) => (
                <TableFooter>
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="bg-amber-100 p-3 dark:bg-yellow-950"
                    >
                      <div className="flex flex-wrap justify-end gap-4">
                        <strong>Grand Total:</strong>
                        {[
                          "qty",
                          "avgPrice",
                          "amount",
                          "returnQty",
                          "returnAmount",
                          "netQty",
                          "netAmount",
                        ].map((key) => (
                          <span key={key}>
                            {key}: <strong>{f2(grand[key])}</strong>
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                </TableFooter>
              )}
            />
          </TableCard>
        )}
      </div>
    </PeriodActionsContext.Provider>
  );
}
