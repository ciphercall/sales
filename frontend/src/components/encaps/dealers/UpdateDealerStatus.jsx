import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import { StatusBadge } from "@/components/table";
import DealerService from "@/services/DealerService";

const UpdateDealerStatus = ({
  details,
  onSuccess,
  onOpen,
  label,
  open: externalOpen,
  setOpen: externalSetOpen,
  hideTrigger = false,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const setOpen = externalSetOpen ?? setInternalOpen;
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (details) setStatus(details.status || "");
  }, [details]);
  useEffect(() => {
    if (open) {
      setError("");
      onOpen?.();
    }
  }, [open]);

  const close = () => {
    if (!loading) setOpen(false);
  };
  async function onConfirm(event) {
    event.preventDefault();
    if (loading || !details?.id || !status) return;
    setLoading(true);
    setError("");
    try {
      await new DealerService().updateStatus(details.id, status);
      setOpen(false);
      await onSuccess?.();
      toast.success("Status updated successfully");
    } catch (err) {
      const errors = Object.values(err?.response?.data?.errors || {})
        .flat()
        .join(" ");
      setError(
        errors || err?.response?.data?.message || "Status update failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {!hideTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Change dealer status"
        >
          <StatusBadge status={label} />
        </button>
      )}
      <Modal
        activeModal={open}
        onClose={close}
        title="Update Dealer Status"
        centered
        className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
        themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        labelClass="hidden"
      >
        <form onSubmit={onConfirm}>
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-600 dark:bg-slate-900/40">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">
                {details?.tradeName || "Dealer"}
              </span>
              <StatusBadge status={details?.status || label} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <span>Dealer Code: {details?.dealerCode || "—"}</span>
              <span>Group: {details?.dealerGroup || "—"}</span>
              <span>Phone: {details?.phone || "—"}</span>
              <span>Trade License: {details?.tradeLicenseNo || "—"}</span>
            </div>
          </div>
          <fieldset
            className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
            disabled={loading || !details}
          >
            <legend className="px-2 text-sm font-semibold">
              Select Status
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {["active", "inactive"].map((value) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${status === value ? "border-teal-500 bg-teal-50 dark:bg-teal-900/30" : "border-slate-200 dark:border-slate-600"}`}
                >
                  <input
                    type="radio"
                    name="dealer_status"
                    value={value}
                    checked={status === value}
                    onChange={() => setStatus(value)}
                  />
                  <StatusBadge status={value} />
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
              disabled={loading || !details?.id || !status}
              className="btn btn-sm bg-teal-700 text-white disabled:opacity-50"
            >
              {loading ? "Updating..." : "Update Status"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};

export default UpdateDealerStatus;
