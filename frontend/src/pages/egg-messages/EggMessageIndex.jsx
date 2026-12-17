import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  EggButton,
  EggPage,
  EggRowActions,
  EggStatTiles,
  EggStatusPill,
  EggTable,
  EggTableShell,
} from "@/components/egg";
import { TablePagination } from "@/components/table";
import Modal from "@/components/ui/Modal";
import Renderer from "@/components/ui/authorization/Renderer";
import { activeModule } from "@/constant/modules";
import permissions from "@/constant/permissions";
import EggMessageService from "@/services/EggMessageService";
import EggTenderService from "@/services/EggTenderService";
import { handleSidebarCollapsed } from "@/store/layout";
import FixBidModal from "./components/FixBidModal";
import MessageFilters from "./components/MessageFilters";

const messageService = new EggMessageService();
const tenderService = new EggTenderService();
const messagePermission = permissions.eggMessage;

const money = (value) =>
  value === null || value === undefined ? "—" : Number(value || 0).toFixed(2);
const numberText = (value) =>
  value === null || value === undefined ? "—" : Number(value || 0);
const dateTimeText = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString();
};
const percentText = (value) =>
  value === null || value === undefined ? "—" : `${Math.round(Number(value))}%`;

const notesText = (notes) => {
  if (notes === null || notes === undefined) return "";
  return typeof notes === "string" ? notes : JSON.stringify(notes);
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const emptyFilters = (initial = {}) => ({
  q: initial.q || "",
  dateFrom: initial.dateFrom || "",
  dateTo: initial.dateTo || "",
  parseStatus: initial.parseStatus || "",
  tenderId: initial.tenderId || "",
  dealerId: initial.dealerId || "",
});

export default function EggMessageIndex() {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState(() =>
    emptyFilters({
      q: searchParams.get("q") || "",
      parseStatus: searchParams.get("parseStatus") || "",
      tenderId: searchParams.get("tenderId") || "",
    }),
  );
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const filtersRef = useRef(filters);
  const requestRef = useRef(0);

  const [messages, setMessages] = useState([]);
  const [tenderOptions, setTenderOptions] = useState([]);
  const [dealerOptions, setDealerOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchOutput, setFetchOutput] = useState("");
  const [error, setError] = useState("");
  const [viewMessage, setViewMessage] = useState(null);
  const [fixMessage, setFixMessage] = useState(null);
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });

  const loadMessages = useCallback(
    async (page = 1, limit = 50, selectedFilters = filtersRef.current) => {
      const request = ++requestRef.current;
      setLoading(true);
      setError("");
      try {
        const result = await messageService.getAll({
          ...selectedFilters,
          page,
          limit,
        });
        if (request !== requestRef.current) return;
        const meta = result?.meta || {};
        const currentPage = Number(meta.current_page ?? page) || 1;
        const perPage = Number(meta.per_page ?? limit) || limit;
        const total = Number(meta.total ?? result?.data?.length ?? 0);
        setMessages(result?.data || []);
        setAppliedFilters(selectedFilters);
        setPagination({
          first: (currentPage - 1) * perPage,
          rows: perPage,
          page: currentPage - 1,
          totalRecords: total,
        });
      } catch (err) {
        if (request === requestRef.current)
          setError(errorMessage(err, "Failed to load egg sms messages."));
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
    loadMessages();
    return () => {
      requestRef.current += 1;
    };
  }, [loadMessages]);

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

  const search = () => loadMessages(1, pagination.rows, filters);

  const reset = () => {
    const value = emptyFilters();
    setFilters(value);
    filtersRef.current = value;
    loadMessages(1, pagination.rows, value);
  };

  const reload = () =>
    loadMessages(pagination.page + 1, pagination.rows, appliedFilters);

  const fetchMessages = async () => {
    const confirmation = await Swal.fire({
      title: "Fetch new SMS messages?",
      text: "The inbox will be pulled from the gateway right now.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Fetch",
    });
    if (!confirmation.isConfirmed) return;

    setFetching(true);
    try {
      const result = await messageService.fetchNow();
      const output =
        typeof result?.output === "string"
          ? result.output
          : JSON.stringify(result ?? {}, null, 2);
      setFetchOutput(output || "Fetch finished with no output.");
      toast.success("SMS messages fetched.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to fetch the SMS messages."));
    } finally {
      setFetching(false);
    }
  };

  const handleAction = (action, row) => {
    if (action === "fix") return setFixMessage(row);
    if (action === "view") return setViewMessage(row);
    return undefined;
  };

  const rowActions = [
    {
      value: "fix",
      label: "Fix Bid",
      icon: "heroicons:wrench-screwdriver",
      permission: messagePermission.resolve,
      isVisible: (row) => String(row.parseStatus || "") !== "parsed",
    },
    {
      value: "view",
      label: "View",
      icon: "heroicons:eye",
      permission: messagePermission.read,
    },
  ];

  const columns = [
    {
      key: "timeMo",
      header: "Received",
      render: (row) => dateTimeText(row.timeMo || row.createdAt),
    },
    {
      key: "dealer",
      header: "Dealer",
      render: (row) => (
        <span className="block min-w-0">
          <span className="block font-semibold text-slate-900 dark:text-slate-100">
            {row.dealerName || "Unmatched"}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {row.mobile || "—"}
          </span>
        </span>
      ),
    },
    {
      key: "message",
      header: "Message",
      render: (row) => (
        <span
          className="block max-w-[320px] truncate text-slate-600 dark:text-slate-300"
          title={row.message || ""}
        >
          {row.message || "—"}
        </span>
      ),
    },
    {
      key: "tenderCode",
      header: "Tender",
      render: (row) => row.tenderCode || "—",
    },
    {
      key: "productName",
      header: "Product",
      render: (row) => row.productName || "—",
    },
    {
      key: "price",
      header: "Price",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden tabular-nums lg:table-cell",
      render: (row) => money(row.price),
    },
    {
      key: "qty",
      header: "Qty",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden tabular-nums lg:table-cell",
      render: (row) => numberText(row.qty),
    },
    {
      key: "parseStatus",
      header: "Status",
      render: (row) => <EggStatusPill status={row.parseStatus} />,
    },
    {
      key: "parseConfidence",
      header: "Confidence",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden tabular-nums lg:table-cell",
      render: (row) => percentText(row.parseConfidence),
    },
    {
      key: "actions",
      header: "Action",
      headerClassName: "w-12",
      render: (row) => (
        <EggRowActions row={row} actions={rowActions} onAction={handleAction} />
      ),
    },
  ];

  const pageCounts = messages.reduce(
    (counts, row) => {
      const status = String(row.parseStatus || "").toLowerCase();
      if (status === "parsed") counts.parsed += 1;
      else if (status === "review") counts.review += 1;
      else if (status === "no_tender" || status === "no_dealer")
        counts.unmatched += 1;
      return counts;
    },
    { parsed: 0, review: 0, unmatched: 0 },
  );

  const statItems = [
    {
      key: "total",
      label: "Total messages",
      value: Number(pagination.totalRecords || 0),
      hint: "matching filters",
      icon: "heroicons:envelope",
      tone: "sky",
    },
    {
      key: "parsed",
      label: "Parsed",
      value: pageCounts.parsed,
      hint: "on this page",
      icon: "heroicons:check-badge",
      tone: "emerald",
    },
    {
      key: "review",
      label: "Needs review",
      value: pageCounts.review,
      hint: "on this page",
      icon: "heroicons:exclamation-triangle",
      tone: "amber",
    },
    {
      key: "unmatched",
      label: "Unmatched",
      value: pageCounts.unmatched,
      hint: "on this page",
      icon: "heroicons:question-mark-circle",
      tone: "rose",
    },
  ];

  const totalPages = Math.max(
    1,
    Math.ceil((pagination.totalRecords || 0) / (pagination.rows || 1)),
  );

  const detailFields = viewMessage
    ? [
        { label: "Mobile", value: viewMessage.mobile || "—" },
        { label: "Reply Number", value: viewMessage.replyNumber || "—" },
        { label: "Dealer", value: viewMessage.dealerName || "Unmatched" },
        { label: "Tender", value: viewMessage.tenderCode || "—" },
        { label: "Product", value: viewMessage.productName || "—" },
        { label: "Price", value: money(viewMessage.price) },
        { label: "Qty", value: numberText(viewMessage.qty) },
        {
          label: "Received",
          value: dateTimeText(viewMessage.timeMo || viewMessage.createdAt),
        },
        {
          label: "Status",
          value: <EggStatusPill status={viewMessage.parseStatus} />,
        },
        {
          label: "Confidence",
          value: percentText(viewMessage.parseConfidence),
        },
        {
          label: "Bid Id",
          value: viewMessage.bidId ? `#${viewMessage.bidId}` : "—",
        },
      ]
    : [];

  return (
    <EggPage
      eyebrow={activeModule.label}
      title={`${activeModule.messageLabel}s`}
      subtitle="Dealer SMS replies parsed into bids."
      actions={
        <Renderer permissions={[messagePermission.fetch]}>
          <EggButton
            type="button"
            variant="primary"
            size="md"
            icon="heroicons:arrow-path"
            iconClassName={fetching ? "animate-spin" : undefined}
            disabled={fetching}
            onClick={fetchMessages}
          >
            {fetching ? "Fetching..." : "Fetch Messages"}
          </EggButton>
        </Renderer>
      }
    >
      <EggStatTiles items={statItems} loading={loading} />

      <MessageFilters
        filters={filters}
        onChange={change}
        onSearch={search}
        onReset={reset}
        loading={loading}
        tenderOptions={tenderOptions}
        dealerOptions={dealerOptions}
      />

      {fetchOutput ? (
        <details className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
          <summary className="cursor-pointer select-none text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Last fetch output
          </summary>
          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {fetchOutput}
          </pre>
        </details>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error}
        </div>
      ) : null}

      <EggTableShell
        loading={loading}
        onReload={reload}
        reloadLabel="Reload egg messages"
        summary={
          <>
            <span>
              Total:{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {pagination.totalRecords}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="text-slate-300 dark:text-slate-600"
            >
              |
            </span>
            <span>
              Page {pagination.page + 1} of {totalPages}
            </span>
          </>
        }
        footer={
          pagination.totalRecords ? (
            <TablePagination
              pagination={pagination}
              loadDeliveries={(page, limit) =>
                loadMessages(page, limit, appliedFilters)
              }
            />
          ) : null
        }
      >
        <EggTable
          columns={columns}
          data={messages}
          loading={loading}
          loadingMessage="Loading messages..."
          emptyMessage="No SMS messages found"
          emptyHint="Adjust the filters or fetch the inbox again."
          emptyIcon="heroicons:envelope"
        />
      </EggTableShell>

      <Modal
        activeModal={Boolean(viewMessage)}
        onClose={() => setViewMessage(null)}
        title="SMS Message"
        centered
        className="max-w-3xl rounded-xl"
        themeClass="bg-primary-500"
        labelClass="hidden"
      >
        {viewMessage ? (
          <div className="text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/60">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {viewMessage.mobile || "—"}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {viewMessage.dealerName || "Unmatched dealer"}
                </p>
              </div>
              <EggStatusPill status={viewMessage.parseStatus} />
            </div>

            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {detailFields.map((field) => (
                <div key={field.label} className="min-w-0">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {field.label}
                  </dt>
                  <dd className="mt-0.5 break-words text-sm text-slate-800 dark:text-slate-200">
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Message
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {viewMessage.message || "—"}
              </p>
            </div>

            {viewMessage.parseNotes ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Parse notes: {notesText(viewMessage.parseNotes)}
              </p>
            ) : null}

            <div className="mt-6 flex justify-end">
              <EggButton
                type="button"
                variant="subtle"
                onClick={() => setViewMessage(null)}
              >
                Close
              </EggButton>
            </div>
          </div>
        ) : null}
      </Modal>

      <FixBidModal
        open={Boolean(fixMessage)}
        setOpen={() => setFixMessage(null)}
        message={fixMessage}
        dealerOptions={dealerOptions}
        onResolved={reload}
      />
    </EggPage>
  );
}
