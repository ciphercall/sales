import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import FeedZoneWiseReportService from "@/services/FeedZoneWiseReportService";
import { useNavigate } from "react-router-dom";

const service = new FeedZoneWiseReportService();

const TAKA = "৳";

const num = (value) => Number(value || 0);

const fmt = (value, decimals = 2) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  if (!Number.isFinite(number)) return "—";

  return number.toLocaleString("en-BD", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

const money = (value) =>
  value === null || value === undefined ? "—" : `${TAKA}${fmt(value)}`;

// Display 0% when no yearly target exists; backend result remains unchanged.
const percent = (value) => `${fmt(value ?? 0)}%`;

const achievementColor = (value) => {
  const n = Number(value ?? 0);
  if (n >= 100) return "text-emerald-600 dark:text-emerald-400";
  if (n >= 80) return "text-blue-600 dark:text-blue-400";
  if (n >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
};

const achievementCell = (key, value, kind) => (
  <span
    className={
      key === "achievementPercent" ? `font-bold ${achievementColor(value)}` : ""
    }
  >
    {formatColumn(key, value, kind)}
  </span>
);

const dateYmd = (date) => {
  const d = new Date(date);

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const initialDates = () => {
  const today = new Date();

  return {
    startDate: dateYmd(new Date(today.getFullYear(), today.getMonth(), 1)),
    endDate: dateYmd(today),
  };
};

const defaultFilters = () => ({
  ...initialDates(),
  zoneId: "all",
  dealerId: "all",
});

/*
|--------------------------------------------------------------------------
| Dealer Sales Validation
|--------------------------------------------------------------------------
| Only dealers having sales in selected period
*/

const hasSales = (dealer) => {
  const qtyKg = num(dealer.totalSaleQtyKg);
  const qtyBag = num(dealer.totalSaleQtyBag);
  const amount = num(dealer.totalSaleAmount);

  return qtyKg > 0 || qtyBag > 0 || amount > 0;
};

/*
|--------------------------------------------------------------------------
| Report Columns
|--------------------------------------------------------------------------
*/

const COLUMNS = [
  ["totalSaleQtyTon", "Sale (Ton)", "qty"],
  ["totalSaleQtyBag", "Sale (Bag)", "qty"],
  ["totalSaleAmount", "Sale Amount", "money"],

  ["monthlyTargetQuantity", "Monthly Target", "qty"],
  ["yearlyTargetQuantity", "Yearly Target", "qty"],
  ["periodTargetQuantity", "Target", "qty"],
  ["achievementPercent", "Achievement", "percent"],
  ["remainingTargetQuantity", "Remaining", "qty"],

  ["averageSalePricePerBag", "Avg Price/Bag", "money"],
  ["averageSalePricePerKg", "Avg Price/KG", "money"],

  ["companyWiseReceivedTotal", "Received", "money"],
  ["dueAmount", "Period Due", "money"],
  ["dueLimit", "Due Limit", "money"],

  ["commissionTotal", "Commission", "money"],
  ["commissionCredit", "Comm. Credit", "money"],
  ["commissionDebit", "Comm. Debit", "money"],

  ["incentiveCashBack", "Cashback", "money"],
  ["currentProductAmount", "CT Amount", "money"],

  ["currentBalance", "Current Balance", "money"],
  ["ledgerRunningBalance", "Ledger Balance", "money"],
];

const DEFAULT_VISIBLE = [
  "totalSaleQtyTon",
  "totalSaleQtyBag",
  "totalSaleAmount",
  "periodTargetQuantity",
  "achievementPercent",
  "remainingTargetQuantity",
  "averageSalePricePerBag",
  "companyWiseReceivedTotal",
  "dueAmount",
  "commissionTotal",
  "ledgerRunningBalance",
];

const formatColumn = (key, value, kind) => {
  if (kind === "percent") return percent(value);

  if (kind === "money") return money(value);

  return fmt(value, key === "totalSaleQtyTon" ? 3 : 2);
};

const cardClass =
  "rounded-lg border border-slate-200 bg-white p-3 shadow-sm " +
  "dark:border-slate-700 dark:bg-slate-900";

const buttonClass =
  "rounded-md border border-slate-300 px-3 py-2 text-xs " +
  "font-medium hover:bg-slate-100 disabled:opacity-50 " +
  "dark:border-slate-600 dark:hover:bg-slate-800";

/*
|--------------------------------------------------------------------------
| Searchable Dropdown
|--------------------------------------------------------------------------
*/

function SearchDropdown({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Search...",
  allLabel = "All",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const closeOutside = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const closeEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, []);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  const selected = options.find((item) => String(item.id) === String(value));

  const filteredOptions = options.filter((item) => {
    const text = `${item.label} ${item.search || ""}`.toLowerCase();

    return text.includes(query.trim().toLowerCase());
  });

  const selectOption = (id) => {
    onChange(String(id));
    setOpen(false);
    setQuery("");
  };

  return (
    <div className="relative min-w-0" ref={wrapperRef}>
      <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {label}
      </label>

      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => {
          setOpen((previous) => !previous);
          setQuery("");
        }}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-slate-300 bg-white px-2.5 text-left text-xs text-slate-800 disabled:opacity-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
      >
        <span className="truncate">
          {selected?.label ||
            (String(value) === "all" ? allLabel : `#${value}`)}
        </span>

        <span className="text-slate-400">⌄</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full z-[100] mt-1 w-full min-w-[260px] overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-2xl dark:border-slate-600 dark:bg-slate-800">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="mb-1 h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          />

          <div className="max-h-64 overflow-y-auto overscroll-contain">
            <button
              type="button"
              onClick={() => selectOption("all")}
              className={`block w-full rounded px-2 py-2 text-left text-xs hover:bg-blue-50 dark:hover:bg-slate-700 ${
                String(value) === "all"
                  ? "bg-blue-100 font-semibold text-blue-700 dark:bg-blue-900/50 dark:text-blue-200"
                  : "text-slate-800 dark:text-slate-100"
              } `}
            >
              {allLabel}
            </button>

            {filteredOptions.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => selectOption(item.id)}
                className={`block w-full rounded px-2 py-2 text-left text-xs leading-5 hover:bg-blue-50 dark:hover:bg-slate-700 ${
                  String(value) === String(item.id)
                    ? "bg-blue-100 font-semibold text-blue-700 dark:bg-blue-900/50 dark:text-blue-200"
                    : "text-slate-800 dark:text-slate-100"
                } `}
              >
                {item.label}
              </button>
            ))}

            {!filteredOptions.length && (
              <div className="px-2 py-3 text-xs text-slate-400">
                No matching records
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Summary Card
|--------------------------------------------------------------------------
*/

function SummaryCard({ label, value, note }) {
  return (
    <div className={cardClass}>
      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {label}
      </p>

      <p className="mt-1 text-base font-bold tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>

      {note && (
        <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
          {note}
        </p>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Main Report
|--------------------------------------------------------------------------
*/

export default function FeedZoneWiseReport() {
  const [filters, setFilters] = useState(defaultFilters);

  const [applied, setApplied] = useState(defaultFilters);

  const [report, setReport] = useState(null);

  const [allLookup, setAllLookup] = useState([]);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [expanded, setExpanded] = useState({});
  const [printWithDealers, setPrintWithDealers] = useState(true);
  const navigate = useNavigate();

  const requestId = useRef(0);

  const visibleColumns = DEFAULT_VISIBLE;

  /*
  |--------------------------------------------------------------------------
  | Fetch Report
  |--------------------------------------------------------------------------
  */

  const loadReport = useCallback(async (nextFilters, updateLookup = false) => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      const response = await service.getFeedWiseZoneReport(nextFilters);

      if (currentRequest !== requestId.current) return;

      setReport(response);
      setApplied({ ...nextFilters });
      setExpanded({});

      if (updateLookup) {
        setAllLookup(Array.isArray(response?.data) ? response.data : []);
      }
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load feed zone report.",
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Initial Load
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadReport(defaultFilters(), true);
  }, [loadReport]);

  /*
  |--------------------------------------------------------------------------
  | Zone Lookup
  |--------------------------------------------------------------------------
  */

  const lookupZones = useMemo(() => {
    return allLookup
      .filter((zone) => zone.zoneId !== null)
      .map((zone) => ({
        id: String(zone.zoneId),
        label: zone.zoneName || `Zone ${zone.zoneId}`,
      }));
  }, [allLookup]);

  /*
  |--------------------------------------------------------------------------
  | Dealer Lookup
  |--------------------------------------------------------------------------
  | Only selling dealers
  | Dealer Name + Zone Name + Dealer Code
  |--------------------------------------------------------------------------
  */

  const lookupDealers = useMemo(() => {
    const selectedZones = allLookup.filter(
      (zone) =>
        filters.zoneId === "all" ||
        String(zone.zoneId) === String(filters.zoneId),
    );

    const dealerMap = new Map();

    selectedZones.forEach((zone) => {
      const sellingDealers = (zone.dealers || []).filter(hasSales);

      sellingDealers.forEach((dealer) => {
        const id = String(dealer.dealerId);

        dealerMap.set(id, {
          id,
          name: dealer.tradeName || `Dealer ${id}`,
          code: dealer.dealerCode || "",
          zoneName: zone.zoneName || "",
          phone: dealer.phone || "",
        });
      });
    });

    return [...dealerMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [allLookup, filters.zoneId]);

  /*
  |--------------------------------------------------------------------------
  | Dropdown Options
  |--------------------------------------------------------------------------
  */

  const dealerOptions = useMemo(() => {
    return lookupDealers.map((dealer) => ({
      id: dealer.id,

      label: `${dealer.name} — ${dealer.zoneName} (${dealer.code || dealer.id})`,

      search: [
        dealer.name,
        dealer.zoneName,
        dealer.code,
        dealer.id,
        dealer.phone,
      ].join(" "),
    }));
  }, [lookupDealers]);

  /*
  |--------------------------------------------------------------------------
  | Ranked Zones
  |--------------------------------------------------------------------------
  */

  const rankedZones = useMemo(() => {
    return [...(report?.data || [])].sort(
      (a, b) => num(b.totalSaleAmount) - num(a.totalSaleAmount),
    );
  }, [report]);

  const selectedColumns = useMemo(() => {
    return COLUMNS.filter(([key]) => visibleColumns.includes(key));
  }, []);

  const totals = report?.totals || {};

  /*
  |--------------------------------------------------------------------------
  | Search
  |--------------------------------------------------------------------------
  */

  const handleSearch = (event) => {
    event.preventDefault();

    if (!filters.startDate || !filters.endDate) {
      setError("Please select start and end dates.");
      return;
    }

    if (filters.startDate > filters.endDate) {
      setError("End date cannot be before start date.");
      return;
    }

    loadReport(
      { ...filters },
      filters.zoneId === "all" && filters.dealerId === "all",
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Reset
  |--------------------------------------------------------------------------
  */

  const handleReset = () => {
    const resetFilters = defaultFilters();

    setFilters(resetFilters);
    loadReport(resetFilters, true);
  };

  /*
  |--------------------------------------------------------------------------
  | Expand / Collapse
  |--------------------------------------------------------------------------
  */

  const toggleExpand = (key) => {
    setExpanded((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const expandAll = () => {
    const allExpanded = {};

    rankedZones.forEach((zone) => {
      allExpanded[String(zone.zoneId ?? "unassigned")] = true;
    });

    setExpanded(allExpanded);
  };

  const collapseAll = () => {
    setExpanded({});
  };

  /*
  |--------------------------------------------------------------------------
  | Dealer Column Values
  |--------------------------------------------------------------------------
  */

  const getDealerValue = (dealer, key) => {
    if (key === "totalSaleQtyTon") {
      return dealer.totalSaleQtyTon ?? num(dealer.totalSaleQtyKg) / 1000;
    }

    if (key === "totalSaleQtyBag") {
      return dealer.totalSaleQtyBag ?? 0;
    }

    if (key === "averageSalePricePerBag") {
      return num(dealer.totalSaleQtyBag) > 0
        ? num(dealer.totalSaleAmount) / num(dealer.totalSaleQtyBag)
        : null;
    }

    if (key === "averageSalePricePerKg") {
      return num(dealer.totalSaleQtyKg) > 0
        ? num(dealer.totalSaleAmount) / num(dealer.totalSaleQtyKg)
        : null;
    }

    // Backend supplies annual YT, achievement, and remaining for each dealer.
    if (key === "periodTargetQuantity") {
      return dealer.yearlyTargetTon ?? dealer.periodTargetQuantity ?? null;
    }

    return dealer[key];
  };

  return (
    <div className="min-h-screen bg-slate-50 p-2 text-slate-800 dark:bg-slate-950 dark:text-slate-100 sm:p-3">
      <div className="mx-auto max-w-[1900px] space-y-3">
        {/* Header */}

        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">
              Feed Zone Wise Performance
            </h1>

            <p className="text-[11px] text-slate-500">
              Feed · {applied.startDate} — {applied.endDate}
              {" · "}Ranked by Sales Amount
            </p>
          </div>

          <span className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Zone Ranking
          </span>
        </div>

        {/* Search Filters */}

        <form
          onSubmit={handleSearch}
          className="grid grid-cols-1 items-end gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-[minmax(135px,1fr)_minmax(135px,1fr)_minmax(165px,1.1fr)_minmax(220px,1.5fr)_auto]"
        >
          {/* Start Date */}

          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Start Date
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  startDate: e.target.value,
                }))
              }
              className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark]"
            />
          </label>

          {/* End Date */}

          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
            End Date
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  endDate: e.target.value,
                }))
              }
              className="mt-1 h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:[color-scheme:dark]"
            />
          </label>

          {/* Zone */}

          <SearchDropdown
            label="Zone"
            value={filters.zoneId}
            options={lookupZones}
            allLabel="All Zones"
            placeholder="Search zone..."
            onChange={(value) => {
              setFilters((previous) => ({
                ...previous,
                zoneId: value,
                dealerId: "all",
              }));
            }}
          />

          {/* Dealer */}

          <SearchDropdown
            label="Dealer"
            value={filters.dealerId}
            options={dealerOptions}
            allLabel="All Dealers"
            placeholder="Search dealer, zone, code or ID..."
            onChange={(value) => {
              setFilters((previous) => ({
                ...previous,
                dealerId: value,
              }));
            }}
          />

          {/* Buttons */}

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={loading}
              className="h-9 flex-1 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "Loading..." : "Search"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleReset}
              className={buttonClass}
            >
              Reset
            </button>
          </div>
        </form>

        {/* Error */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {loading && (
          <div className="text-xs text-slate-500">Loading report...</div>
        )}

        {report && (
          <>
            {/* Dashboard Summary */}

            <section className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
              <SummaryCard
                label="Total Sales"
                value={money(totals.totalSaleAmount)}
                note={`${fmt(totals.totalSaleQtyTon, 3)} Ton · ${fmt(totals.totalSaleQtyBag, 0)} Bags`}
              />

              <SummaryCard
                label="Yearly Target (Ton)"
                value={fmt(totals.periodTargetQuantity)}
              />

              <SummaryCard
                label="YT Achievement"
                value={
                  <span className={achievementColor(totals.achievementPercent)}>
                    {percent(totals.achievementPercent)}
                  </span>
                }
              />

              <SummaryCard
                label="Received"
                value={money(totals.companyWiseReceivedTotal)}
              />

              <SummaryCard label="Period Due" value={money(totals.dueAmount)} />

              <SummaryCard
                label="Net Commission"
                value={money(totals.commissionTotal)}
              />
            </section>

            {/* Small Stats */}

            <div className="flex flex-wrap gap-x-5 gap-y-1 border-b border-slate-200 pb-2 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <span>
                Zones:{" "}
                <b className="text-slate-800 dark:text-white">
                  {fmt(totals.zones, 0)}
                </b>
              </span>

              <span>
                Selling Dealers:{" "}
                <b className="text-slate-800 dark:text-white">
                  {fmt(totals.sellingDealerCount, 0)}
                </b>
              </span>

              <span>
                Registered:{" "}
                <b className="text-slate-800 dark:text-white">
                  {fmt(totals.registeredDealerCount, 0)}
                </b>
              </span>

              <span>
                Avg Bag:{" "}
                <b className="text-slate-800 dark:text-white">
                  {money(totals.averageSalePricePerBag)}
                </b>
              </span>

              <span>
                Balance:{" "}
                <b className="text-slate-800 dark:text-white">
                  {money(totals.ledgerRunningBalance)}
                </b>
              </span>
            </div>

            {/* Zone Ranking Table */}

            <section className={cardClass}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold">
                  Zone Sales Ranking & Dealer Details
                  <span className="ml-2 text-xs font-normal text-slate-500">
                    Highest → Lowest
                  </span>
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={printWithDealers}
                      onChange={(e) => setPrintWithDealers(e.target.checked)}
                    />
                    Print dealer details
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const params = new URLSearchParams({
                        startDate: applied.startDate,
                        endDate: applied.endDate,
                        zoneId: String(applied.zoneId || "all"),
                        dealerId: String(applied.dealerId || "all"),
                        withDealers: printWithDealers ? "1" : "0",
                      });
                      navigate(
                        `/_print/reports-feed-zone-wise-print?${params.toString()}`,
                      );
                    }}
                    className={buttonClass}
                    disabled={loading}
                  >
                    Print
                  </button>
                  <button
                    type="button"
                    onClick={expandAll}
                    className={buttonClass}
                  >
                    Expand All
                  </button>

                  <button
                    type="button"
                    onClick={collapseAll}
                    className={buttonClass}
                  >
                    Collapse All
                  </button>
                </div>
              </div>

              <div className="relative h-[58vh] min-h-[300px] overflow-auto overscroll-contain rounded-md border border-slate-200 dark:border-slate-700">
                <table className="w-full border-separate border-spacing-0 text-xs">
                  <thead>
                    <tr className="text-left">
                      <th className="sticky left-0 top-0 z-30 min-w-64 border-b border-slate-300 bg-slate-100 px-2 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                        Rank · Zone / Dealer
                      </th>

                      <th className="sticky top-0 z-20 whitespace-nowrap border-b border-slate-300 bg-slate-100 px-2 py-3 text-right dark:border-slate-700 dark:bg-slate-800">
                        Selling
                      </th>

                      {selectedColumns.map(([key, label]) => (
                        <th
                          key={key}
                          className="sticky top-0 z-20 whitespace-nowrap border-b border-slate-300 bg-slate-100 px-2 py-3 text-right dark:border-slate-700 dark:bg-slate-800"
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {rankedZones.map((zone, rank) => {
                      const zoneKey = String(zone.zoneId ?? "unassigned");

                      const isOpen = !!expanded[zoneKey];

                      /*
                      | Hide non-selling dealers
                      | Sort dealer sales highest first
                      */

                      const sellingDealers = (zone.dealers || [])
                        .filter(hasSales)
                        .sort(
                          (a, b) =>
                            num(b.totalSaleAmount) - num(a.totalSaleAmount),
                        );

                      return (
                        <React.Fragment key={zoneKey}>
                          {/* Zone Row */}

                          <tr className="border-b border-slate-300 bg-blue-50 font-semibold dark:border-slate-600 dark:bg-slate-800/70">
                            <td className="sticky left-0 z-10 bg-blue-50 px-2 py-3 dark:bg-slate-800">
                              <button
                                type="button"
                                onClick={() => toggleExpand(zoneKey)}
                                className="mr-2 rounded border border-slate-400 px-1.5 py-0.5 dark:border-slate-500"
                              >
                                {isOpen ? "−" : "+"}
                              </button>

                              <span className="mr-2 inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-blue-100 px-1 text-[10px] font-bold text-blue-800 dark:bg-blue-900/60 dark:text-blue-100">
                                {rank + 1}
                              </span>

                              {zone.zoneName}

                              <span className="ml-1 text-[10px] font-normal text-slate-500">
                                ({zone.registeredDealerCount} registered)
                              </span>
                            </td>

                            <td className="px-2 py-3 text-right tabular-nums">
                              {fmt(zone.sellingDealerCount, 0)}
                            </td>

                            {selectedColumns.map(([key, , kind]) => (
                              <td
                                key={key}
                                className="whitespace-nowrap px-2 py-3 text-right tabular-nums"
                              >
                                {achievementCell(key, zone[key], kind)}
                              </td>
                            ))}
                          </tr>

                          {/* Dealer Rows */}

                          {isOpen &&
                            sellingDealers.map((dealer) => (
                              <tr
                                key={`${zoneKey}-${dealer.dealerId}`}
                                className="border-b border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800/50"
                              >
                                {/* Dealer Information */}

                                <td className="sticky left-0 bg-white px-2 py-2 pl-6 dark:bg-slate-900">
                                  <div className="font-semibold text-slate-800 dark:text-slate-100">
                                    <span>{dealer.tradeName}</span>

                                    <span className="ml-1 text-[10px] font-semibold text-blue-600 dark:text-cyan-400">
                                      — {dealer.zoneName || zone.zoneName}
                                    </span>
                                  </div>

                                  <div className="text-[10px] text-slate-500">
                                    {dealer.dealerCode || `#${dealer.dealerId}`}
                                    {" | "}
                                    {dealer.phone || "No phone"}
                                  </div>

                                  {dealer.salesPersons?.length > 0 && (
                                    <div className="text-[10px] text-slate-500">
                                      {dealer.salesPersons
                                        .map((person) => person.employeeName)
                                        .filter(Boolean)
                                        .join(", ")}
                                    </div>
                                  )}
                                </td>

                                <td className="px-2 py-2 text-right">—</td>

                                {/* Dealer Financial Columns */}

                                {selectedColumns.map(([key, , kind]) => {
                                  const value = getDealerValue(dealer, key);

                                  return (
                                    <td
                                      key={key}
                                      className="whitespace-nowrap px-2 py-2 text-right tabular-nums"
                                    >
                                      {achievementCell(key, value, kind)}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                        </React.Fragment>
                      );
                    })}
                  </tbody>

                  {/* Grand Total */}

                  <tfoot>
                    <tr className="bg-slate-200 font-bold dark:bg-slate-800">
                      <td className="sticky left-0 bg-slate-200 px-2 py-3 dark:bg-slate-800">
                        Grand Total
                      </td>

                      <td className="px-2 py-3 text-right">
                        {fmt(totals.sellingDealerCount, 0)}
                      </td>

                      {selectedColumns.map(([key, , kind]) => (
                        <td
                          key={key}
                          className="whitespace-nowrap px-2 py-3 text-right tabular-nums"
                        >
                          {achievementCell(key, totals[key], kind)}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>

              {!report.data?.length && (
                <div className="p-5 text-center text-xs text-slate-500">
                  No zone sales found for selected filters.
                </div>
              )}
            </section>

            {/* Footer Note */}

            <p className="text-[10px] text-slate-500">
              YT is the full approved yearly target. Achievement compares
              selected date-range sales in Ton against yearly YT in Ton. Confirm
              commission YT storage unit before official use. Dealer details
              show only records having sales in the selected date range.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
