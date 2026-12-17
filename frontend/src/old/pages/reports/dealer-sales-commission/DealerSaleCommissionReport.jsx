import React, { useMemo, useState, useEffect } from "react";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import EmpSalesGroupService from "@/services/EmpSalesGroupService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import DealerService from "@/services/DealerService.js";
import DealerSaleCommissionSummary from "./components/DealerSaleCommissionSummary";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout.js";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import CommissionDetailsModal from "./components/CommissionDetailsModal";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import CommissionProductCountModal from "./components/CommissionProductCountModal";
import { Calendar } from "lucide-react";
import DealerSaleProductDetailsModal from "./components/DealerSaleProductDetailsModal";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

//
const bagToTon = (bagQty) => {
  return (Number(bagQty || 0) * 50) / 1000;
};
//
const allOption = { label: "All", value: "all" };

const defaultFilters = {
  depotIds: [], // empty => All
  zoneId: "",
  dealerIds: [], // empty => All
  startDate: dayjs().startOf("month").format("YYYY-MM-DD"),
  endDate: dayjs().format("YYYY-MM-DD"),
  categoryId: 5,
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

  // employeeName-এর শেষে existing (emp-xxx) থাকলে remove
  return rawName.replace(/\s*\(emp-[^)]+\)\s*$/i, "").trim();
};

export default function DealerSaleCommissionReport() {
  const dispatch = useDispatch();
  const service = useMemo(() => new EmpSalesGroupService(), []);

  const [filters, setFilters] = useState(defaultFilters);
  const [lastAppliedFilters, setLastAppliedFilters] = useState(defaultFilters);

  const [loading, setLoading] = useState(false);
  const [metaLoading, setMetaLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [sectors, setSectors] = useState([allOption]);
  // const [dealers, setDealers] = useState([allOption]);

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

  const [syncing, setSyncing] = useState(false);

  const [resp, setResp] = useState({ filters: {}, totals: {}, data: [] });
  const [error, setError] = useState("");

  // ✅ modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDealer, setModalDealer] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");
  const [modalRows, setModalRows] = useState([]);
  const [modalTotals, setModalTotals] = useState({});
  const [modalAnchorEl, setModalAnchorEl] = useState(null); // ✅ anchor element

  const closeModal = () => {
    setModalOpen(false);
    setModalAnchorEl(null);
  };

  const openCTPriceModal = async (dealerRow, e) => {
    setModalAnchorEl(e?.currentTarget || null); // ✅ store clicked button
    setModalOpen(true);
    setModalDealer(dealerRow);
    setModalLoading(true);
    setModalError("");
    setModalRows([]);
    setModalTotals({});

    try {
      const f = hasSearched ? lastAppliedFilters : filters;

      const res = await service.getDealerSaleCommissionDetails({
        dealerId: dealerRow.dealerId,
        startDate: f.startDate,
        endDate: f.endDate,
        categoryId: 5,
        depotId: (f.depotIds || []).includes("all")
          ? ""
          : (f.depotIds || []).join(","),
      });

      setModalRows(Array.isArray(res?.data) ? res.data : []);
      setModalTotals(res?.totals || {});
    } catch (err) {
      setModalError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load details",
      );
    } finally {
      setModalLoading(false);
    }
  };

  const [productCountModalOpen, setProductCountModalOpen] = useState(false);
  const [productCountDealer, setProductCountDealer] = useState(null);
  const [productCountLoading, setProductCountLoading] = useState(false);
  const [productCountError, setProductCountError] = useState("");
  const [productCountRows, setProductCountRows] = useState([]);
  const [productCountTotals, setProductCountTotals] = useState({});
  const [productCountAnchorEl, setProductCountAnchorEl] = useState(null);

  const closeProductCountModal = () => {
    setProductCountModalOpen(false);
    setProductCountAnchorEl(null);
  };

  const openProductCountModal = async (dealerRow, e) => {
    setProductCountAnchorEl(e?.currentTarget || null);
    setProductCountModalOpen(true);
    setProductCountDealer(dealerRow);
    setProductCountLoading(true);
    setProductCountError("");
    setProductCountRows([]);
    setProductCountTotals({});

    try {
      const f = hasSearched ? lastAppliedFilters : filters;

      const res = await service.getDealerSaleCommissionDetails({
        dealerId: dealerRow.dealerId,
        startDate: f.startDate,
        endDate: f.endDate,
        categoryId: 5,
        depotId: (f.depotIds || []).includes("all")
          ? ""
          : (f.depotIds || []).join(","),
      });

      setProductCountRows(Array.isArray(res?.data) ? res.data : []);
      setProductCountTotals(res?.totals || {});
    } catch (err) {
      setProductCountError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load product count details",
      );
    } finally {
      setProductCountLoading(false);
    }
  };

  const onChange = (key, value) => setFilters((p) => ({ ...p, [key]: value }));

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // ✅ multi-select all logic
  const handleMultiSelectChange = (key, selected) => {
    const values = (selected || [])
      .map((x) => String(x?.value ?? "").trim())
      .filter(Boolean);

    if (!values.length) {
      onChange(key, []); // empty => All
      return;
    }

    if (values.includes("all")) {
      if (values.length === 1) onChange(key, ["all"]);
      else onChange(key, [...new Set(values.filter((v) => v !== "all"))]);
      return;
    }

    onChange(key, [...new Set(values)]);
  };

  // ✅ Load dropdown options
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setMetaLoading(true);

        const [secRes, deaRes] = await Promise.all([
          new SectorService().getSalesPointFilterList(),
          new DealerService().getFeedDealReport(),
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
        categoryId: 5,
      };

      const result = await service.getDealerSaleCommissionSummary(payload);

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
          "Failed to load dealer sale commission report",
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

  //
  const totalCommission = Number(totals?.commissionTotal || 0);
  //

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
      toast.info("সব dealer balance already synced.");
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

      const result = await service.syncFeedDealerBalances({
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
        result?.message || "Feed dealer balance synced successfully.",
      );
    } catch (error) {
      console.error("Feed balance sync error:", error);

      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "Feed dealer balance sync failed.",
      );
    } finally {
      setSyncing(false);
    }
  };

  const onReload = async () => {
    if (!hasSearched) return;
    await fetchReport(lastAppliedFilters || filters);
  };

  const dateRangeLabel = `${safeDate(lastAppliedFilters?.startDate)} to ${safeDate(
    lastAppliedFilters?.endDate,
  )}`;

  // react-select portal fix
  const portalFix = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  };

  const printUrl = useMemo(() => {
    const f = hasSearched ? lastAppliedFilters : filters;

    const params = new URLSearchParams();
    params.set("startDate", f.startDate || "");
    params.set("endDate", f.endDate || "");
    params.set("categoryId", String(f.categoryId || 5));

    const depot = (f.depotIds || []).join(",");
    const dealer = (f.dealerIds || []).join(",");
    params.set("depotId", depot);
    params.set("zoneId", f.zoneId || "");
    params.set("dealerId", dealer);

    return `/_print/old-all-sales-reports/dealer-sale-commission-print?${params.toString()}`;
  }, [hasSearched, lastAppliedFilters, filters]);
  ////

  const [saleDetailsOpen, setSaleDetailsOpen] = useState(false);
  const [saleDetailsDealer, setSaleDetailsDealer] = useState(null);
  const [saleDetailsLoading, setSaleDetailsLoading] = useState(false);
  const [saleDetailsError, setSaleDetailsError] = useState("");
  const [saleDetailsRows, setSaleDetailsRows] = useState([]);
  const [saleDetailsTotals, setSaleDetailsTotals] = useState({});

  const closeSaleDetailsModal = () => {
    setSaleDetailsOpen(false);
  };

  const openSaleDetailsModal = async (dealerRow) => {
    setSaleDetailsOpen(true);
    setSaleDetailsDealer(dealerRow);
    setSaleDetailsLoading(true);
    setSaleDetailsError("");
    setSaleDetailsRows([]);
    setSaleDetailsTotals({});

    try {
      const f = hasSearched ? lastAppliedFilters : filters;

      const result = await service.getDealerProductWiseSaleDetails({
        dealerId: dealerRow.dealerId,
        startDate: f.startDate,
        endDate: f.endDate,
        categoryId: f.categoryId || 5,
        depotId: (f.depotIds || []).includes("all")
          ? ""
          : (f.depotIds || []).join(","),
      });

      setSaleDetailsRows(Array.isArray(result?.data) ? result.data : []);

      setSaleDetailsTotals(result?.totals || {});
    } catch (err) {
      setSaleDetailsError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load product-wise sale details",
      );
    } finally {
      setSaleDetailsLoading(false);
    }
  };

  ////

  return (
    <>
      <div className="p-4">
        {/* Filter */}
        <div className="mb-4 rounded border border-slate-700/60 p-4">
          <h6 className="mb-3 font-semibold">Dealer Sale Commission Report</h6>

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
                {/* <button
                  type="button"
                  onClick={onReload}
                  disabled={loading || !hasSearched}
                  className="rounded border border-slate-600/60 px-4 py-2 disabled:opacity-60"
                  title="Reload table"
                >
                  {loading ? "Loading..." : "Load"}
                </button> */}
                <Renderer permissions={[permissions.allDelSalesReport.sync]}>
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
                      title="Print"
                    >
                      Print
                    </button>
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="rounded bg-emerald-600 px-4 py-2 opacity-60"
                    title="Press Search"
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
          <DealerSaleCommissionSummary
            totals={totals}
            rows={rows}
            dateRangeLabel={dateRangeLabel}
            loading={loading}
          />
        )}

        {/* Table */}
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
                <th className="border border-slate-700/60 px-2 py-2 text-center">
                  Load Point
                </th>
                <th className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                  Balance
                </th>
                <th className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  Qty(Ton)
                </th>
                <th className="w-[60px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  Qty(Bag)
                </th>
                <th className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  Commission
                </th>
                <th className="w-[55px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  MT
                </th>
                <th className="w-[55px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  YT
                </th>
                <th className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                  Remaining
                </th>
                <th className="border border-slate-700/60 px-2 py-2 text-right">
                  S Amount
                </th>
                <th className="border border-slate-700/60 px-2 py-2 text-right">
                  Payment
                </th>
                <th className="border border-slate-700/60 px-2 py-2 text-right">
                  Due Limit
                </th>
                <th className="border border-slate-700/60 px-2 py-2 text-right">
                  Due Amount
                </th>

                <th className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                  IC & PC
                </th>
                <th className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                  Sale Details
                </th>
                {/* <Renderer permissions={[permissions.allDelSalesReport.ctPrice]}>
                  <th className="w-[70px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                    CT Price
                  </th>
                </Renderer>
                <th className="w-[240px] min-w-[240px] border border-slate-700/60 px-2 py-2 text-left">
                  Company Wise Received
                </th> */}
              </tr>
            </thead>

            <tbody>
              {!hasSearched ? (
                <tr>
                  <td
                    className="border border-slate-700/60 px-2 py-6 text-center"
                    colSpan={16}
                  >
                    Search দিন, তারপর data show হবে।
                  </td>
                </tr>
              ) : !loading && rows.length === 0 ? (
                <tr>
                  <td
                    className="border border-slate-700/60 px-2 py-6 text-center"
                    colSpan={16}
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
                    <td className="border border-slate-700/60 px-2 py-2">
                      <div className="font-medium">{r.tradeName || "-"}</div>
                      <div className="font-medium">{r.dealerCode || "-"}</div>
                      {r.phone && (
                        <div className="mt-1 text-xs">Contact: {r.phone}</div>
                      )}

                      {Array.isArray(r.salesPersons) &&
                      r.salesPersons.length > 0 ? (
                        <div className="mt-2 space-y-1">
                          {/* <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-400">
                            SP
                          </div> */}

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

                      {/* <div className="text-xs">Due Limit: {r.dueLimit}</div> */}
                    </td>
                    <td className="border border-slate-700/60 px-2 py-2 text-center">
                      {r.loadPoint || "-"}
                    </td>

                    <td className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                      <div className="font-medium">
                        C: {nf(r.currentBalance)}
                      </div>
                      <div className="font-medium">
                        L:{" "}
                        {r.ledgerRunningBalance === null
                          ? "-"
                          : nf(r.ledgerRunningBalance)}
                      </div>
                    </td>
                    <td className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                      <div className="font-medium">
                        {nf(bagToTon(r.totalSaleQtyBag))}
                      </div>
                    </td>
                    <td className="w-[60px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                      <div className="font-medium">
                        {r.totalSaleQtyBag || "-"}
                      </div>
                    </td>
                    <td className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                      <div className="font-medium">
                        {" "}
                        {nf(r.commissionTotal)}
                      </div>
                    </td>
                    <td className="w-[55px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                      {nf(r.monthlyTargetQuantity)}
                    </td>

                    <td className="w-[55px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                      {nf(r.yearlyTargetQuantity)}
                    </td>
                    <td className="border border-slate-700/60 px-2 py-2 text-right font-medium">
                      {nf(
                        bagToTon(r.totalSaleQtyBag) -
                          Number(r.yearlyTargetQuantity || 0),
                      )}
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

                    <td className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                      <div className="flex flex-col items-center justify-center gap-1">
                        <div className="font-medium">
                          IC: {nf(r.incentiveCashBack)}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => openProductCountModal(r, e)}
                          className="font-semibold text-sky-300 underline-offset-2 hover:text-sky-200 hover:underline"
                          title="View Product Count Details"
                        >
                          PC: {r.productCount ?? 0}
                        </button>
                      </div>
                    </td>
                    <td className="border border-slate-700/60 px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => openSaleDetailsModal(r)}
                        className="font-semibold text-sky-300 underline-offset-2 hover:text-sky-200 hover:underline"
                        title="View Product-wise Sale Details"
                      >
                        View
                      </button>
                    </td>

                    {/* <Renderer
                      permissions={[permissions.allDelSalesReport.ctPrice]}
                    >
                      <td className="w-[70px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                        <button
                          type="button"
                          onClick={(e) => openCTPriceModal(r, e)} // ✅ anchor-based
                          className="font-semibold text-sky-300 underline-offset-2 hover:text-sky-200 hover:underline"
                          title="View Commission Details"
                        >
                          {nf(r.currentProductAmount)}
                        </button>
                      </td>
                    </Renderer>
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
                    </td> */}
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
                  <td className="border border-slate-700/60 px-2 py-2 text-center">
                    -
                  </td>
                  <td className="w-[100px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                    <div className="font-medium">
                      C: {nf(totals.currentBalance)}
                    </div>
                    <div className="font-medium">
                      L:{" "}
                      {totals.ledgerRunningBalance
                        ? nf(totals.ledgerRunningBalance)
                        : "-"}
                    </div>
                  </td>
                  <td className="w-[80px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                    {nf(bagToTon(totals.totalSaleQtyBag))}
                  </td>
                  <td className="w-[60px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                    {nf(totals.totalSaleQtyBag)}
                  </td>
                  <td className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-right">
                    {nf(totalCommission)}
                  </td>
                  <td className="border border-slate-700/60 px-2 py-2 text-right">
                    {nf(totals.monthlyTargetQuantity)}
                  </td>
                  <td className="border border-slate-700/60 px-2 py-2 text-right">
                    {nf(totals.yearlyTargetQuantity)}
                  </td>
                  <td className="border border-slate-700/60 px-2 py-2 text-right font-semibold">
                    {nf(
                      bagToTon(totals.totalSaleQtyBag) -
                        Number(totals.yearlyTargetQuantity || 0),
                    )}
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

                  <td className="w-[90px] whitespace-nowrap border border-slate-700/60 px-2 py-2 text-center">
                    <div className="flex flex-col items-center justify-center gap-1 font-semibold">
                      <div>IC: {nf(totals.incentiveCashBack)}</div>

                      <div>PC: {nf(totals.productCount)}</div>
                    </div>
                  </td>
                  <td className="border border-slate-700/60 px-2 py-2 text-center">
                    -
                  </td>
                  {/* <Renderer
                    permissions={[permissions.allDelSalesReport.ctPrice]}
                  >
                    <td className="border border-slate-700/60 px-2 py-2 text-right">
                      {nf(totals.currentProductAmount)}
                    </td>
                  </Renderer>
                  <td className="border border-slate-700/60 px-2 py-2">-</td> */}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* ✅ Portal modal */}
      <CommissionDetailsModal
        open={modalOpen}
        onClose={closeModal}
        dealer={modalDealer}
        loading={modalLoading}
        error={modalError}
        rows={modalRows}
        totals={modalTotals}
        anchorEl={modalAnchorEl}
      />

      <CommissionProductCountModal
        open={productCountModalOpen}
        onClose={closeProductCountModal}
        dealer={productCountDealer}
        loading={productCountLoading}
        error={productCountError}
        rows={productCountRows}
        totals={productCountTotals}
        anchorEl={productCountAnchorEl}
      />

      <DealerSaleProductDetailsModal
        open={saleDetailsOpen}
        onClose={closeSaleDetailsModal}
        dealer={saleDetailsDealer}
        loading={saleDetailsLoading}
        error={saleDetailsError}
        rows={saleDetailsRows}
        totals={saleDetailsTotals}
      />
    </>
  );
}
