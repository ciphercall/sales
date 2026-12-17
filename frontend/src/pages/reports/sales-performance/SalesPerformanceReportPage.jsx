import WaveLoader from "@/components/ui/WaveLoader";
import React, { useEffect, useMemo, useState, lazy, Suspense } from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";

import { handleSidebarCollapsed } from "@/store/layout";
import EmpSalesGroupService from "@/services/EmpSalesGroupService";

import SalesPerformanceFilters from "./components/SalesPerformanceFilters";
import SalesPerformanceTopTotals from "./components/SalesPerformanceTopTotals";
import SalesPerformanceTable from "./components/SalesPerformanceTable";
import PrintPieChart from "@/pages/reports/print/PrintPieChart.jsx";
import PrintLineChart from "@/pages/reports/print/PrintLineChart.jsx";
import PrintMultiBarChart from "@/pages/reports/print/PrintMultiBarChart.jsx";
import clsx from "clsx";
import PrintableView from "@/pages/reports/PrintableView.jsx";

import { performanceColumns, performancePrintRows } from "./performanceColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const typeOptions = [
  { label: "Egg", value: "egg" },
  { label: "Feed", value: "feed" },
  { label: "Chicks", value: "chicks" },
];

const groupByOptions = [
  { label: "Total", value: "total" },
  { label: "Monthly", value: "monthly" },
];

const normalizeDate = (v) => {
  if (!v) return "";
  if (v instanceof Date) return dayjs(v).format("YYYY-MM-DD");
  if (typeof v === "string") {
    const d = dayjs(v);
    return d.isValid() ? d.format("YYYY-MM-DD") : "";
  }
  return "";
};

const SalesPerformanceReportPage = () => {
  const dispatch = useDispatch();
  const service = useMemo(() => new EmpSalesGroupService(), []);
  const [printPreview, setPrintPreview] = useState(false);
  const [applied, setApplied] = useState(null);
  const [selectOption, setSelectOption] = useState("all");
  const [orientation, setOrientation] = useState("portrait");

  const [filters, setFilters] = useState({
    start: "2025-12-01",
    end: "2026-01-31",
    types: typeOptions, // default সব selected
    //types: [typeOptions[1]], // default Feed
    // types: typeOptions,
    groupBy: "total", // (total | monthly)
  });

  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const [report, setReport] = useState({
    meta: null,
    rows: [],
    top_totals: null,
    footer_totals: null,
    graph: [],
  });

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  const handleSearch = async (criteria = filters) => {
    setError("");

    const start = normalizeDate(criteria.start);
    const end = normalizeDate(criteria.end);

    if (!start || !end) {
      toast.error("Start date এবং End date লাগবে");
      toast.error("Start date and End date required");
      return;
    }

    if (start > end) {
      toast.error("Start date, End date এর পরে হতে পারবে না");
      toast.error("Start date, End date valid");
      return;
    }

    const selectedTypes = (criteria.types || [])
      .map((x) => x?.value)
      .filter(Boolean);

    if (!selectedTypes.length) {
      toast.error("কমপক্ষে ১টা Type select করো");
      toast.error("please Type select");
      return;
    }

    try {
      setLoading(true);

      const res = await service.getSalesPerformance({
        start,
        end,
        types: selectedTypes, // অবশ্যই array
        // types: selectedTypes, // array
        groupBy: criteria.groupBy,
      });

      if (!res?.status) {
        throw new Error(res?.message || "Failed to load report");
      }

      const d = res?.data || {};
      setReport({
        meta: d.meta || null,
        rows: d.rows || [],
        top_totals: d.top_totals || null,
        footer_totals: d.footer_totals || null,
        graph: d.graph || [],
      });

      setApplied({ ...criteria });
      setPrintPreview(false);
      setSearched(true);
    } catch (err) {
      console.error(err);

      const errors = err?.response?.data?.errors;
      const firstValidationMsg = errors
        ? Object.values(errors)?.flat()?.[0]
        : null;

      const msg =
        firstValidationMsg ||
        err?.response?.data?.message ||
        err?.message ||
        "Report load failed";

      setError(msg);
      toast.error(msg);

      setReport({
        meta: null,
        rows: [],
        top_totals: null,
        footer_totals: null,
        graph: [],
      });
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  // total for the top totals
  const formattedData = report?.top_totals
    ? Object.entries(report.top_totals).map(([key, value]) => ({
        name: key.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
        value: value,
      }))
    : [];

  const transformedData = useMemo(() => {
    if (!report?.rows) return [];

    const grouped = {};

    report.rows.forEach((item) => {
      const monthName = String(item.month || "Total").split("(")[0];

      if (!grouped[item.type]) {
        grouped[item.type] = {
          type: item.type,
          month: [],
        };
      }

      grouped[item.type].month.push({
        key: monthName,
        value: [
          { label: "net_qty", qty: item?.net_qty },
          { label: "sale_qty", qty: item?.sale_qty },
          { label: "return_qty", qty: item?.return_qty },
          { label: "production_qty", qty: item?.production_qty },
          { label: "sale_amount", qty: item?.sale_amount },
          { label: "return_amount", qty: item?.return_amount },
          { label: "net_amount", qty: item?.net_amount },
          { label: "payment_amount", qty: item?.payment_amount },
        ],
      });
    });

    return Object.values(grouped);
  }, [report]);

  return (
    <div>
      <h4 className="mb-3">Sales Performance Report</h4>

      <SalesPerformanceFilters
        filters={filters}
        setFilters={setFilters}
        onSearch={() => handleSearch()}
        onReset={() => {
          setFilters({
            start: "2025-12-01",
            end: "2026-01-31",
            types: typeOptions,
            groupBy: "total",
          });
          setApplied(null);
          setReport({
            meta: null,
            rows: [],
            top_totals: null,
            footer_totals: null,
            graph: [],
          });
          setSearched(false);
          setError("");
          setPrintPreview(false);
        }}
        onPrint={() => setPrintPreview((value) => !value)}
        printPreview={printPreview}
        canPrint={searched && report.rows.length > 0}
        loading={loading}
        typeOptions={typeOptions}
        groupByOptions={groupByOptions}
      />

      {error ? <p className="mb-2 text-red-600">{error}</p> : null}

      <SalesPerformanceTopTotals
        totals={report.top_totals}
        meta={report.meta}
      />

      {printPreview ? (
        <Suspense
          fallback={
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading print preview" />
            </div>
          }
        >
          <TablePdfViewer
            title="Sales Performance Report"
            filename="sales-performance-report.pdf"
            data={performancePrintRows(report.rows, report.footer_totals)}
            columns={performanceColumns}
            summarySections={[
              {
                title: "Applied Filters",
                inline: true,
                fields: [
                  { label: "Start Date", value: normalizeDate(applied?.start) },
                  { label: "End Date", value: normalizeDate(applied?.end) },
                  { label: "View", value: applied?.groupBy },
                  {
                    label: "Types",
                    value: (applied?.types || [])
                      .map((item) => item.label)
                      .join(", "),
                  },
                ],
              },
            ]}
          />
        </Suspense>
      ) : (
        <SalesPerformanceTable
          key={JSON.stringify(applied)}
          rows={report.rows}
          footerTotals={report.footer_totals}
          searched={searched}
          loading={loading}
          groupBy={applied?.groupBy || "total"}
          onReload={() => handleSearch(applied || filters)}
        />
      )}

      {/*<SalesPerformanceGraph graph={report.graph} />*/}

      <div className="mt-6 space-y-5">
        {transformedData?.map((item, index) => {
          return (
            <div key={index}>
              <PrintableView
                compact
                selectOption={selectOption}
                setSelectOption={setSelectOption}
                orientation={orientation}
                setOrientation={setOrientation}
              >
                <div>
                  <div className="hidden print:block">
                    <p className="text-gray-900 dark:text-gray-900">
                      Range: {report?.meta?.month_label}
                    </p>
                    <p className="pt-2 font-bold text-gray-900">Top Total: </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {formattedData.map((x, index) => (
                        <div
                          className="rounded-md bg-gray-200 px-3 py-2"
                          key={index}
                        >
                          <p className="text-xs font-semibold text-gray-900">
                            {x.name}:
                          </p>

                          <p className="text-sm font-semibold text-gray-900">
                            {x.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <h4 className="my-3 text-center text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-900">
                    {item.type} Performance Chart Board
                  </h4>

                  <div
                    className={clsx(
                      orientation === "landscape"
                        ? "grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-2 print:flex print:flex-col"
                        : "grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-2 print:flex print:flex-col",
                    )}
                  >
                    {/* PIE */}
                    {(selectOption === "all" || selectOption === "pie") && (
                      <div className="flex min-w-0 justify-center">
                        <PrintPieChart
                          key={`pie-${orientation}`} // add key with orientation
                          className={clsx(
                            orientation === "landscape"
                              ? "w-full max-w-[280px] print:max-w-[40rem]"
                              : "w-full max-w-[280px] print:max-w-[30rem]",
                          )}
                          title="Sales"
                          item={item}
                        />
                      </div>
                    )}

                    {/* BAR */}
                    {(selectOption === "all" || selectOption === "bar") && (
                      <div className="flex min-w-0 justify-center">
                        <PrintMultiBarChart
                          key={`bar-${orientation}`} // add key
                          className={clsx(
                            orientation === "landscape"
                              ? "w-full min-w-0 print:w-[60rem] [&>div]:h-[280px] print:[&>div]:h-[500px]"
                              : "w-full min-w-0 print:w-[50rem] [&>div]:h-[280px] print:[&>div]:h-[500px]",
                          )}
                          item={item}
                          isPrinting={true}
                        />
                      </div>
                    )}

                    {/* LINE */}
                    {(selectOption === "all" || selectOption === "line") && (
                      <div className="flex min-w-0 justify-center">
                        <PrintLineChart
                          key={`line-${orientation}`} // add key
                          className={clsx(
                            orientation === "landscape"
                              ? "w-full min-w-0 print:w-[60rem] [&>div]:h-[280px] print:[&>div]:h-[500px]"
                              : "w-full min-w-0 print:w-[50rem] [&>div]:h-[280px] print:[&>div]:h-[500px]",
                          )}
                          item={item}
                          isPrinting={true}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </PrintableView>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SalesPerformanceReportPage;
