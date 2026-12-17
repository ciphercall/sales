import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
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
import { activeModule } from "@/constant/modules";
import permissions from "@/constant/permissions";
import EggBidEditModal from "@/pages/egg-tenders/components/EggBidEditModal";
import EggBidService from "@/services/EggBidService";
import EggTenderService from "@/services/EggTenderService";
import { handleSidebarCollapsed } from "@/store/layout";
import BidFilters from "./components/BidFilters";

const bidService = new EggBidService();
const tenderService = new EggTenderService();
const bidPermission = permissions.eggBid;

const emptyFilters = () => ({
  q: "",
  tenderId: "",
  dealerId: "",
  needsReview: "",
  parseSource: "",
  dateFrom: "",
  dateTo: "",
});

const money = (value) => Number(value || 0).toFixed(2);
const numberText = (value) => Number(value || 0);
const dateTimeText = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString();
};

const SOURCE_LABELS = { rules: "Rules", manual: "Manual", ai: "AI" };

const SOURCE_TONES = {
  rules:
    "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
  manual:
    "border-primary-200 bg-primary-50 text-primary-600 dark:border-primary-500/30 dark:bg-primary-500/10 dark:text-primary-300",
  ai: "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300",
};

const SOURCE_FALLBACK_TONE =
  "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

const sourceText = (value) => {
  const key = String(value || "").toLowerCase();
  return SOURCE_LABELS[key] || value || "—";
};

const confidenceValue = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
};

const confidenceBarTone = (percent) => {
  if (percent >= 80) return "bg-emerald-500 dark:bg-emerald-400";
  if (percent >= 50) return "bg-amber-500 dark:bg-amber-400";
  return "bg-rose-500 dark:bg-rose-400";
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function SourceChip({ value }) {
  const key = String(value || "").toLowerCase();
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
        SOURCE_TONES[key] || SOURCE_FALLBACK_TONE
      }`}
    >
      {sourceText(value)}
    </span>
  );
}

/**
 * Shared list for `/egg-bids` and `/egg-sale-bids`.
 * `mode === "sale"` only pins `sale: true` on the existing query.
 */
export default function EggBidIndex({ mode = "all" }) {
  const dispatch = useDispatch();
  const saleMode = mode === "sale";

  const [filters, setFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const filtersRef = useRef(filters);
  const requestRef = useRef(0);

  const [bids, setBids] = useState([]);
  const [tenderOptions, setTenderOptions] = useState([]);
  const [dealerOptions, setDealerOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editingBid, setEditingBid] = useState(null);
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });

  const loadBids = useCallback(
    async (page = 1, limit = 50, selectedFilters = filtersRef.current) => {
      const request = ++requestRef.current;
      setLoading(true);
      setError("");
      try {
        const result = await bidService.getAll({
          ...selectedFilters,
          sale: saleMode ? true : undefined,
          page,
          limit,
        });
        if (request !== requestRef.current) return;
        const meta = result?.meta || {};
        const currentPage = Number(meta.current_page ?? page) || 1;
        const perPage = Number(meta.per_page ?? limit) || limit;
        const total = Number(meta.total ?? result?.data?.length ?? 0);
        setBids(result?.data || []);
        setAppliedFilters(selectedFilters);
        setPagination({
          first: (currentPage - 1) * perPage,
          rows: perPage,
          page: currentPage - 1,
          totalRecords: total,
        });
      } catch (err) {
        if (request === requestRef.current)
          setError(errorMessage(err, "Failed to load egg bids."));
      } finally {
        if (request === requestRef.current) setLoading(false);
      }
    },
    [saleMode],
  );

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    loadBids();
    return () => {
      requestRef.current += 1;
    };
  }, [loadBids]);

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
            label: `${dealer.tradeName || `#${dealer.id}`}${
              dealer.dealerCode ? ` · ${dealer.dealerCode}` : ""
            }`,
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

  const search = () => loadBids(1, pagination.rows, filters);

  const reset = () => {
    const value = emptyFilters();
    setFilters(value);
    filtersRef.current = value;
    loadBids(1, pagination.rows, value);
  };

  const reload = () =>
    loadBids(pagination.page + 1, pagination.rows, appliedFilters);

  const markSale = async (row) => {
    const confirmation = await Swal.fire({
      title: "Mark this bid as a sale?",
      text: `Bid #${row.id} for ${row.dealerName || "dealer"} will be booked as a sale.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Mark sale",
    });
    if (!confirmation.isConfirmed) return;
    try {
      const result = await bidService.markSale(row.id);
      if (result?.success === false)
        throw new Error(result.message || "Mark sale failed.");
      toast.success("Bid marked as a sale.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to mark the bid as a sale."));
    }
  };

  const deleteBid = async (row) => {
    const confirmation = await Swal.fire({
      title: `Delete bid #${row.id}?`,
      text: "This cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!confirmation.isConfirmed) return;
    try {
      const result = await bidService.remove(row.id);
      if (result?.success === false)
        throw new Error(result.message || "Delete failed.");
      toast.success("Bid deleted.");
      reload();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to delete the bid."));
    }
  };

  const handleAction = (action, row) => {
    if (action === "edit") return setEditingBid(row);
    if (action === "sale") return markSale(row);
    if (action === "delete") return deleteBid(row);
    return undefined;
  };

  const rowActions = [
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: bidPermission.update,
    },
    {
      value: "sale",
      label: "Mark Sale",
      icon: "heroicons:shopping-cart",
      permission: bidPermission.sale,
      isVisible: (row) => !row.sale,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons:trash",
      permission: bidPermission.delete,
      danger: true,
    },
  ];

  // Presentation-only aggregates derived from the page that is already loaded.
  const stats = useMemo(() => {
    const rows = Array.isArray(bids) ? bids : [];
    let needsReview = 0;
    let markedSale = 0;
    let value = 0;

    rows.forEach((bid) => {
      if (bid?.needsReview) needsReview += 1;
      if (bid?.sale) markedSale += 1;
      const amount = Number(bid?.totalBidPrice || 0);
      value += Number.isFinite(amount) ? amount : 0;
    });

    return { needsReview, markedSale, value: money(value) };
  }, [bids]);

  const statItems = [
    {
      key: "total",
      label: "Total bids",
      value: pagination.totalRecords,
      hint: "matching filters",
      icon: "heroicons:chat-bubble-left-right",
      tone: "amber",
    },
    {
      key: "review",
      label: "Needs review",
      value: stats.needsReview,
      hint: "on this page",
      icon: "heroicons:exclamation-triangle",
      tone: "amber",
    },
    {
      key: "sale",
      label: "Marked sale",
      value: stats.markedSale,
      hint: "on this page",
      icon: "heroicons:shopping-cart",
      tone: "emerald",
    },
    {
      key: "value",
      label: "Bid value",
      value: stats.value,
      hint: "on this page",
      icon: "heroicons:banknotes",
      tone: "sky",
    },
  ];

  const appliedSummary = useMemo(() => {
    const tender = tenderOptions.find(
      (option) => String(option.value) === String(appliedFilters.tenderId),
    );
    const dealer = dealerOptions.find(
      (option) => String(option.value) === String(appliedFilters.dealerId),
    );

    return [
      appliedFilters.q ? `Search: ${appliedFilters.q}` : null,
      appliedFilters.tenderId
        ? `Tender: ${tender?.label || `#${appliedFilters.tenderId}`}`
        : null,
      appliedFilters.dealerId
        ? `Dealer: ${dealer?.label || `#${appliedFilters.dealerId}`}`
        : null,
      appliedFilters.needsReview
        ? `Review: ${
            appliedFilters.needsReview === "1" ? "Needs review" : "Reviewed"
          }`
        : null,
      appliedFilters.parseSource
        ? `Source: ${sourceText(appliedFilters.parseSource)}`
        : null,
      appliedFilters.dateFrom ? `From: ${appliedFilters.dateFrom}` : null,
      appliedFilters.dateTo ? `To: ${appliedFilters.dateTo}` : null,
    ].filter(Boolean);
  }, [appliedFilters, tenderOptions, dealerOptions]);

  const columns = [
    {
      key: "id",
      header: "Bid Id",
      headerClassName: "hidden xl:table-cell",
      cellClassName: "hidden whitespace-nowrap xl:table-cell",
      render: (row) => <span className="font-semibold">#{row.id}</span>,
    },
    {
      key: "tenderCode",
      header: "Tender",
      cellClassName: "whitespace-nowrap",
      render: (row) => row.tenderCode || "—",
    },
    {
      key: "product",
      header: "Product",
      render: (row) => (
        <span className="block">
          <span className="block font-semibold text-slate-900 dark:text-slate-100">
            {row.productName || "—"}
          </span>
          {row.shortName ? (
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {row.shortName}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "dealer",
      header: "Dealer",
      render: (row) => (
        <span className="block">
          <span className="block font-semibold text-slate-900 dark:text-slate-100">
            {row.dealerName || "—"}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {row.dealerCode || row.dealerPhone || "—"}
          </span>
        </span>
      ),
    },
    {
      key: "bidQuantity",
      header: "Bid Qty",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => numberText(row.bidQuantity),
    },
    {
      key: "unitBidPrice",
      header: "Bid Price",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => money(row.unitBidPrice),
    },
    {
      key: "totalBidPrice",
      header: "Total",
      headerClassName: "text-right",
      cellClassName: "text-right tabular-nums",
      render: (row) => money(row.totalBidPrice),
    },
    {
      key: "parseSource",
      header: "Source",
      headerClassName: "hidden xl:table-cell",
      cellClassName: "hidden xl:table-cell",
      render: (row) => <SourceChip value={row.parseSource} />,
    },
    {
      key: "parseConfidence",
      header: "Confidence",
      headerClassName: "hidden text-right xl:table-cell",
      cellClassName:
        "hidden whitespace-nowrap text-right tabular-nums xl:table-cell",
      render: (row) => {
        const percent = confidenceValue(row.parseConfidence);
        if (percent === null) return "—";
        return (
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-12 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
            >
              <span
                className={`block h-full rounded-full ${confidenceBarTone(percent)}`}
                style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
              />
            </span>
            <span>{percent}%</span>
          </span>
        );
      },
    },
    {
      key: "needsReview",
      header: "Review",
      render: (row) =>
        row.needsReview ? (
          <EggStatusPill status="review" />
        ) : (
          <EggStatusPill status="reviewed" />
        ),
    },
    {
      key: "sale",
      header: "Sale",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden lg:table-cell",
      render: (row) => <EggStatusPill status={row.sale ? "sold" : "unsold"} />,
    },
    {
      key: "createdAt",
      header: "Received",
      cellClassName: "whitespace-nowrap",
      render: (row) => dateTimeText(row.createdAt),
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
      title={saleMode ? "Sale Bids" : "Egg Bids"}
      subtitle={
        saleMode
          ? "Egg bids that were already booked as sales."
          : "Bids parsed from dealer SMS replies."
      }
    >
      <EggStatTiles items={statItems} loading={loading} />

      <BidFilters
        filters={filters}
        onChange={change}
        onSearch={search}
        onReset={reset}
        loading={loading}
        tenderOptions={tenderOptions}
        dealerOptions={dealerOptions}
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
        reloadLabel="Reload egg bids"
        summary={
          <>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {pagination.totalRecords}{" "}
              {pagination.totalRecords === 1 ? "bid" : "bids"}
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
              loadBids(page, limit, appliedFilters)
            }
          />
        }
      >
        <EggTable
          columns={columns}
          data={bids}
          loading={loading}
          loadingMessage="Loading egg bids…"
          emptyIcon="heroicons:chat-bubble-left-right"
          emptyMessage={saleMode ? "No sale bids found" : "No egg bids found"}
          emptyHint={
            saleMode
              ? "Bids marked as a sale will show up here."
              : "Try widening the dates or clearing the filters."
          }
        />
      </EggTableShell>

      <EggBidEditModal
        open={Boolean(editingBid)}
        setOpen={() => setEditingBid(null)}
        bid={editingBid}
        onSaved={reload}
      />
    </EggPage>
  );
}
