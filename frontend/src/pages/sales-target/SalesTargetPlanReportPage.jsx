import WaveLoader from "@/components/ui/WaveLoader";
import AchievementTable from "./AchievementTable";
import { achievementColumns, achievementPrintRows } from "./achievementColumns";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  lazy,
  Suspense,
} from "react";

import { toast } from "react-toastify";

import {
  FiSearch,
  FiRefreshCw,
  FiPrinter,
  FiTarget,
  FiMapPin,
  FiUsers,
  FiTrendingUp,
} from "react-icons/fi";

import SalesTargetPlanService from "@/services/SalesTargetPlanService";
import ZoneService from "@/services/ZoneService";
import EmployeeService from "@/services/EmployeeService";

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));

const initialFilters = () => ({
  targetPlanId: "",
  zoneId: "",
  employeeId: "",
});

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.mergedData)) {
    return response.mergedData;
  }
  if (Array.isArray(response?.data?.data)) {
    return response.data.data;
  }
  if (Array.isArray(response?.data?.mergedData)) {
    return response.data.mergedData;
  }

  return [];
};

const itemId = (item, ...keys) => {
  for (const key of [...keys, "id"]) {
    if (item?.[key] !== undefined && item?.[key] !== null) {
      return item[key];
    }
  }

  return "";
};

const itemName = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key]) {
      return item[key];
    }
  }

  return "";
};

const numberValue = (value) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value, maximumFractionDigits = 2) =>
  numberValue(value).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });

const formatMonth = (month, year) => {
  if (!month || !year) return "-";

  const date = new Date(Number(year), Number(month) - 1, 1);

  return date.toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const formatDate = (value) => {
  if (!value) return "-";

  const parts = String(value).split("-");

  if (parts.length !== 3) return value;

  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

const getTargetPlanZoneNames = (plan, zones = []) => {
  const planZones =
    plan?.zones ??
    plan?.targetZones ??
    plan?.zoneTargets ??
    plan?.zoneIds ??
    [];

  const items = Array.isArray(planZones) ? planZones : [];

  const names = items.map((item) => {
    const zoneId =
      typeof item === "object"
        ? (item?.zoneId ?? item?.zone?.id ?? item?.id)
        : item;

    const directName =
      typeof item === "object" ? (item?.zoneName ?? item?.zone?.zoneName) : "";

    const matchedZone = zones.find(
      (zone) => String(zone?.id ?? zone?.zoneId) === String(zoneId),
    );

    return directName || matchedZone?.zoneName || matchedZone?.name || "";
  });

  if (!items.length && plan?.zoneId) {
    const matchedZone = zones.find(
      (zone) => String(zone?.id ?? zone?.zoneId) === String(plan.zoneId),
    );

    if (matchedZone) {
      names.push(matchedZone.zoneName ?? matchedZone.name);
    }
  }

  return [...new Set(names.filter(Boolean))].join(", ");
};

export default function SalesTargetPlanReportPage() {
  const service = useMemo(() => new SalesTargetPlanService(), []);

  const zoneService = useMemo(() => new ZoneService(), []);

  const employeeService = useMemo(() => new EmployeeService(), []);

  const [filters, setFilters] = useState(initialFilters);

  const [targetPlans, setTargetPlans] = useState([]);
  const [zones, setZones] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [report, setReport] = useState(null);
  const [printPreview, setPrintPreview] = useState(false);
  const [applied, setApplied] = useState(initialFilters);
  const sequence = useRef(0);

  const [dropdownLoading, setDropdownLoading] = useState(false);

  const [reportLoading, setReportLoading] = useState(false);

  /*
    |--------------------------------------------------------------------------
    | Load dropdown data
    |--------------------------------------------------------------------------
    */
  useEffect(() => {
    const loadDropdowns = async () => {
      setDropdownLoading(true);

      try {
        const [targetPlanResponse, zoneResponse, employeeResponse] =
          await Promise.all([
            service.getAll({
              page: 1,
              limit: 500,
            }),

            zoneService.getAll(),

            employeeService.getSalesEmpList(),
          ]);

        setTargetPlans(
          Array.isArray(targetPlanResponse?.data)
            ? targetPlanResponse.data
            : [],
        );

        setZones(getList(zoneResponse));
        setEmployees(getList(employeeResponse));
      } catch (error) {
        console.error(error);

        toast.error(
          error?.response?.data?.message ||
            "Failed to load report dropdown data.",
        );
      } finally {
        setDropdownLoading(false);
      }
    };

    loadDropdowns();
  }, [service, zoneService, employeeService]);

  /*
    |--------------------------------------------------------------------------
    | Zone-wise employee dropdown
    |--------------------------------------------------------------------------
    */
  const filteredEmployees = useMemo(() => {
    if (!filters.zoneId) {
      return employees;
    }

    return employees.filter(
      (employee) =>
        Number(itemId(employee, "zoneId", "employeeZoneId")) ===
        Number(filters.zoneId),
    );
  }, [employees, filters.zoneId]);

  const changeFilter = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,

      ...(key === "targetPlanId"
        ? {
            zoneId: "",
            employeeId: "",
          }
        : {}),

      ...(key === "zoneId"
        ? {
            employeeId: "",
          }
        : {}),
    }));
  };

  /*
    |--------------------------------------------------------------------------
    | Search report
    |--------------------------------------------------------------------------
    */
  const handleSearch = async (criteria = filters) => {
    const request = ++sequence.current;
    if (!criteria.targetPlanId) {
      toast.warning("Please select a Target Plan.");

      return;
    }

    setReportLoading(true);

    try {
      const response = await service.getAchievementReport({
        targetPlanId: criteria.targetPlanId,
        zoneId: criteria.zoneId,
        employeeId: criteria.employeeId,
      });

      if (request !== sequence.current) return;
      setApplied({ ...criteria });
      setPrintPreview(false);
      setReport(response?.data || null);

      if (!response?.data?.zones?.length) {
        toast.info("No target achievement data found.");
      }
    } catch (error) {
      if (request !== sequence.current) return;
      setReport(null);

      toast.error(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to load target achievement report.",
      );
    } finally {
      if (request === sequence.current) setReportLoading(false);
    }
  };

  /*
    |--------------------------------------------------------------------------
    | Reset report
    |--------------------------------------------------------------------------
    */
  const handleReset = () => {
    setFilters(initialFilters());
    sequence.current++;
    setReport(null);
    setPrintPreview(false);
    setApplied(initialFilters());
  };

  const handlePrint = () => {
    if (report?.plan?.id) setPrintPreview((value) => !value);
    else toast.warning("Search and load the report first.");
  };

  const plan = report?.plan || {};
  const reportZones = Array.isArray(report?.zones) ? report.zones : [];

  const grandTotal = report?.grandTotal || {};

  return (
    <div className="min-h-screen bg-slate-50 p-4 dark:bg-slate-950 md:p-6">
      <div className="report-container mx-auto max-w-[1800px]">
        {/* Page heading */}
        <div className="no-print mb-5 rounded-2xl bg-gradient-to-r from-indigo-700 to-purple-700 p-5 text-white shadow-lg">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/15 p-3">
              <FiTrendingUp className="text-2xl" />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                Sales Target Achievement Report
              </h1>

              <p className="mt-1 text-sm text-white/80">
                Zone → Employee → Target → Achievement
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="no-print mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SelectField
              label="Target Plan"
              value={filters.targetPlanId}
              disabled={dropdownLoading}
              options={[
                {
                  value: "",
                  label: "Select Target Plan",
                },

                // ...targetPlans.map((item) => ({
                //   value: item.id,

                //   label: `${item.targetCode || "-"} — ${
                //     item.targetName || "-"
                //   } — ${formatMonth(item.month, item.year)}`,
                // })),

                ...targetPlans.map((item) => {
                  const zoneNames = getTargetPlanZoneNames(item, zones);

                  return {
                    value: item.id,
                    label: [
                      item.targetCode || "-",
                      item.targetName || "-",
                      zoneNames,
                      formatMonth(item.month, item.year),
                    ]
                      .filter(Boolean)
                      .join(" — "),
                  };
                }),
              ]}
              onChange={(value) => changeFilter("targetPlanId", value)}
            />

            <SelectField
              label="Zone"
              value={filters.zoneId}
              disabled={dropdownLoading}
              options={[
                {
                  value: "",
                  label: "All Zones",
                },

                ...zones.map((item) => ({
                  value: itemId(item, "zoneId"),

                  label:
                    itemName(item, "zoneName", "name") ||
                    `Zone #${itemId(item, "zoneId")}`,
                })),
              ]}
              onChange={(value) => changeFilter("zoneId", value)}
            />

            <SelectField
              label="Employee"
              value={filters.employeeId}
              disabled={dropdownLoading}
              options={[
                {
                  value: "",
                  label: "All Employees",
                },

                ...filteredEmployees.map((item) => ({
                  value: itemId(item, "employeeId"),

                  label:
                    itemName(item, "employeeName", "name") ||
                    `Employee #${itemId(item, "employeeId")}`,
                })),
              ]}
              onChange={(value) => changeFilter("employeeId", value)}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSearch()}
              disabled={reportLoading}
              className="inline-flex h-9 min-w-28 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSearch />

              {reportLoading ? "Loading..." : "Search"}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={reportLoading}
              className="inline-flex h-9 min-w-28 items-center justify-center gap-2 rounded-lg bg-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-300 disabled:opacity-60 dark:bg-slate-700 dark:text-white"
            >
              <FiRefreshCw />
              Reset
            </button>

            <Renderer permissions={[permissions.salesTargetPlans.print]}>
              <button
                type="button"
                onClick={handlePrint}
                disabled={!report}
                className="ml-auto inline-flex h-9 min-w-28 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiPrinter />
                {printPreview ? "Close Print" : "Print Report"}
              </button>
            </Renderer>
          </div>
        </div>

        {reportLoading && !report ? (
          <div className="flex justify-center p-4">
            <WaveLoader label="Loading target achievement report" />
          </div>
        ) : !report ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center dark:border-slate-700 dark:bg-slate-900">
            <FiTarget className="mx-auto mb-3 text-4xl text-slate-400" />

            <h3 className="font-semibold text-slate-700 dark:text-slate-200">
              Select a Target Plan and click Search
            </h3>
          </div>
        ) : printPreview ? (
          <Renderer permissions={[permissions.salesTargetPlans.print]}>
            <Suspense
              fallback={
                <div className="flex justify-center p-4">
                  <WaveLoader label="Loading print preview" />
                </div>
              }
            >
              <TablePdfViewer
                title="Sales Target Achievement Report"
                filename="sales-target-achievement.pdf"
                data={achievementPrintRows(report)}
                columns={achievementColumns}
                summarySections={[
                  {
                    title: "Plan",
                    inline: true,
                    fields: [
                      { label: "Code", value: plan.targetCode },
                      { label: "Name", value: plan.targetName },
                      { label: "Company", value: plan.companyName },
                      { label: "From", value: plan.fromDate },
                      { label: "To", value: plan.toDate },
                      {
                        label: "Zone",
                        value:
                          zones.find(
                            (zone) =>
                              String(itemId(zone, "zoneId")) ===
                              String(applied.zoneId),
                          )?.zoneName || "All",
                      },
                      {
                        label: "Employee",
                        value:
                          employees.find(
                            (employee) =>
                              String(itemId(employee, "employeeId")) ===
                              String(applied.employeeId),
                          )?.employeeName || "All",
                      },
                    ],
                  },
                ]}
              />
            </Suspense>
          </Renderer>
        ) : (
          <div className="report-card overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
            {/* Print/report heading */}
            <div className="border-b border-slate-200 p-5 text-center dark:border-slate-700">
              <h1 className="text-xl font-bold">
                {plan.companyName || "Company"}
              </h1>

              <h2 className="mt-1 text-lg font-bold">
                Officer-wise Sales Target Achievement Report
              </h2>

              <p className="mt-1 text-sm">
                {plan.targetCode || "-"} — {plan.targetName || "-"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Period: {formatDate(plan.fromDate)} to {formatDate(plan.toDate)}
              </p>
            </div>

            {/* Summary cards */}
            <div className="no-print grid grid-cols-1 gap-3 border-b p-4 dark:border-slate-700 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                icon={<FiMapPin />}
                label="Total Zones"
                value={reportZones.length}
                color="indigo"
              />

              <SummaryCard
                icon={<FiUsers />}
                label="Total Employees"
                value={reportZones.reduce(
                  (total, zone) => total + (zone.employees?.length || 0),
                  0,
                )}
                color="blue"
              />

              <SummaryCard
                icon={<FiTarget />}
                label="Total Target"
                value={`${formatNumber(grandTotal.targetTon, 4)} Ton`}
                color="amber"
              />

              <SummaryCard
                icon={<FiTrendingUp />}
                label="Achievement"
                value={`${formatNumber(grandTotal.achievementTon, 4)} Ton`}
                color="emerald"
              />
            </div>

            <AchievementTable
              loading={reportLoading}
              key={JSON.stringify(applied)}
              report={report}
              onReload={() => handleSearch(applied)}
            />

            {/* Signature section */}
            <div className="mt-16 hidden grid-cols-5 gap-8 px-8 pb-8 text-center print:grid">
              {["Sr. Manager", "AGM", "AGM Accounts", "GM", "MD"].map(
                (label) => (
                  <div key={label}>
                    <div className="border-t border-slate-600 pt-2 text-xs font-semibold">
                      {label}
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SelectField({ label, value, options, onChange, disabled = false }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>

      <select
        value={value ?? ""}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
      >
        {options.map((option) => (
          <option key={`${label}-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SummaryCard({ icon, label, value, color }) {
  const colorClasses = {
    indigo:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",

    blue: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",

    amber:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",

    emerald:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  };

  return (
    <div
      className={`rounded-xl p-4 ${colorClasses[color] || colorClasses.indigo}`}
    >
      <div className="flex items-center gap-3">
        <div className="text-xl">{icon}</div>

        <div>
          <div className="text-xs font-semibold opacity-75">{label}</div>

          <div className="mt-1 text-lg font-bold">{value}</div>
        </div>
      </div>
    </div>
  );
}
