import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { EggButton, EggField } from "@/components/egg";
import Modal from "@/components/ui/Modal";
import { activeModule } from "@/constant/modules";
import EggBidService from "@/services/EggBidService";

const service = new EggBidService();

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 shadow-sm transition focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-primary-400 dark:focus:ring-primary-500/30";

const metaLabelClass =
  "text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500";

const metaValueClass = "text-xs font-medium text-slate-700 dark:text-slate-200";

/**
 * Small controlled modal that only edits the two manually owned bid fields.
 * Props: `{ open, setOpen, bid, onSaved }`.
 */
export default function EggBidEditModal({ open, setOpen, bid, onSaved }) {
  const [form, setForm] = useState({ bidQuantity: "", unitBidPrice: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm({
      bidQuantity: bid?.bidQuantity ?? "",
      unitBidPrice: bid?.unitBidPrice ?? "",
    });
  }, [open, bid]);

  const close = () => {
    if (savingRef.current) return;
    setOpen?.(false);
  };

  const update = (name, value) =>
    setForm((previous) => ({ ...previous, [name]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (savingRef.current || !bid?.id) return;

    const quantity = Number(form.bidQuantity);
    const price = Number(form.unitBidPrice);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Enter a valid bid quantity.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid bid price.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");

    try {
      await service.update(bid.id, {
        bidQuantity: quantity,
        unitBidPrice: price,
      });
      toast.success("Bid updated.");
      setOpen?.(false);
      onSaved?.();
    } catch (err) {
      const message = errorMessage(err, "Failed to update the bid.");
      setError(message);
      toast.error(message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Modal
      activeModal={open}
      onClose={close}
      title={`Edit ${activeModule.bidLabel}`}
      centered
      className="max-w-lg rounded-xl"
      themeClass="bg-primary-500"
      labelClass="hidden"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/60">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {bid?.dealerName || bid?.dealer?.tradeName || "Dealer"}
          </p>
          <div className="mt-2 flex flex-wrap items-start gap-x-6 gap-y-2">
            <div className="min-w-0">
              <p className={metaLabelClass}>Tender</p>
              <p className={metaValueClass}>{bid?.tenderCode || "—"}</p>
            </div>
            <div className="min-w-0">
              <p className={metaLabelClass}>Product</p>
              <p className={metaValueClass}>{bid?.productName || "—"}</p>
            </div>
            {bid?.dealerPhone ? (
              <div className="min-w-0">
                <p className={metaLabelClass}>Phone</p>
                <p className={metaValueClass}>{bid.dealerPhone}</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <EggField label="Bid Quantity" htmlFor="egg-bid-quantity" required>
            <input
              id="egg-bid-quantity"
              type="number"
              min="0"
              step="1"
              className={inputClass}
              value={form.bidQuantity}
              disabled={saving}
              onChange={(event) => update("bidQuantity", event.target.value)}
            />
          </EggField>

          <EggField label="Bid Price" htmlFor="egg-bid-price" required>
            <input
              id="egg-bid-price"
              type="number"
              min="0"
              step="0.01"
              className={inputClass}
              value={form.unitBidPrice}
              disabled={saving}
              onChange={(event) => update("unitBidPrice", event.target.value)}
            />
          </EggField>
        </div>

        {bid?.rawReply ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/60">
            <p className={metaLabelClass}>Raw reply</p>
            <p className="mt-0.5 break-words text-xs text-slate-600 dark:text-slate-300">
              {bid.rawReply}
            </p>
          </div>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-1">
          <EggButton
            variant="subtle"
            size="md"
            disabled={saving}
            onClick={close}
          >
            Cancel
          </EggButton>
          <EggButton
            type="submit"
            variant="primary"
            size="md"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save Bid"}
          </EggButton>
        </div>
      </form>
    </Modal>
  );
}
