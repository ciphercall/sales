import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import Modal from "@/components/ui/Modal";
import { StatusBadge } from "@/components/table";
import SalesOrderService from "@/services/SalesOrderService";

import DealerService from "@/services/DealerService";

const statusOptions = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Declined", value: "declined" },
];

export default function UpdateSalesOrderStatus({
  details,
  onSuccess,
  onOpen,
  label,
  open: externalOpen,
  setOpen: externalSetOpen,
  hideTrigger = false,
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = externalSetOpen ?? setInternalOpen;
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const [dealerBalance, setDealerBalance] = useState("Loading…");
  useEffect(() => {
    if (!open) return;
    let active = true;
    setDealerBalance("Loading…");
    const id = details?.dealer?.id || details?.dealerId;
    if (id)
      new DealerService()
        .getDealerBalance(id)
        .then((result) => {
          if (active) setDealerBalance(result?.balance ?? "0.00");
        })
        .catch(() => {
          if (active) setDealerBalance("Unavailable");
        });
    else setDealerBalance("No Dealer Selected");
    return () => {
      active = false;
    };
  }, [open, details?.dealer?.id, details?.dealerId]);
  useEffect(() => {
    if (open) {
      setStatus(String(details?.status || "").toLowerCase());
      setError("");
    }
  }, [details, open]);
  useEffect(() => {
    if (open) onOpen?.();
  }, [open]);
  const close = () => {
    if (!loading) setOpen(false);
  };
  async function confirm(event) {
    event.preventDefault();
    if (
      busy.current ||
      !details?.id ||
      !statusOptions.some((option) => option.value === status)
    )
      return;
    busy.current = true;
    setLoading(true);
    setError("");
    const alertOptions = {
      target: event.currentTarget,
      didOpen: () => {
        const container = Swal.getContainer();
        if (container) container.style.zIndex = "100000";
      },
      confirmButtonColor: "#0f766e",
    };
    try {
      const selected = statusOptions.find((option) => option.value === status);
      const confirmation = await Swal.fire({
        ...alertOptions,
        title: "Update sales order status?",
        text: `${details.saleId || `Sales Order #${details.id}`} will be marked ${selected.label}. Are you sure?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Yes, update status",
        cancelButtonText: "Cancel",
        focusCancel: true,
      });
      if (!confirmation.isConfirmed) return;
      const response = await new SalesOrderService().updateStatus(
        details.id,
        status,
      );
      if (response?.success === false)
        throw new Error(response.message || "Status update failed.");
      await Swal.fire({
        ...alertOptions,
        title: "Status updated",
        text: response?.message || "Sales booking status updated successfully.",
        icon: "success",
      });
      setOpen(false);
      await onSuccess?.();
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Could not update sales order status.";
      setError(message);
      await Swal.fire({
        ...alertOptions,
        title: "Status update failed",
        text: message,
        icon: "error",
      });
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }
  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          aria-label="Change sales order status"
          onClick={() => setOpen(true)}
        >
          <StatusBadge status={label} />
        </button>
      )}
      <Modal
        activeModal={open}
        onClose={close}
        centered
        title="Update Sales Order Status"
        labelClass="hidden"
        className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
        themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
      >
        <form onSubmit={confirm}>
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-600">
            <div>
              <p className="font-semibold">
                {details?.saleId || `Sales Order #${details?.id || ""}`}
              </p>
              <p className="mt-2 text-sm">
                Amount: {details?.totalAmount ?? "—"}
                <br />
                Dealer Balance: {dealerBalance}
              </p>
            </div>
            <StatusBadge status={label} />
          </div>
          <fieldset
            disabled={loading || !details?.id}
            className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
          >
            <legend className="px-2 text-sm font-semibold">
              Select Status
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {statusOptions.map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${status === option.value ? "border-teal-500 bg-teal-50 dark:bg-teal-900/30" : "border-slate-200 dark:border-slate-600"}`}
                >
                  <input
                    type="radio"
                    name="sales_order_status"
                    aria-label={option.label}
                    value={option.value}
                    checked={status === option.value}
                    onChange={() => setStatus(option.value)}
                  />
                  <StatusBadge status={option.label} />
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="mt-3 text-danger-500">
              {error}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
            <button
              type="button"
              disabled={loading}
              onClick={close}
              className="btn btn-sm border border-slate-300 dark:border-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                loading ||
                !details?.id ||
                !statusOptions.some((option) => option.value === status)
              }
              className="btn btn-sm bg-teal-700 text-white disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
