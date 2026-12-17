import React, { useMemo, useState, useEffect } from "react";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import EmpSalesGroupService from "@/services/EmpSalesGroupService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import DealerService from "@/services/DealerService.js";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout.js";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";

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

const formatSalesPerson = (person) => {
  const rawName = String(person?.employeeName || "").trim();

  if (!rawName) return "-";

  return rawName.replace(/\s*\(emp-[^)]+\)\s*$/i, "").trim();
};

const MetricCard = ({ label, value }) => {
  return (
    <div className="group rounded-lg border border-slate-700/50 p-2.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-medium uppercase tracking-wide">
            {label}
          </div>
          <div className="mt-0.5 truncate text-[13px] font-semibold leading-5">
            {nf(value)}
          </div>
        </div>
        <div className="mt-0.5 h-2 w-2 flex-none rounded-full bg-slate-600/60 group-hover:bg-slate-400/70" />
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

        <div className="flex items-center gap-2 text-[11px]">
          {loading ? (
            <span className="rounded-full border border-slate-700/60 px-2 py-0.5 text-[10px]">
              Loading...
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
        <MetricCard label="Balance" value={totals?.currentBalance} />
        <MetricCard label="Sale Qty (KG)" value={totals?.totalSaleQty} />
        <MetricCard label="Sale Qty (PCS)" value={totals?.totalSalePcs} />
        <MetricCard label="Sale Amount" value={totals?.totalSaleAmount} />
        <MetricCard label="Due Limit" value={dueLimitTotal} />
        <MetricCard label="Due Amount" value={totals?.dueAmount} />
        <MetricCard
          label="Received Total"
          value={totals?.companyWiseReceivedTotal}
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

        // const dealerOptions = dea.map((d) => {
        //   const zoneId = String(d?.zone?.id ?? d?.zoneId ?? "");
        //   const zoneName =
        //     d?.zone?.zoneName || d?.zone?.name || `Zone-${zoneId}`;

        //   if (zoneId) {
        //     zoneMap.set(zoneId, {
        //       label: zoneName,
        //       value: zoneId,
        //     });
        //   }

        //   return {
        //     label: `${d?.tradeName || "Unknown"} (${d?.dealerCode || "-"})`,
        //     value: String(d?.id),
        //     zoneId,
        //   };
        // });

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

  const printUrl = useMemo(() => {
    const f = hasSearched ? lastAppliedFilters : filters;

    const params = new URLSearchParams();
    params.set("startDate", f.startDate || "");
    params.set("endDate", f.endDate || "");

    const depot = (f.depotIds || []).join(",");
    const dealer = (f.dealerIds || []).join(",");

    params.set("depotId", depot);
    params.set("zoneId", f.zoneId || "");
    params.set("dealerId", dealer);

    return `/_print/old-all-sales-reports/cull-bird-dealer-sale-report-print?${params.toString()}`;
  }, [hasSearched, lastAppliedFilters, filters]);

  return (
    <div className="p-4">
      <div className="mb-4 rounded border border-slate-700/60 p-4">
        <h6 className="mb-3 font-semibold">Cull Bird Dealer Sale Report</h6>

        <form
          onSubmit={onSearch}
          className="grid grid-cols-1 items-end gap-3 md:grid-cols-5"
        >
          <div>
            <label className="mb-1 block text-sm">Depot</label>
            <ReactSelect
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
            <label className="mb-1 block text-sm">Zone</label>

            <ReactSelect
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
            <label className="mb-1 block text-sm">Dealer</label>
            <ReactSelect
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
            <label className="mb-1 block text-sm">Start Date</label>
            <input
              type="date"
              className="form-control w-full rounded border border-slate-700/60 px-3 py-2"
              value={filters.startDate}
              onChange={(e) => onChange("startDate", e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm">End Date</label>
            <input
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
                className="rounded bg-blue-600 px-4 py-2 disabled:opacity-60"
              >
                {loading ? "Searching..." : "Search"}
              </button>

              <button
                type="button"
                onClick={onReset}
                disabled={loading}
                className="rounded border border-slate-600/60 px-4 py-2"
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
              {hasSearched ? (
                <Link to={printUrl} target="_blank" rel="noopener noreferrer">
                  <button
                    type="button"
                    disabled={loading}
                    className="rounded bg-emerald-600 px-4 py-2 disabled:opacity-60"
                  >
                    Print
                  </button>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  className="rounded bg-emerald-600 px-4 py-2 opacity-60"
                >
                  Print
                </button>
              )}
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

      {/* <div className="overflow-auto rounded border border-slate-700/60 p-2">
        <table className="min-w-full border-collapse text-sm"> */}
           <div className="max-h-[calc(100vh-180px)] overflow-auto rounded border border-slate-700/60">
  <table className="min-w-full border-separate border-spacing-0 text-sm">
    <thead className="sticky top-0 z-30 bg-slate-100 shadow-sm dark:bg-slate-800">
            <tr className="bg-slate-100 dark:bg-slate-800">
              <th className="w-[50px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                SN
              </th>
              <th className="border border-slate-700/60 px-2 py-2 text-left">
                Dealer
              </th>
              <th className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                Balance
              </th>
              <th className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                S Qty (KG)
              </th>
              <th className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                S Qty (PCS)
              </th>
              <th className="border border-slate-700/60 px-2 py-2 text-right">
                S Amount
              </th>
              <th className="border border-slate-700/60 px-2 py-2 text-right">
                PR Total
              </th>
              <th className="border border-slate-700/60 px-2 py-2 text-right">
                Due Limit
              </th>
              <th className="border border-slate-700/60 px-2 py-2 text-right">
                Due Amount
              </th>
              <th className="w-[240px] min-w-[240px] border border-slate-700/60 px-2 py-2 text-left">
                Company Wise Received
              </th>
            </tr>
          </thead>

          <tbody>
            {!hasSearched ? (
              <tr>
                <td
                  className="border border-slate-700/60 px-2 py-6 text-center"
                  colSpan={9}
                >
                  Search দিন, তারপর data show হবে।
                </td>
              </tr>
            ) : !loading && rows.length === 0 ? (
              <tr>
                <td
                  className="border border-slate-700/60 px-2 py-6 text-center"
                  colSpan={9}
                >
                  No data found
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={`${r.dealerId || "dealer"}-${idx}`}>
                  <td className="w-[50px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center font-medium">
                    {idx + 1}
                  </td>
                  {/* <td className="border border-slate-700/60 px-2 py-2">
                    <div className="font-medium">{r.tradeName || "-"}</div>
                  </td> */}
                  <td className="border border-slate-700/60 px-2 py-2">
                    <div className="font-medium">{r.tradeName || "-"}</div>

                    {Array.isArray(r.salesPersons) &&
                    r.salesPersons.length > 0 ? (
                      <div className="mt-2 space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-400">
                          Sales Person
                        </div>

                        <div className="flex flex-col gap-1">
                          {r.salesPersons.map((person, index) => (
                            <div
                              key={`${person?.employeeId || "emp"}-${index}`}
                              className="w-fit rounded-md border border-slate-600/60 bg-slate-800/70 px-2 py-1 text-xs font-semibold text-slate-100"
                            >
                              {formatSalesPerson(person)}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </td>

                  <td className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                    <div className="font-medium">C: {nf(r.currentBalance)}</div>
                    <div className="font-medium">
                      L:{" "}
                      {r.ledgerRunningBalance === null
                        ? "-"
                        : nf(r.ledgerRunningBalance)}
                    </div>
                  </td>

                  <td className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                    {nf(r.totalSaleQty)}
                  </td>

                  <td className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                    {nf(r.totalSalePcs)}
                  </td>

                  <td className="border border-slate-700/60 px-2 py-2 text-right">
                    {nf(r.totalSaleAmount)}
                  </td>

                  <td className="border border-slate-700/60 px-2 py-2 text-right">
                    {nf(r.companyWiseReceivedTotal)}
                  </td>

                  <td className="border border-slate-700/60 px-2 py-2 text-right">
                    {nf(r.dueLimit)}
                  </td>

                  <td className="border border-slate-700/60 px-2 py-2 text-right">
                    {nf(r.dueAmount)}
                  </td>

                  <td className="w-[240px] min-w-[240px] border border-slate-700/60 px-2 py-2">
                    {(r.companyWiseReceived || []).length ? (
                      <ul className="list-disc pl-4 text-xs">
                        {r.companyWiseReceived.map((c, i) => (
                          <li key={i}>
                            {c.companyName} : {nf(c.amount)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-slate-500">-</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>

          {hasSearched && rows.length > 0 && (
            <tfoot>
              <tr className="bg-slate-900/40 font-semibold">
                <td className="border border-slate-700/60 px-2 py-2 text-center">
                  -
                </td>
                <td className="border border-slate-700/60 px-2 py-2 text-right">
                  TOTAL
                </td>
                <td className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                  <div className="font-medium">
                    C: {nf(totals.currentBalance)}
                  </div>
                  <div className="font-medium">
                    L:{" "}
                    {totals.ledgerRunningBalance === null ||
                    totals.ledgerRunningBalance === undefined
                      ? "-"
                      : nf(totals.ledgerRunningBalance)}
                  </div>
                </td>

                <td className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  {nf(totals.totalSaleQty)}
                </td>

                <td className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  {nf(totals.totalSalePcs)}
                </td>

                <td className="border border-slate-700/60 px-2 py-2 text-right">
                  {nf(totals.totalSaleAmount)}
                </td>

                <td className="border border-slate-700/60 px-2 py-2 text-right">
                  {nf(totals.companyWiseReceivedTotal)}
                </td>

                <td className="border border-slate-700/60 px-2 py-2 text-right">
                  {nf(totals.dueLimitTotal)}
                </td>

                <td className="border border-slate-700/60 px-2 py-2 text-right">
                  {nf(totals.dueAmount)}
                </td>

                <td className="border border-slate-700/60 px-2 py-2">-</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
