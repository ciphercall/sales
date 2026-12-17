import { createFilterButtonClass } from "@/components/filters/searchFilterStyles";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  EggPage,
  EggRowActions,
  EggStatTiles,
  EggStatusPill,
  EggTable,
  EggTableShell,
} from "@/components/egg";
import { TablePagination } from "@/components/table";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import { activeModule } from "@/constant/modules";
import permissions from "@/constant/permissions";
import EggTenderService from "@/services/EggTenderService";
import { handleSidebarCollapsed } from "@/store/layout";
import TenderFilters from "./components/TenderFilters";

const service = new EggTenderService();
const tenderPermission = permissions.eggTender;
const routes = activeModule.routes;

const emptyFilters = () => ({
  q: "",
  status: "",
  sectorId: "",
  dateFrom: "",
  dateTo: "",
});

const asText = (value) =>
  value === null || value === undefined ? "" : String(value);
const statusKey = (value) => asText(value).toLowerCase();
const money = (value) => Number(value || 0).toFixed(2);
const dateText = (value) => (value ? asText(value).slice(0, 10) : "—");

const STATUS_LABELS = {
  draft: "Draft",
  pending: "Pending",
  running: "Running",
  closed: "Closed",
};

const dateTimeText = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? asText(value)
    : parsed.toLocaleString();
};

const renderDateTime = (value) => (
  <span className="whitespace-nowrap" title={asText(value) || undefined}>
    {dateTimeText(value)}
  </span>
);

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const rowActions = [
  {
    value: "edit",
    label: "Edit",
    icon: "heroicons:pencil-square",
    permission: tenderPermission.update,
    isVisible: (row) => ["draft", "pending"].includes(statusKey(row.status)),
  },
  {
    value: "bids",
    label: "Bid Board",
    icon: "heroicons:chart-bar",
    permission: tenderPermission.read,
  },
  {
    value: "sms",
    label: "Send SMS",
    icon: "heroicons:paper-airplane",
    permission: tenderPermission.sendSms,
  },
  {
    value: "history",
    label: "SMS History",
    icon: "heroicons:chat-bubble-left-right",
    permission: tenderPermission.read,
  },
  {
    value: "close",
    label: "Close Bid",
    icon: "heroicons:lock-closed",
    permission: tenderPermission.status,
    isVisible: (row) => statusKey(row.status) === "running",
  },
  {
    value: "delete",
    label: "Delete",
    icon: "heroicons:trash",
    permission: tenderPermission.delete,
    danger: true,
    isVisible: (row) => statusKey(row.status) === "draft",
  },
];

export default function EggTenderIndex() {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const filtersRef = useRef(filters);
  const requestRef = useRef(0);

  const [tenders, setTenders] = useState([]);
  const [sectorOptions, setSectorOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });

  const loadTenders = useCallback(
    async (page = 1, limit = 50, selectedFilters = filtersRef.current) => {
      const request = ++requestRef.current;
      setLoading(true);
      setError("");
      try {
        const result = await service.getAll({
          ...selectedFilters,
          page,
          limit,
        });
        if (request !== requestRef.current) return;
        const meta = result?.meta || {};
        const currentPage = Number(meta.current_page ?? page) || 1;
        const perPage = Number(meta.per_page ?? limit) || limit;
        const total = Number(meta.total ?? result?.data?.length ?? 0);
        setTenders(result?.data || []);
        setAppliedFilters(selectedFilters);
        setPagination({
          first: (currentPage - 1) * perPage,
          rows: perPage,
          page: currentPage - 1,
          totalRecords: total,
        });
      } catch (err) {
        if (request === requestRef.current)
          setError(
            errorMessage(
              err,
              "Failed to load egg tenders. Use reload to retry.",
            ),
          );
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
    loadTenders();
    return () => {
      requestRef.current += 1;
    };
  }, [loadTenders]);

  useEffect(() => {
    let active = true;
    service
      .getOptions()
      .then((options) => {
        if (!active) return;
        const sectors = Array.isArray(options?.sectors) ? options.sectors : [];
        setSectorOptions(
          sectors.map((sector) => ({
            value: sector.id,
            label: sector.name,
          })),
        );
      })
      .catch((err) => {
        if (active)
          setError(errorMessage(err, "Failed to load the tender options."));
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

  const search = () => loadTenders(1, pagination.rows, filters);

  const reset = () => {
    const value = emptyFilters();
    setFilters(value);
    filtersRef.current = value;
    loadTenders(1, pagination.rows, value);
  };

  const reload = () =>
    loadTenders(pagination.page + 1, pagination.rows, appliedFilters);

  const sendTenderSms = async (row) => {
    const confirmation = await Swal.fire({
      title: `Send ${row.tenderCode} by SMS?`,
      text: `The tender will be sent to ${row.dealers_count ?? 0} selected dealer(s).`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Send SMS",
    });
    if (!confirmation.isConfirmed) return;
    try {
      const summary = await service.sendSms(row.id, false);
      toast.success(
        `SMS sent: ${summary?.sent ?? 0}, failed: ${summary?.failed ?? 0}, skipped: ${summary?.skipped ?? 0}${
          summary?.dry_run ? " (dry run)" : ""
        }.`,
      );
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to send the tender SMS."));
    }
  };

  const closeTender = async (row) => {
    const confirmation = await Swal.fire({
      title: `Close bidding for ${row.tenderCode}?`,
      text: "Dealers will no longer be able to bid on this tender.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Close bid",
    });
    if (!confirmation.isConfirmed) return;
    try {
      const result = await service.close(row.id);
      if (result?.success === false)
        throw new Error(result.message || "Close failed.");
      toast.success("Tender bidding closed.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to close the tender."));
    }
  };

  const deleteTender = async (row) => {
    const confirmation = await Swal.fire({
      title: `Delete ${row.tenderCode}?`,
      text: "This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!confirmation.isConfirmed) return;
    try {
      const result = await service.remove(row.id);
      if (result?.success === false)
        throw new Error(result.message || "Delete failed.");
      toast.success("Tender deleted.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete the tender."));
    }
  };

  const handleAction = async (action, row) => {
    if (action === "edit") return navigate(`/${routes.tenderEdit}/${row.id}`);
    if (action === "bids")
      return navigate(`/${routes.tenderBids}/${row.id}/bids`);
    if (action === "sms") return sendTenderSms(row);
    if (action === "history")
      return navigate(`/${routes.smsHistory}?tenderId=${row.id}`);
    if (action === "close") return closeTender(row);
    if (action === "delete") return deleteTender(row);
    return undefined;
  };

  const rows = Array.isArray(tenders) ? tenders : [];

  const runningCount = rows.filter(
    (row) => statusKey(row.status) === "running",
  ).length;
  const totalQuantity = rows.reduce(
    (sum, row) => sum + Number(row.totalQuantity || 0),
    0,
  );
  const totalOfferValue = rows.reduce(
    (sum, row) => sum + Number(row.totalOfferValue || 0),
    0,
  );

  const statItems = [
    {
      key: "total",
      label: "Total tenders",
      value: pagination.totalRecords,
      hint: "matching filters",
      icon: "heroicons:document-text",
      tone: "amber",
    },
    {
      key: "running",
      label: "Running now",
      value: runningCount,
      hint: "on this page",
      icon: "heroicons:bolt",
      tone: "emerald",
    },
    {
      key: "quantity",
      label: "Total qty",
      value: totalQuantity,
      hint: "on this page",
      icon: "heroicons:cube",
      tone: "primary",
    },
    {
      key: "value",
      label: "Offer value",
      value: money(totalOfferValue),
      hint: "on this page",
      icon: "heroicons:banknotes",
      tone: "sky",
    },
  ];

  const sectorName = (id) => {
    const match = sectorOptions.find(
      (option) => String(option.value) === String(id),
    );
    return match?.label || asText(id);
  };

  const appliedSummary = [
    appliedFilters.q ? `Code: ${appliedFilters.q}` : null,
    appliedFilters.status
      ? `Status: ${
          STATUS_LABELS[statusKey(appliedFilters.status)] ||
          appliedFilters.status
        }`
      : null,
    appliedFilters.sectorId
      ? `Place: ${sectorName(appliedFilters.sectorId)}`
      : null,
    appliedFilters.dateFrom ? `From: ${appliedFilters.dateFrom}` : null,
    appliedFilters.dateTo ? `To: ${appliedFilters.dateTo}` : null,
  ].filter(Boolean);

  const columns = [
    {
      key: "tenderCode",
      header: "Tender Code",
      headerClassName: "whitespace-nowrap",
      cellClassName: "whitespace-nowrap",
      render: (row) => (
        <span
          className="font-semibold"
          title={asText(row.tenderCode) || undefined}
        >
          {row.tenderCode || "—"}
        </span>
      ),
    },
    {
      key: "tenderDate",
      header: "Date",
      headerClassName: "whitespace-nowrap",
      cellClassName: "whitespace-nowrap",
      render: (row) => dateText(row.tenderDate),
    },
    {
      key: "place",
      header: "Place",
      render: (row) => {
        const place = row.sector?.name || row.sectorName || "—";
        return (
          <span className="block max-w-[11rem] truncate" title={place}>
            {place}
          </span>
        );
      },
    },
    {
      key: "bidStartAt",
      header: "Bid Start",
      headerClassName: "whitespace-nowrap",
      cellClassName: "whitespace-nowrap",
      render: (row) => renderDateTime(row.bidStartAt),
    },
    {
      key: "bidEndAt",
      header: "Bid End",
      headerClassName: "whitespace-nowrap",
      cellClassName: "whitespace-nowrap",
      render: (row) => renderDateTime(row.bidEndAt),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <EggStatusPill status={row.status} />,
    },
    {
      key: "items_count",
      header: "Items",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => row.items_count ?? 0,
    },
    {
      key: "dealers_count",
      header: "Dealers",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => row.dealers_count ?? 0,
    },
    {
      key: "totalQuantity",
      header: "Total Qty",
      headerClassName: "hidden text-right xl:table-cell",
      cellClassName: "hidden text-right tabular-nums xl:table-cell",
      render: (row) => Number(row.totalQuantity || 0),
    },
    {
      key: "totalOfferValue",
      header: "Offer Value",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => money(row.totalOfferValue),
    },
    {
      key: "addedBy",
      header: "Created By",
      headerClassName: "hidden xl:table-cell",
      cellClassName: "hidden xl:table-cell",
      render: (row) =>
        row.addedByUser?.name || row.addedBy || row.createdByName || "—",
    },
    {
      key: "actions",
      header: "Action",
      render: (row) => (
        <EggRowActions row={row} actions={rowActions} onAction={handleAction} />
      ),
    },
  ];

  return (
    <EggPage
      eyebrow={activeModule.label}
      title={`${activeModule.tenderLabel}s`}
      subtitle="Create tenders, watch bids and message dealers."
      actions={
        <Renderer permissions={[tenderPermission.create]}>
          <Link
            to={`/${routes.tenderCreate}`}
            className={`btn-sm rounded-xl ${createFilterButtonClass}`}
          >
            <Icon icon="heroicons:plus" className="h-4 w-4" />
            Add Tender
          </Link>
        </Renderer>
      }
    >
      <EggStatTiles items={statItems} loading={loading} />

      <TenderFilters
        filters={filters}
        onChange={change}
        onSearch={search}
        onReset={reset}
        loading={loading}
        sectorOptions={sectorOptions}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <Icon
            icon="heroicons:exclamation-triangle"
            className="mt-0.5 h-4 w-4 flex-none"
          />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      ) : null}

      <EggTableShell
        loading={loading}
        onReload={reload}
        reloadLabel="Reload egg tenders"
        summary={
          <>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {pagination.totalRecords}{" "}
              {pagination.totalRecords === 1 ? "tender" : "tenders"}
            </span>
            {appliedSummary.length ? (
              <>
                <span
                  aria-hidden="true"
                  className="text-slate-300 dark:text-slate-600"
                >
                  •
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Filters
                </span>
                {appliedSummary.map((item, index) => (
                  <span
                    key={`${index}-${item}`}
                    className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {item}
                  </span>
                ))}
              </>
            ) : (
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                No filters applied
              </span>
            )}
          </>
        }
        footer={
          <TablePagination
            pagination={pagination}
            loadDeliveries={(page, limit) =>
              loadTenders(page, limit, appliedFilters)
            }
          />
        }
      >
        <EggTable
          columns={columns}
          data={rows}
          loading={loading}
          loadingMessage="Loading egg tenders…"
          emptyIcon="heroicons:document-text"
          emptyMessage="No egg tenders found"
          emptyHint="Try a different search or create a new tender."
        />
      </EggTableShell>
    </EggPage>
  );
}
