import WaveLoader from "@/components/ui/WaveLoader";
import React, { useMemo, useState, useEffect, lazy, Suspense } from "react";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import EmpSalesGroupService from "@/services/EmpSalesGroupService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import DealerService from "@/services/DealerService";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import DealerReportTable from "./DealerReportTable";
import {
  reportColumns,
  totalFields,
  reportTotal,
  number,
} from "./reportColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
import { toast } from "react-toastify";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Icon from "@/components/ui/Icon";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

const allOption = { label: "All", value: "all" };

const defaultFilters = {
  depotIds: [],
  zoneId: "",
  dealerIds: [],
  startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
};

const toList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  return [];
};

const getSelectedOptions = (options, ids = []) => {
  if (!Array.isArray(ids) || ids.length === 0) return [];
  if (ids.includes("all")) return [allOption];

  const idSet = new Set(ids.map(String));
  return options.filter((o) => idSet.has(String(o.value)));
};

const safeDate = (d) => {
  const x = dayjs(d);
  return x.isValid() ? x.format("DD-MM-YYYY") : "-";
};

const metricColors = {
  blue: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
  cyan: "border-cyan-200 bg-cyan-50 text-cyan-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-cyan-300",
  violet:
    "border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300",
  amber:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  rose: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  emerald:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
};
const MetricCard = ({ label, value, color = "blue" }) => {
  return (
    <div className={`rounded-lg border p-2.5 shadow-sm ${metricColors[color]}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-medium uppercase tracking-wide">
            {label}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-semibold leading-5">
            {nf(value)}
          </div>
        </div>
        <div className="mt-0.5 h-2 w-2 flex-none rounded-full bg-current opacity-70" />
      </div>
    </div>
  );
};

const CullBirdDealerSaleSummary = ({
  totals = {},
  rows = [],
  dateRangeLabel = "",
  loading = false,
}) => {
  const dueLimitTotal = useMemo(() => {
    const fromApi = Number(totals?.dueLimitTotal || 0);
    if (fromApi) return fromApi;

    return rows.reduce(
      (s, r) => s + Number(r?.dueLimit ?? r?.due_limit ?? 0),
      0,
    );
  }, [totals, rows]);

  return (
    <div className="mb-3 rounded-xl border border-slate-700/60 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[11px]">
            Date Range: <span className="font-bold">{dateRangeLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px]"></div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
        <MetricCard label="Balance" value={totals?.currentBalance} />
        <MetricCard
          label="Sale Qty (KG)"
          value={totals?.totalSaleQty}
          color="cyan"
        />
        <MetricCard
          label="Sale Qty (PCS)"
          value={totals?.totalSalePcs}
          color="cyan"
        />
        <MetricCard
          label="Sale Amount"
          value={totals?.totalSaleAmount}
          color="violet"
        />
        <MetricCard label="Due Limit" value={dueLimitTotal} color="amber" />
        <MetricCard label="Due Amount" value={totals?.dueAmount} color="rose" />
        <MetricCard
          label="Received Total"
          value={totals?.companyWiseReceivedTotal}
          color="emerald"
        />
      </div>
    </div>
  );
};

export default function CullBirdDealerSaleReport() {
  const dispatch = useDispatch();
  const service = useMemo(() => new EmpSalesGroupService(), []);

  const [filters, setFilters] = useState(defaultFilters);
  const [lastAppliedFilters, setLastAppliedFilters] = useState(defaultFilters);

  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const [sectors, setSectors] = useState([allOption]);
  //const [dealers, setDealers] = useState([allOption]);

  const [zones, setZones] = useState([allOption]);
  const [allDealers, setAllDealers] = useState([]);
  const dealers = useMemo(() => {
    const zoneId = String(filters.zoneId || "");

    return [
      allOption,
      ...allDealers.filter(
        (dealer) => !zoneId || String(dealer.zoneId) === zoneId,
      ),
    ];
  }, [allDealers, filters.zoneId]);

  const [resp, setResp] = useState({ filters: {}, totals: {}, data: [] });
  const [error, setError] = useState("");
  const [printPreview, setPrintPreview] = useState(false);

  const onChange = (key, value) => setFilters((p) => ({ ...p, [key]: value }));

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  const handleMultiSelectChange = (key, selected) => {
    const values = (selected || [])
      .map((x) => String(x?.value ?? "").trim())
      .filter(Boolean);

    if (!values.length) {
      onChange(key, []);
      return;
    }

    if (values.includes("all")) {
      if (values.length === 1) onChange(key, ["all"]);
      else onChange(key, [...new Set(values.filter((v) => v !== "all"))]);
      return;
    }

    onChange(key, [...new Set(values)]);
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setMetaLoading(true);

        const [secRes, deaRes] = await Promise.all([
          new SectorService().getSalesPointFilterList(),
          new DealerService().getLiveBirdDealList(3),
        ]);

        if (!mounted) return;

        const sec = toList(secRes);
        const dea = toList(deaRes);

        setSectors([
          allOption,
          ...sec.map((s) => ({
            label: sectorLabel(s, `Sector-${s?.id}`),
            value: String(s?.id),
          })),
        ]);

        // setDealers([
        //   allOption,
        //   ...dea.map((d) => ({
        //     label: `${d?.tradeName || "Unknown"} (${d?.dealerCode || "-"})`,
        //     value: String(d?.id),
        //   })),
        // ]);
        const zoneMap = new Map();

        const dealerOptions = dea.map((d) => {
          const zoneId = String(d?.zone?.id ?? d?.zoneId ?? "");

          const zoneName = String(
            d?.zone?.zoneName ?? d?.zone?.name ?? "",
          ).trim();

          if (zoneId) {
            zoneMap.set(zoneId, {
              label: zoneName || `Zone-${zoneId}`,
              value: zoneId,
            });
          }

          const tradeName = d?.tradeName || "Unknown";

          const dealerCode = d?.dealerCode || "-";

          return {
            label: zoneName
              ? `${tradeName} - ${zoneName} (${dealerCode})`
              : `${tradeName} (${dealerCode})`,

            value: String(d?.id),
            zoneId,
            zoneName,
          };
        });

        setZones([allOption, ...Array.from(zoneMap.values())]);

        setAllDealers(dealerOptions);
      } catch (err) {
        console.error("Failed to load filter options:", err);
      } finally {
        if (mounted) setMetaLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const handleZoneChange = (selectedOption) => {
    const zoneId =
      selectedOption?.value && selectedOption.value !== "all"
        ? String(selectedOption.value)
        : "";

    setFilters((prev) => ({
      ...prev,
      zoneId,
      dealerIds: [],
    }));
  };

  const fetchReport = async (customFilters = filters) => {
    setLoading(true);
    setPrintPreview(false);
    setError("");

    try {
      const payload = {
        depotId: customFilters.depotIds,
        zoneId: customFilters.zoneId,
        dealerId: customFilters.dealerIds,
        startDate: customFilters.startDate,
        endDate: customFilters.endDate,
      };

      const result = await service.getCullBirdDealerSaleSummary(payload);

      setResp({
        filters: result?.filters || {},
        totals: result?.totals || {},
        data: Array.isArray(result?.data) ? result.data : [],
      });

      setLastAppliedFilters(customFilters);
      setHasSearched(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load cull bird dealer sale report",
      );
      setResp({ filters: {}, totals: {}, data: [] });
      setHasSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const onSearch = async (e) => {
    e.preventDefault();

    if (
      filters.startDate &&
      filters.endDate &&
      filters.startDate > filters.endDate
    ) {
      setError("Start Date cannot be greater than End Date.");
      return;
    }

    await fetchReport(filters);
  };

  const onReset = () => {
    setFilters(defaultFilters);
    setLastAppliedFilters(defaultFilters);
    setResp({ filters: {}, totals: {}, data: [] });
    setError("");
    setHasSearched(false);
    setPrintPreview(false);
  };

  const totals = resp?.totals || {};
  const rows = resp?.data || [];

  const mismatchedRows = useMemo(() => {
    return rows.filter((row) => {
      if (
        !row.chartOfHeadId ||
        row.ledgerRunningBalance === null ||
        row.ledgerRunningBalance === undefined
      ) {
        return false;
      }

      return (
        Math.abs(
          Number(row.currentBalance || 0) - Number(row.ledgerRunningBalance),
        ) >= 0.01
      );
    });
  }, [rows]);

  const onSyncBalances = async () => {
    if (!mismatchedRows.length) {
      toast.info("সব cull bird dealer balance already synced.");
      return;
    }

    if (lastAppliedFilters.endDate !== dayjs().format("YYYY-MM-DD")) {
      toast.warning("Sync করার জন্য End Date আজকের date হতে হবে.");
      return;
    }

    const confirmed = window.confirm(
      `${mismatchedRows.length} dealer-এর balance sync হবে। আপনি কি নিশ্চিত?`,
    );

    if (!confirmed) return;

    try {
      setSyncing(true);

      const result = await service.syncCullBirdDealerBalances({
        endDate: lastAppliedFilters.endDate,

        items: mismatchedRows.map((row) => ({
          chartOfHeadId: row.chartOfHeadId,
          ledgerRunningBalance: row.ledgerRunningBalance,
        })),
      });

      await fetchReport({
        ...lastAppliedFilters,
      });

      toast.success(
        result?.message || "Cull Bird dealer balance synced successfully.",
      );
    } catch (error) {
      console.error("Cull Bird balance sync error:", error);

      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Cull Bird dealer balance sync failed.",
      );
    } finally {
      setSyncing(false);
    }
  };

  const dateRangeLabel = `${safeDate(lastAppliedFilters?.startDate)} to ${safeDate(
    lastAppliedFilters?.endDate,
  )}`;

  const portalFix = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  };

  return (
    <div className="p-4">
      <div className="running-filter-border mb-4 rounded-xl border border-primary-500 p-4">
        <h6 className="mb-3 font-semibold">Cull Bird Dealer Sale Report</h6>

        <form
          onSubmit={onSearch}
          className="grid grid-cols-1 items-end gap-3 md:grid-cols-5"
        >
          <div>
            <label
              htmlFor="cull-bird-report-depot"
              className="mb-1 block text-sm"
            >
              Depot
            </label>
            <ReactSelect
              inputId="cull-bird-report-depot"
              isMulti
              isSearchable
              isClearable
              closeMenuOnSelect={false}
              options={sectors}
              value={getSelectedOptions(sectors, filters.depotIds)}
              onChange={(selected) =>
                handleMultiSelectChange("depotIds", selected)
              }
              isDisabled={metaLoading || loading}
              placeholder="All Depot"
              noOptionsMessage={() => "No depot found"}
              menuPortalTarget={document.body}
              styles={portalFix}
              className="react-select"
              classNamePrefix="select"
            />
          </div>
          <div>
            <label
              htmlFor="cull-bird-report-zone"
              className="mb-1 block text-sm"
            >
              Zone
            </label>

            <ReactSelect
              inputId="cull-bird-report-zone"
              isSearchable
              isClearable
              options={zones}
              value={
                zones.find(
                  (zone) => String(zone.value) === String(filters.zoneId),
                ) || allOption
              }
              onChange={handleZoneChange}
              isDisabled={metaLoading || loading}
              placeholder="All Zone"
              noOptionsMessage={() => "No zone found"}
              menuPortalTarget={document.body}
              styles={portalFix}
              className="react-select"
              classNamePrefix="select"
            />
          </div>
          <div>
            <label
              htmlFor="cull-bird-report-dealer"
              className="mb-1 block text-sm"
            >
              Dealer
            </label>
            <ReactSelect
              inputId="cull-bird-report-dealer"
              isMulti
              isSearchable
              isClearable
              closeMenuOnSelect={false}
              options={dealers}
              value={getSelectedOptions(dealers, filters.dealerIds)}
              onChange={(selected) =>
                handleMultiSelectChange("dealerIds", selected)
              }
              isDisabled={metaLoading || loading}
              placeholder="All Dealer"
              noOptionsMessage={() => "No dealer found"}
              menuPortalTarget={document.body}
              styles={portalFix}
              className="react-select"
              classNamePrefix="select"
            />
          </div>

          <div>
            <label
              htmlFor="cull-bird-report-start"
              className="mb-1 block text-sm"
            >
              Start Date
            </label>
            <input
              id="cull-bird-report-start"
              type="date"
              className="form-control w-full rounded border border-slate-700/60 px-3 py-2"
              value={filters.startDate}
              onChange={(e) => onChange("startDate", e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <label
              htmlFor="cull-bird-report-end"
              className="mb-1 block text-sm"
            >
              End Date
            </label>
            <input
              id="cull-bird-report-end"
              type="date"
              className="form-control w-full rounded border border-slate-700/60 px-3 py-2"
              value={filters.endDate}
              onChange={(e) => onChange("endDate", e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-5">
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-gradient-to-br from-purple-600 to-blue-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {loading ? "Searching..." : "Search"}
              </button>

              <button
                type="button"
                onClick={onReset}
                disabled={loading}
                className="rounded-xl bg-gradient-to-r from-purple-500 to-purple-700 px-4 py-2 text-sm font-semibold text-white"
              >
                Reset
              </button>
            </div>

            <div className="ml-auto flex flex-wrap gap-2">
              <Renderer permissions={[permissions.allCbDelSalesReport.sync]}>
                <button
                  type="button"
                  onClick={onSyncBalances}
                  disabled={
                    loading ||
                    syncing ||
                    !hasSearched ||
                    mismatchedRows.length === 0
                  }
                  className="rounded bg-amber-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {syncing
                    ? "Syncing..."
                    : mismatchedRows.length > 0
                      ? `Sync Balance (${mismatchedRows.length})`
                      : "Balance Synced"}
                </button>
              </Renderer>

              <Renderer permissions={[permissions.allCbDelSalesReport.print]}>
                <button
                  type="button"
                  disabled={
                    !hasSearched || loading || Boolean(error) || !rows.length
                  }
                  onClick={() => setPrintPreview((value) => !value)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  <Icon
                    icon={
                      printPreview ? "heroicons:x-mark" : "heroicons:printer"
                    }
                  />
                  {printPreview ? "Close Print" : "Print Report"}
                </button>
              </Renderer>
            </div>
          </div>
        </form>

        {error ? (
          <div className="mt-3 rounded border border-red-300 bg-red-50 p-3 text-red-700">
            {error}
          </div>
        ) : null}
      </div>

      {hasSearched && (
        <CullBirdDealerSaleSummary
          totals={totals}
          rows={rows}
          dateRangeLabel={dateRangeLabel}
          loading={loading}
        />
      )}

      {printPreview ? (
        <Renderer permissions={[permissions.allCbDelSalesReport.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Cull Bird Dealer Sale Report"
              filename="cull-bird-dealer-sale-report.pdf"
              columns={reportColumns}
              data={rows}
              summarySections={[
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    { label: "Date Range", value: dateRangeLabel },
                    {
                      label: "Depot",
                      value:
                        getSelectedOptions(sectors, lastAppliedFilters.depotIds)
                          .map((item) => item.label)
                          .join(", ") || "All",
                    },
                    {
                      label: "Zone",
                      value:
                        zones.find(
                          (item) =>
                            String(item.value) ===
                            String(lastAppliedFilters.zoneId),
                        )?.label || "All",
                    },
                    {
                      label: "Dealer",
                      value:
                        getSelectedOptions(
                          [allOption, ...allDealers],
                          lastAppliedFilters.dealerIds,
                        )
                          .map((item) => item.label)
                          .join(", ") || "All",
                    },
                  ],
                },
                {
                  title: "Report Totals",
                  inline: true,
                  fields: totalFields.map(([key, label]) => ({
                    label,
                    value: number(reportTotal(totals, rows, key)),
                  })),
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <DealerReportTable
          rows={rows}
          totals={totals}
          loading={loading}
          searched={hasSearched}
          onReload={
            hasSearched ? () => fetchReport(lastAppliedFilters) : undefined
          }
        />
      )}
    </div>
  );
}
