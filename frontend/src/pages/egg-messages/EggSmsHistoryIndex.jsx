import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useSearchParams } from "react-router-dom";
import Select from "react-select";
import {
  EggField,
  EggFilterPanel,
  EggPage,
  EggStatTiles,
  EggStatusPill,
  EggTable,
  EggTableShell,
} from "@/components/egg";
import { TablePagination } from "@/components/table";
import { activeModule } from "@/constant/modules";
import EggTenderService from "@/services/EggTenderService";
import ServiceBase from "@/services/ServiceBase";
import { handleSidebarCollapsed } from "@/store/layout";

/**
 * Global egg SMS history. The backend endpoint is not exposed by
 * `EggMessageService` yet, so this page talks to `ServiceBase` directly.
 */
const service = new ServiceBase();
const tenderService = new EggTenderService();
const HISTORY_URL = activeModule.endpoints.history;

const STATUS_OPTIONS = [
  { value: "sent", label: "Sent" },
  { value: "failed", label: "Failed" },
  { value: "dry_run", label: "Dry run" },
];

const SELECT_STYLES = {
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
  control: (base) => ({ ...base, minHeight: 38 }),
};

/* Native select / date inputs, aligned with the egg kit surfaces. */
const CONTROL_CLASS =
  "block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:ring-primary-400/40";

const columnsClassName = "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5";

const statusKey = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();

const dateTimeText = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString();
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const emptyFilters = (initial = {}) => ({
  tenderId: initial.tenderId || "",
  dealerId: "",
  status: "",
  dateFrom: "",
  dateTo: "",
});

export default function EggSmsHistoryIndex() {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState(() =>
    emptyFilters({ tenderId: searchParams.get("tenderId") || "" }),
  );
  const [appliedFilters, setAppliedFilters] = useState(() =>
    emptyFilters({ tenderId: searchParams.get("tenderId") || "" }),
  );
  const filtersRef = useRef(filters);
  const requestRef = useRef(0);

  const [history, setHistory] = useState([]);
  const [tenderOptions, setTenderOptions] = useState([]);
  const [dealerOptions, setDealerOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });

  const loadHistory = useCallback(
    async (page = 1, limit = 50, selectedFilters = filtersRef.current) => {
      const request = ++requestRef.current;
      setLoading(true);
      setError("");
      try {
        const params = { page, limit };
        Object.entries(selectedFilters || {}).forEach(([key, value]) => {
          if (value === null || value === undefined || value === "") return;
          params[key] = value;
        });

        const response = await service.axios.get(
          `${service.baseURL}${HISTORY_URL}`,
          { params },
        );
        if (request !== requestRef.current) return;

        const body = response?.data ?? {};
        const payload = body?.data ?? body;
        const rows = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : [];
        const meta = payload?.meta ?? body?.meta ?? {};
        const currentPage = Number(meta.current_page ?? page) || 1;
        const perPage = Number(meta.per_page ?? limit) || limit;
        const total = Number(meta.total ?? rows.length ?? 0);

        setHistory(rows);
        setAppliedFilters(selectedFilters);
        setPagination({
          first: (currentPage - 1) * perPage,
          rows: perPage,
          page: currentPage - 1,
          totalRecords: total,
        });
      } catch (err) {
        if (request === requestRef.current)
          setError(errorMessage(err, "Failed to load the egg sms history."));
      } finally {
        if (request === requestRef.current) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    loadHistory();
    return () => {
      requestRef.current += 1;
    };
  }, [loadHistory]);

  useEffect(() => {
    let active = true;

    tenderService
      .getAll({ limit: 200 })
      .then((result) => {
        if (!active) return;
        setTenderOptions(
          (result?.data || []).map((tender) => ({
            value: tender.id,
            label: `${tender.tenderCode || `#${tender.id}`}${
              tender.tenderDate
                ? ` · ${String(tender.tenderDate).slice(0, 10)}`
                : ""
            }`,
          })),
        );
      })
      .catch(() => {
        if (active) setTenderOptions([]);
      });

    tenderService
      .getOptions()
      .then((options) => {
        if (!active) return;
        const dealers = Array.isArray(options?.dealers) ? options.dealers : [];
        setDealerOptions(
          dealers.map((dealer) => ({
            value: dealer.id,
            label: dealer.tradeName || `#${dealer.id}`,
          })),
        );
      })
      .catch(() => {
        if (active) setDealerOptions([]);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  const change = (name, value) =>
    setFilters((previous) => ({ ...previous, [name]: value }));

  const search = () => loadHistory(1, pagination.rows, filters);

  const reset = () => {
    const value = emptyFilters();
    setFilters(value);
    filtersRef.current = value;
    loadHistory(1, pagination.rows, value);
  };

  const reload = () =>
    loadHistory(pagination.page + 1, pagination.rows, appliedFilters);

  const selectedTender =
    tenderOptions.find(
      (option) => String(option.value) === String(filters.tenderId),
    ) || null;
  const selectedDealer =
    dealerOptions.find(
      (option) => String(option.value) === String(filters.dealerId),
    ) || null;

  const statTiles = useMemo(() => {
    const counts = { sent: 0, failed: 0, dry_run: 0 };
    (Array.isArray(history) ? history : []).forEach((row) => {
      const key = statusKey(row?.status);
      if (key === "sent" || key === "failed" || key === "dry_run") {
        counts[key] += 1;
      }
    });

    return [
      {
        key: "total",
        label: "Total messages",
        value: pagination.totalRecords,
        hint: "matching filters",
        icon: "heroicons:paper-airplane",
        tone: "sky",
      },
      {
        key: "sent",
        label: "Sent",
        value: counts.sent,
        hint: "on this page",
        icon: "heroicons:check-circle",
        tone: "emerald",
      },
      {
        key: "failed",
        label: "Failed",
        value: counts.failed,
        hint: "on this page",
        icon: "heroicons:x-circle",
        tone: "rose",
      },
      {
        key: "dry_run",
        label: "Dry run",
        value: counts.dry_run,
        hint: "on this page",
        icon: "heroicons:beaker",
        tone: "amber",
      },
    ];
  }, [history, pagination.totalRecords]);

  const columns = [
    {
      key: "createdAt",
      header: "Time",
      render: (row) => (
        <span className="whitespace-nowrap">{dateTimeText(row.createdAt)}</span>
      ),
    },
    {
      key: "tenderCode",
      header: "Tender",
      render: (row) => row.tenderCode || "—",
    },
    {
      key: "dealerName",
      header: "Dealer",
      render: (row) => row.dealerName || "—",
    },
    {
      key: "smsToMobile",
      header: "Mobile",
      render: (row) => (
        <span className="whitespace-nowrap tabular-nums">
          {row.smsToMobile || "—"}
        </span>
      ),
    },
    {
      key: "message",
      header: "Message",
      render: (row) => (
        <span
          className="block max-w-[360px] truncate"
          title={row.message || ""}
        >
          {row.message || "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <EggStatusPill status={row.status} />,
    },
    {
      key: "sentByName",
      header: "Sent By",
      render: (row) => row.sentByName || "—",
    },
  ];

  return (
    <EggPage
      eyebrow={activeModule.label}
      title={activeModule.historyLabel}
      subtitle="Every tender SMS sent to dealers."
    >
      <EggStatTiles items={statTiles} loading={loading} />

      <EggFilterPanel
        onSearch={search}
        onReset={reset}
        loading={loading}
        gridClassName={columnsClassName}
      >
        <EggField label="Tender" htmlFor="egg-history-tender">
          <Select
            inputId="egg-history-tender"
            name="tenderId"
            className="react-select"
            classNamePrefix="select"
            options={tenderOptions}
            value={selectedTender}
            onChange={(option) => change("tenderId", option?.value ?? "")}
            isClearable
            isSearchable
            placeholder="All tenders"
            menuPortalTarget={document.body}
            styles={SELECT_STYLES}
            maxMenuHeight={240}
          />
        </EggField>

        <EggField label="Dealer" htmlFor="egg-history-dealer">
          <Select
            inputId="egg-history-dealer"
            name="dealerId"
            className="react-select"
            classNamePrefix="select"
            options={dealerOptions}
            value={selectedDealer}
            onChange={(option) => change("dealerId", option?.value ?? "")}
            isClearable
            isSearchable
            placeholder="All dealers"
            menuPortalTarget={document.body}
            styles={SELECT_STYLES}
            maxMenuHeight={240}
          />
        </EggField>

        <EggField label="Status" htmlFor="egg-history-status">
          <select
            id="egg-history-status"
            name="status"
            className={CONTROL_CLASS}
            value={filters.status}
            onChange={(event) => change("status", event.target.value)}
          >
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </EggField>

        <EggField label="Start Date" htmlFor="egg-history-date-from">
          <input
            id="egg-history-date-from"
            name="dateFrom"
            type="date"
            className={CONTROL_CLASS}
            value={filters.dateFrom}
            onChange={(event) => change("dateFrom", event.target.value)}
          />
        </EggField>

        <EggField label="End Date" htmlFor="egg-history-date-to">
          <input
            id="egg-history-date-to"
            name="dateTo"
            type="date"
            className={CONTROL_CLASS}
            value={filters.dateTo}
            onChange={(event) => change("dateTo", event.target.value)}
          />
        </EggField>
      </EggFilterPanel>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error}
        </div>
      ) : null}

      <EggTableShell
        summary={
          <span>
            <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">
              {pagination.totalRecords}
            </span>{" "}
            messages
          </span>
        }
        loading={loading}
        onReload={reload}
        reloadLabel="Reload egg sms history"
        footer={
          <TablePagination
            pagination={pagination}
            loadDeliveries={(page, limit) =>
              loadHistory(page, limit, appliedFilters)
            }
          />
        }
      >
        <EggTable
          columns={columns}
          data={history}
          loading={loading}
          emptyMessage="No data available"
          emptyHint="Try another tender, dealer, status or date range."
        />
      </EggTableShell>
    </EggPage>
  );
}
