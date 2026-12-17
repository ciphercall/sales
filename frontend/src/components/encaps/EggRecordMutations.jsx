import { useState } from "react";
import { toast } from "react-toastify";
import { StatusBadge } from "@/components/table";
import Modal from "@/components/ui/Modal";
import StatusChangeModal from "@/components/ui/StatusChangeModal";
import AuthorizationService from "@/services/AuthorizationService";

const statusOptions = ["approved", "declined", "pending"].map((value) => ({
  value,
}));
const mutationError = (error, fallback) =>
  Object.values(error?.response?.data?.errors || {})
    .flat()
    .join(" ") ||
  error?.response?.data?.message ||
  fallback;

export function EggRecordStatus({
  row,
  recordId,
  statusId = row.id,
  title,
  permission,
  service,
  onReload,
  onClose,
}) {
  const currentStatus = statusOptions.some(({ value }) => value === row.status)
    ? row.status
    : "";
  const [status, setStatus] = useState(() => (onClose ? currentStatus : null));
  const close = () => {
    setStatus(null);
    onClose?.();
  };
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const badge = <StatusBadge status={row.status || "—"} />;

  async function submit(event) {
    event.preventDefault();
    if (saving || !statusOptions.some(({ value }) => value === status)) return;
    setSaving(true);
    setError("");
    try {
      await service.updateStatus(statusId, status);
      close();
      toast.success("Status updated successfully");
      await onReload();
    } catch (error) {
      setError(
        mutationError(error, `Could not update ${title.toLowerCase()} status.`),
      );
    } finally {
      setSaving(false);
    }
  }

  if (!new AuthorizationService().canShow(permission)) return badge;
  return (
    <>
      {!onClose && (
        <button
          type="button"
          aria-label={`Change ${title.toLowerCase()} status`}
          onClick={() => {
            setError("");
            setStatus(currentStatus);
          }}
        >
          {badge}
        </button>
      )}
      {status !== null && (
        <StatusChangeModal
          title={`Update ${title} Status`}
          onClose={close}
          onSubmit={submit}
          options={statusOptions}
          status={status}
          onChange={setStatus}
          saving={saving}
          error={error}
        >
          <RecordSummary row={row} recordId={recordId} />
        </StatusChangeModal>
      )}
    </>
  );
}

function RecordSummary({ row, recordId }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <span className="font-semibold">{recordId || row.id}</span>
      <StatusBadge status={row.status || "—"} />
    </div>
  );
}

export function EggRecordDelete({
  row,
  recordId,
  title,
  service,
  onClose,
  onReload,
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function confirm(event) {
    event.preventDefault();
    if (deleting) return;
    setDeleting(true);
    setError("");
    try {
      await service.delete(row.id);
      onClose();
      toast.success(`${title} deleted successfully`);
      await onReload();
    } catch (error) {
      setError(
        mutationError(error, `Could not delete the ${title.toLowerCase()}.`),
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      activeModal
      centered
      onClose={() => {
        if (!deleting) onClose();
      }}
      title={`Delete ${title}`}
      labelClass="hidden"
      className="max-w-lg !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
      themeClass="bg-red-700 dark:bg-red-950"
    >
      <form onSubmit={confirm}>
        <RecordSummary row={row} recordId={recordId} />
        <p className="mt-4 text-sm">
          Are you sure you want to delete this {title.toLowerCase()}?
        </p>
        {error && (
          <p role="alert" className="mt-3 text-danger-500">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
          <button
            type="button"
            className="btn btn-sm border border-slate-300"
            disabled={deleting}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-sm bg-danger-600 text-white"
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
