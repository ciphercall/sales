import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  EggButton,
  EggPage,
  EggPanel,
  EggRowActions,
  EggStatTiles,
  EggStatusPill,
  EggTable,
  eggButtonClass,
} from "@/components/egg";
import Icon from "@/components/ui/Icon";
import Renderer from "@/components/ui/authorization/Renderer";
import { activeModule } from "@/constant/modules";
import permissions from "@/constant/permissions";
import AuthorizationService from "@/services/AuthorizationService";
import EggTenderService from "@/services/EggTenderService";
import EggBidEditModal from "./components/EggBidEditModal";

const service = new EggTenderService();
const tenderPermission = permissions.eggTender;
const bidPermission = permissions.eggBid;
const routes = activeModule.routes;
const authorization = new AuthorizationService();

const money = (value) => Number(value || 0).toFixed(2);
const numberText = (value) => Number(value || 0);
const dateText = (value) => (value ? String(value).slice(0, 10) : "—");
const dateTimeText = (value) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : parsed.toLocaleString();
};
const sourceText = (value) => {
  const key = String(value || "").toLowerCase();
  if (key === "rules") return "Rules";
  if (key === "manual") return "Manual";
  if (key === "ai") return "AI";
  return value || "—";
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const metaChipClass =
  "inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

const sourceChipClass =
  "inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";

const numberCellClass = "tabular-nums text-slate-700 dark:text-slate-300";

const mutedCellClass =
  "text-xs tabular-nums text-slate-500 dark:text-slate-400";

const priceInputClass =
  "w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right text-sm tabular-nums text-slate-900 shadow-sm transition focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-primary-400 dark:focus:ring-primary-500/30";

export default function EggTenderBids() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [priceDrafts, setPriceDrafts] = useState({});
  const [savingItemId, setSavingItemId] = useState(null);
  const [editingBid, setEditingBid] = useState(null);
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(0);

  const loadBoard = useCallback(async () => {
    if (!id) return;
    const request = ++requestRef.current;
    setLoading(true);
    setError("");
    try {
      const payload = await service.getBids(id);
      if (request !== requestRef.current) return;
      setBoard(payload || null);
      setPriceDrafts({});
    } catch (err) {
      if (request === requestRef.current)
        setError(errorMessage(err, "Failed to load the tender bid board."));
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBoard();
    return () => {
      requestRef.current += 1;
    };
  }, [loadBoard]);

  const tender = board?.tender || null;
  const items = useMemo(
    () => (Array.isArray(board?.items) ? board.items : []),
    [board],
  );
  const bids = useMemo(
    () => (Array.isArray(board?.bids) ? board.bids : []),
    [board],
  );

  const statusKey = String(tender?.status || "").toLowerCase();
  const canSelectPrice = authorization.canShow(tenderPermission.selectPrice);
  const priceEditable = statusKey === "running";

  const participatingDealers = new Set(
    bids
      .map((bid) => bid.dealerId ?? bid.dealer?.id)
      .filter((value) => value !== undefined && value !== null),
  ).size;

  const commitPrice = async (item) => {
    const draft = priceDrafts[item.id];
    if (draft === undefined) return;

    const price = draft === "" ? 0 : Number(draft);
    if (!Number.isFinite(price) || price < 0) {
      toast.error("Enter a valid selected price.");
      return;
    }
    if (Number(item.unitBidAcceptedPrice || 0) === price) return;

    setSavingItemId(item.id);
    try {
      await service.selectPrice(id, { tenderItemId: item.id, price });
      toast.success(`Selected price saved for ${item.productName || "item"}.`);
      await loadBoard();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to save the selected price."));
    } finally {
      setSavingItemId(null);
    }
  };

  const closeBid = async () => {
    const confirmation = await Swal.fire({
      title: "Close bidding?",
      text: "Dealers will no longer be able to bid on this tender.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Close bid",
    });
    if (!confirmation.isConfirmed) return;
    setBusy(true);
    try {
      await service.close(id);
      toast.success("Bidding closed.");
      await loadBoard();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to close the bidding."));
    } finally {
      setBusy(false);
    }
  };

  const finishTender = async () => {
    const confirmation = await Swal.fire({
      title: "Finish this tender?",
      text: "The tender will be locked with the selected prices.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Finish",
    });
    if (!confirmation.isConfirmed) return;
    setBusy(true);
    try {
      await service.finish(id);
      toast.success("Tender finished.");
      await loadBoard();
    } catch (err) {
      toast.error(errorMessage(err, "Failed to finish the tender."));
    } finally {
      setBusy(false);
    }
  };

  const bidActions = [
    {
      value: "edit",
      label: "Edit Bid",
      icon: "heroicons:pencil-square",
      permission: bidPermission.update,
    },
    {
      value: "message",
      label: "View Message",
      icon: "heroicons:chat-bubble-left-right",
      permission: permissions.eggMessage.read,
    },
  ];

  const handleBidAction = (action, bid) => {
    if (action === "edit") return setEditingBid(bid);
    if (action === "message") {
      const mobile = bid.dealerPhone || bid.dealer?.phone || "";
      return navigate(`/${routes.messages}?q=${encodeURIComponent(mobile)}`);
    }
    return undefined;
  };

  const statTiles = [
    {
      key: "items",
      label: "Items",
      value: items.length,
      icon: "heroicons:cube",
      tone: "amber",
    },
    {
      key: "dealers",
      label: "Dealers",
      value: participatingDealers,
      icon: "heroicons:users",
      tone: "sky",
    },
    {
      key: "bids",
      label: "Total Bids",
      value: board?.bidsCount ?? bids.length,
      icon: "heroicons:chart-bar",
      tone: "primary",
    },
    {
      key: "status",
      label: "Status",
      value: <EggStatusPill status={statusKey} label={tender?.status || "—"} />,
      tone: "emerald",
    },
  ];

  const itemColumns = [
    {
      key: "productName",
      header: "Product",
      render: (item) => (
        <span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {item.productName || "—"}
          </span>
          {item.shortName ? (
            <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">
              ({item.shortName})
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "quantity",
      header: "Quantity",
      render: (item) => (
        <span className={numberCellClass}>{numberText(item.quantity)}</span>
      ),
    },
    {
      key: "unitOfferPrice",
      header: "Offer Price",
      render: (item) => (
        <span className={numberCellClass}>{money(item.unitOfferPrice)}</span>
      ),
    },
    {
      key: "highestBid",
      header: "Highest Bid",
      render: (item) =>
        item.highestBid === null || item.highestBid === undefined ? (
          <span className={numberCellClass}>—</span>
        ) : (
          <span className={numberCellClass}>{money(item.highestBid)}</span>
        ),
    },
    {
      key: "bidsCount",
      header: "Total Bids",
      render: (item) => (
        <span className={numberCellClass}>{numberText(item.bidsCount)}</span>
      ),
    },
    {
      key: "selectedPrice",
      header: "Selected Price",
      render: (item) => {
        if (canSelectPrice && priceEditable) {
          return (
            <input
              type="number"
              min="0"
              step="0.01"
              className={priceInputClass}
              aria-label={`Selected price for ${item.productName || "item"}`}
              value={priceDrafts[item.id] ?? item.unitBidAcceptedPrice ?? ""}
              disabled={savingItemId === item.id}
              onChange={(event) =>
                setPriceDrafts((previous) => ({
                  ...previous,
                  [item.id]: event.target.value,
                }))
              }
              onBlur={() => commitPrice(item)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
            />
          );
        }
        return item.unitBidAcceptedPrice === null ||
          item.unitBidAcceptedPrice === undefined ? (
          <span className={numberCellClass}>—</span>
        ) : (
          <span className={numberCellClass}>
            {money(item.unitBidAcceptedPrice)}
          </span>
        );
      },
    },
    {
      key: "totalBidPrice",
      header: "Total Bid Price",
      render: (item) => (
        <span className={numberCellClass}>
          {money(item.totalBidPrice ?? item.acceptedTotalPrice)}
        </span>
      ),
    },
  ];

  const bidColumns = [
    {
      key: "id",
      header: "Bid Id",
      render: (bid) => (
        <span className="text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
          #{bid.id}
        </span>
      ),
    },
    {
      key: "dealer",
      header: "Dealer",
      render: (bid) => (
        <span>
          <span className="block font-semibold text-slate-900 dark:text-slate-100">
            {bid.dealerName || bid.dealer?.tradeName || "—"}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">
            {bid.dealerPhone || bid.dealer?.phone || "—"}
          </span>
        </span>
      ),
    },
    {
      key: "productName",
      header: "Product",
      render: (bid) => bid.productName || "—",
    },
    {
      key: "bidQuantity",
      header: "Bid Qty",
      render: (bid) => (
        <span className={numberCellClass}>{numberText(bid.bidQuantity)}</span>
      ),
    },
    {
      key: "unitBidPrice",
      header: "Bid Price",
      render: (bid) => (
        <span className={numberCellClass}>{money(bid.unitBidPrice)}</span>
      ),
    },
    {
      key: "totalBidPrice",
      header: "Total",
      render: (bid) => (
        <span className={numberCellClass}>{money(bid.totalBidPrice)}</span>
      ),
    },
    {
      key: "parseSource",
      header: "Source",
      render: (bid) => (
        <span className={sourceChipClass}>{sourceText(bid.parseSource)}</span>
      ),
    },
    {
      key: "parseConfidence",
      header: "Confidence",
      render: (bid) =>
        bid.parseConfidence === null || bid.parseConfidence === undefined ? (
          <span className={numberCellClass}>—</span>
        ) : (
          <span className={numberCellClass}>
            {`${Math.round(Number(bid.parseConfidence))}%`}
          </span>
        ),
    },
    {
      key: "needsReview",
      header: "Review",
      render: (bid) => (
        <EggStatusPill status={bid.needsReview ? "review" : "reviewed"} />
      ),
    },
    {
      key: "createdAt",
      header: "Received",
      render: (bid) => (
        <span className={mutedCellClass}>{dateTimeText(bid.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      render: (bid) => (
        <EggRowActions
          row={bid}
          actions={bidActions}
          onAction={handleBidAction}
        />
      ),
    },
  ];

  return (
    <EggPage
      eyebrow={tender?.tenderCode || "—"}
      title={`${activeModule.tenderLabel} Bid Board`}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <span className={metaChipClass}>
            <Icon icon="heroicons:calendar" className="h-3.5 w-3.5" />
            {dateText(tender?.tenderDate)}
          </span>
          <span
            aria-hidden="true"
            className="text-slate-300 dark:text-slate-600"
          >
            ·
          </span>
          <span className={metaChipClass}>
            <Icon icon="heroicons:map-pin" className="h-3.5 w-3.5" />
            {tender?.sector?.name || "—"}
          </span>
        </span>
      }
      actions={
        <>
          <EggButton
            variant="subtle"
            size="sm"
            icon="heroicons:arrow-left"
            onClick={() => navigate(`/${routes.tenders}`)}
          >
            Back
          </EggButton>
          <Renderer permissions={[tenderPermission.print]}>
            <Link
              to={`/_print/egg-tender-bids-print/${id}`}
              className={eggButtonClass("subtle")}
            >
              <Icon icon="heroicons:printer" className="h-4 w-4" />
              Print
            </Link>
          </Renderer>
          <Renderer permissions={[tenderPermission.status]}>
            {!tender?.finished && statusKey !== "closed" ? (
              <EggButton
                variant="warning"
                size="sm"
                icon="heroicons:lock-closed"
                disabled={busy}
                onClick={closeBid}
              >
                Close Bid
              </EggButton>
            ) : null}
            {statusKey === "closed" && !tender?.finished ? (
              <EggButton
                variant="success"
                size="sm"
                icon="heroicons:check-circle"
                disabled={busy}
                onClick={finishTender}
              >
                Finish
              </EggButton>
            ) : null}
          </Renderer>
        </>
      }
    >
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <EggStatTiles items={statTiles} loading={loading} />

      <EggPanel
        title="Tender Items"
        subtitle="Offer price, highest bid and the selected accepted price."
        actions={
          <EggButton
            variant="subtle"
            size="sm"
            icon="heroicons:arrow-path"
            iconClassName={loading ? "animate-spin" : undefined}
            disabled={loading}
            onClick={loadBoard}
            aria-label="Reload tender items"
            title="Reload tender items"
          >
            Reload
          </EggButton>
        }
        bodyClassName="p-0"
        className="overflow-hidden"
      >
        <EggTable
          columns={itemColumns}
          data={items}
          rowKey="id"
          loading={loading}
          emptyMessage="No items on this tender"
          emptyHint="Add products to the tender to start collecting dealer bids."
          emptyIcon="heroicons:cube"
          maxHeightClass="max-h-[46vh]"
        />
      </EggPanel>

      <EggPanel
        title="Latest Bids"
        subtitle="Parsed dealer replies, review state and row actions."
        actions={
          <EggButton
            variant="subtle"
            size="sm"
            icon="heroicons:arrow-path"
            iconClassName={loading ? "animate-spin" : undefined}
            disabled={loading}
            onClick={loadBoard}
            aria-label="Reload bids"
            title="Reload bids"
          >
            Reload
          </EggButton>
        }
        bodyClassName="p-0"
        className="overflow-hidden"
      >
        <EggTable
          columns={bidColumns}
          data={bids}
          rowKey="id"
          loading={loading}
          emptyMessage="No bids received yet"
          emptyHint="Dealer replies will appear here once they are parsed."
          emptyIcon="heroicons:inbox"
        />
      </EggPanel>

      <EggBidEditModal
        open={Boolean(editingBid)}
        setOpen={() => setEditingBid(null)}
        bid={editingBid}
        onSaved={loadBoard}
      />
    </EggPage>
  );
}
