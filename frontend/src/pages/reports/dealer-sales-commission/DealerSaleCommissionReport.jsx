import WaveLoader from "@/components/ui/WaveLoader";
import React, { useMemo, useState, useEffect, lazy, Suspense } from "react";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import EmpSalesGroupService from "@/services/EmpSalesGroupService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import DealerService from "@/services/DealerService";
import DealerSaleCommissionSummary from "./components/DealerSaleCommissionSummary";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import CommissionTable from "./CommissionTable";
import { commissionColumns, commissionTotals } from "./commissionColumns";
import Icon from "@/components/ui/Icon";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
import { toast } from "react-toastify";
import CommissionDetailsModal from "./components/CommissionDetailsModal";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import CommissionProductCountModal from "./components/CommissionProductCountModal";
import DealerSaleProductDetailsModal from "./components/DealerSaleProductDetailsModal";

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
  const [printPreview, setPrintPreview] = useState(false);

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
    setPrintPreview(false);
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
        <div className="running-filter-border mb-4 rounded-xl border border-primary-500 p-4">
          <h6 className="mb-3 font-semibold">Dealer Sale Commission Report</h6>

          <form
            onSubmit={onSearch}
            className="grid grid-cols-1 items-end gap-3 md:grid-cols-5"
          >
            <div>
              <label htmlFor="commission-depot" className="mb-1 block text-sm">
                Depot
              </label>
              <ReactSelect
                inputId="commission-depot"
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
              <label htmlFor="commission-zone" className="mb-1 block text-sm">
                Zone
              </label>

              <ReactSelect
                inputId="commission-zone"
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
              <label htmlFor="commission-dealer" className="mb-1 block text-sm">
                Dealer
              </label>
              <ReactSelect
                inputId="commission-dealer"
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
              <label htmlFor="commission-start" className="mb-1 block text-sm">
                Start Date
              </label>
              <input
                id="commission-start"
                type="date"
                className="form-control w-full rounded border border-slate-700/60 px-3 py-2"
                value={filters.startDate}
                onChange={(e) => onChange("startDate", e.target.value)}
                disabled={loading}
              />
            </div>

            <div>
              <label htmlFor="commission-end" className="mb-1 block text-sm">
                End Date
              </label>
              <input
                id="commission-end"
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
                <Renderer permissions={[permissions.allDelSalesReport.print]}>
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
          <DealerSaleCommissionSummary
            totals={totals}
            rows={rows}
            dateRangeLabel={dateRangeLabel}
            loading={loading}
          />
        )}

        {printPreview ? (
          <Renderer permissions={[permissions.allDelSalesReport.print]}>
            <Suspense
              fallback={
                <div className="flex justify-center p-4">
                  <WaveLoader label="Loading print preview" />
                </div>
              }
            >
              <TablePdfViewer
                title="Dealer Sale Commission Report"
                filename="dealer-sale-commission.pdf"
                columns={commissionColumns}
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
                          getSelectedOptions(
                            sectors,
                            lastAppliedFilters.depotIds,
                          )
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
                    fields: commissionColumns.slice(1).flatMap((column) =>
                      column.fields.map((item) => ({
                        label: item.label,
                        value: item.value(commissionTotals(totals, rows)),
                      })),
                    ),
                  },
                ]}
              />
            </Suspense>
          </Renderer>
        ) : (
          <CommissionTable
            rows={rows}
            totals={totals}
            loading={loading}
            searched={hasSearched}
            onReload={onReload}
            onProductCount={openProductCountModal}
            onSaleDetails={openSaleDetailsModal}
          />
        )}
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
