import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import StatusChangeModal from "@/components/ui/StatusChangeModal";
import { StatusBadge } from "@/components/table";
const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export default function StatusUpdateFrom({
  selected,
  setSelected,
  service,
  statusOptions,
  onStatusUpdated,
  showSettlementSummary = false,
}) {
  const row = selected?.data;
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    setStatus(row?.status || "");
    setError("");
  }, [row]);
  async function submit(event) {
    event.preventDefault();
    if (busy.current || !row?.id || !status) return;
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      const response = await service.updateStatus(row.id, status);
      if (response?.success === false || response?.status === "error")
        throw new Error(response.message || "Status update failed.");
      await onStatusUpdated?.(row.id, status);
      toast.success("Settlement status updated.");
      setSelected(null);
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        Object.values(error?.response?.data?.errors || {})
          .flat()
          .join(" ") ||
        error.message ||
        "Status update failed.";
      setError(message);
      toast.error(message);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  if (selected?.action !== "status" || !row) return null;
  return (
    <StatusChangeModal
      title="Update Settlement Status"
      onClose={() => setSelected(null)}
      onSubmit={submit}
      options={statusOptions}
      status={status}
      onChange={setStatus}
      saving={saving}
      error={error}
    >
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-600 dark:bg-slate-900/40">
        <div className="flex items-center justify-between gap-3">
          <span className="font-semibold">Settlement #{row.id}</span>
          <StatusBadge status={row.status} />
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span>
            Company: {row.company?.nameEn || row.company?.name || "—"}
          </span>
          <span>Sector: {row.sector?.name || "—"}</span>
          <span>
            Employee: {row.employee?.employeeName || row.employeeName || "—"}
          </span>
          <span>Date: {row.settlement_date || "—"}</span>
        </div>
        {showSettlementSummary && (
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {[
              ["Advance", "advance_amount"],
              ["Expense", "expense_total"],
              ["Used", "used_total"],
              ["Cash Return Received", "cash_return_received"],
              ["Cash Paid to Employee", "cash_paid_to_employee"],
              ["Return", "return_amount"],
              ["Payable", "payable_amount"],
              ["Employee Due Carried", "employee_due_carried"],
              ["Employee Payable Carried", "employee_payable_carried"],
            ].map(([label, key]) => (
              <span key={key}>
                {label}: {money(row[key])}
              </span>
            ))}
          </div>
        )}
      </div>
    </StatusChangeModal>
  );
}
