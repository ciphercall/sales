import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import Select from "react-select";
import { EggButton, EggField } from "@/components/egg";
import Modal from "@/components/ui/Modal";
import EggMessageService from "@/services/EggMessageService";
import EggTenderService from "@/services/EggTenderService";

const messageService = new EggMessageService();
const tenderService = new EggTenderService();

const SELECT_STYLES = {
  // The shared Modal uses z-[99999]; the select menu must sit above it.
  menuPortal: (base) => ({ ...base, zIndex: 100000 }),
  control: (base) => ({ ...base, minHeight: 38 }),
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const notesText = (notes) => {
  if (notes === null || notes === undefined) return "";
  return typeof notes === "string" ? notes : JSON.stringify(notes);
};

/**
 * Resolves a badly parsed (or unmatched) SMS message into a real bid.
 * Props: `{ open, setOpen, message, dealerOptions, onResolved }`.
 */
export default function FixBidModal({
  open,
  setOpen,
  message,
  dealerOptions = [],
  onResolved,
}) {
  const [form, setForm] = useState({
    tenderId: "",
    tenderItemId: "",
    dealerId: "",
    unitBidPrice: "",
    bidQuantity: "",
  });
  const [tenders, setTenders] = useState([]);
  const [itemOptions, setItemOptions] = useState([]);
  const [internalDealers, setInternalDealers] = useState([]);
  const [loadingTenders, setLoadingTenders] = useState(false);
  const [loadingItems, setLoadingItems] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const savingRef = useRef(false);

  useEffect(() => {
    if (!open) return undefined;
    setError("");
    setForm({
      tenderId: message?.tenderId ?? "",
      tenderItemId: message?.tenderItemId ?? "",
      dealerId: message?.dealerId ?? "",
      unitBidPrice: message?.price ?? "",
      bidQuantity: message?.qty ?? "",
    });

    let active = true;
    setLoadingTenders(true);
    tenderService
      .getAll({ limit: 200 })
      .then((result) => {
        if (!active) return;
        setTenders(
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
        if (active) setTenders([]);
      })
      .finally(() => {
        if (active) setLoadingTenders(false);
      });

    return () => {
      active = false;
    };
  }, [open, message]);

  // Tender item choices depend on the selected tender.
  useEffect(() => {
    if (!open || !form.tenderId) {
      setItemOptions([]);
      return undefined;
    }

    let active = true;
    setLoadingItems(true);
    tenderService
      .getOne(form.tenderId)
      .then((tender) => {
        if (!active) return;
        setItemOptions(
          (Array.isArray(tender?.items) ? tender.items : []).map((item) => ({
            value: item.id,
            label:
              item.productName ||
              item.product?.productName ||
              `Item #${item.id}`,
          })),
        );
      })
      .catch(() => {
        if (active) setItemOptions([]);
      })
      .finally(() => {
        if (active) setLoadingItems(false);
      });

    return () => {
      active = false;
    };
  }, [open, form.tenderId]);

  // The page normally passes the dealer list; keep the modal standalone anyway.
  useEffect(() => {
    if (!open || (dealerOptions && dealerOptions.length)) return undefined;

    let active = true;
    tenderService
      .getOptions()
      .then((options) => {
        if (!active) return;
        const dealers = Array.isArray(options?.dealers) ? options.dealers : [];
        setInternalDealers(
          dealers.map((dealer) => ({
            value: dealer.id,
            label: dealer.tradeName || `#${dealer.id}`,
          })),
        );
      })
      .catch(() => {
        if (active) setInternalDealers([]);
      });

    return () => {
      active = false;
    };
  }, [open, dealerOptions]);

  const dealers =
    dealerOptions && dealerOptions.length ? dealerOptions : internalDealers;

  const update = (name, value) =>
    setForm((previous) => ({ ...previous, [name]: value }));

  const close = () => {
    if (savingRef.current) return;
    setOpen?.(false);
  };

  const price = Number(form.unitBidPrice);
  const quantity = Number(form.bidQuantity);
  const canSubmit =
    Boolean(form.tenderId) &&
    Boolean(form.tenderItemId) &&
    Boolean(form.dealerId) &&
    Number.isFinite(price) &&
    price > 0 &&
    Number.isFinite(quantity) &&
    quantity > 0 &&
    !saving;

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit || savingRef.current || !message?.id) return;

    savingRef.current = true;
    setSaving(true);
    setError("");

    try {
      await messageService.resolveBid(message.id, {
        tenderId: form.tenderId,
        tenderItemId: form.tenderItemId,
        dealerId: form.dealerId,
        unitBidPrice: price,
        bidQuantity: quantity,
      });
      toast.success("Bid resolved from the SMS message.");
      setOpen?.(false);
      onResolved?.();
    } catch (err) {
      const text = errorMessage(
        err,
        "Failed to resolve the message into a bid.",
      );
      setError(text);
      toast.error(text);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const selectedTender =
    tenders.find((option) => String(option.value) === String(form.tenderId)) ||
    null;
  const selectedItem =
    itemOptions.find(
      (option) => String(option.value) === String(form.tenderItemId),
    ) || null;
  const selectedDealer =
    dealers.find((option) => String(option.value) === String(form.dealerId)) ||
    null;

  return (
    <Modal
      activeModal={open}
      onClose={close}
      title="Fix Bid"
      centered
      className="max-w-3xl rounded-xl"
      themeClass="bg-primary-500"
      labelClass="hidden"
    >
      <form onSubmit={submit} className="text-sm">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 break-words text-sm font-semibold text-slate-900 dark:text-slate-100">
              {message?.dealerName || "Unmatched dealer"}
            </p>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {message?.mobile || "—"}
            </span>
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {message?.message || "No message body."}
          </p>
        </div>

        <div className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Tender
          </p>
          <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
            <EggField label="Tender" htmlFor="fix-bid-tender" required>
              <Select
                inputId="fix-bid-tender"
                className="react-select select-control"
                classNamePrefix="select"
                options={tenders}
                value={selectedTender}
                onChange={(option) =>
                  setForm((previous) => ({
                    ...previous,
                    tenderId: option?.value ?? "",
                    tenderItemId: "",
                  }))
                }
                isLoading={loadingTenders}
                isDisabled={saving}
                isClearable
                isSearchable
                placeholder="Search tender"
                menuPortalTarget={document.body}
                styles={SELECT_STYLES}
                maxMenuHeight={240}
              />
            </EggField>

            <EggField label="Tender Item" htmlFor="fix-bid-item" required>
              <Select
                inputId="fix-bid-item"
                className="react-select select-control"
                classNamePrefix="select"
                options={itemOptions}
                value={selectedItem}
                onChange={(option) =>
                  update("tenderItemId", option?.value ?? "")
                }
                isLoading={loadingItems}
                isDisabled={saving || !form.tenderId}
                isClearable
                isSearchable
                placeholder={
                  form.tenderId ? "Select item" : "Select a tender first"
                }
                menuPortalTarget={document.body}
                styles={SELECT_STYLES}
                maxMenuHeight={240}
              />
            </EggField>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Bid
          </p>
          <div className="mt-2 grid grid-cols-1 gap-3 md:grid-cols-2">
            <EggField label="Dealer" htmlFor="fix-bid-dealer" required>
              <Select
                inputId="fix-bid-dealer"
                className="react-select select-control"
                classNamePrefix="select"
                options={dealers}
                value={selectedDealer}
                onChange={(option) => update("dealerId", option?.value ?? "")}
                isDisabled={saving}
                isClearable
                isSearchable
                placeholder="Search dealer"
                menuPortalTarget={document.body}
                styles={SELECT_STYLES}
                maxMenuHeight={240}
              />
            </EggField>

            <div className="grid grid-cols-2 gap-2">
              <EggField label="Price" htmlFor="fix-bid-price" required>
                <input
                  id="fix-bid-price"
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control py-2 tabular-nums"
                  value={form.unitBidPrice}
                  disabled={saving}
                  onChange={(event) =>
                    update("unitBidPrice", event.target.value)
                  }
                />
              </EggField>
              <EggField label="Qty" htmlFor="fix-bid-quantity" required>
                <input
                  id="fix-bid-quantity"
                  type="number"
                  min="0"
                  step="1"
                  className="form-control py-2 tabular-nums"
                  value={form.bidQuantity}
                  disabled={saving}
                  onChange={(event) =>
                    update("bidQuantity", event.target.value)
                  }
                />
              </EggField>
            </div>
          </div>
        </div>

        {message?.parseNotes ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Parse notes: {notesText(message.parseNotes)}
          </p>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-700">
          <EggButton
            type="button"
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
            disabled={!canSubmit}
          >
            {saving ? "Saving..." : "Create Bid"}
          </EggButton>
        </div>
      </form>
    </Modal>
  );
}
