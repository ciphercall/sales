import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { StatusBadge } from "@/components/table";
import StatusChangeModal from "@/components/ui/StatusChangeModal";
import {
  amount,
  errorMessage,
  issueStatuses,
  issueToForm,
  date,
  requestedAmount,
} from "../issueHelpers";

export default function IssueStatusModal({ rows, service, onClose, onSaved }) {
  const bulk = rows.length > 1;
  const [form, setForm] = useState(() => ({
    ...issueToForm(rows[0]),
    status: rows[0].status || "",
  }));
  const [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [totals, setTotals] = useState(null);
  const busy = useRef(false);
  const completedIds = useRef(new Set());
  useEffect(() => {
    let active = true;
    const companyId = rows[0].company?.id ?? rows[0].company_id;
    if (!bulk && companyId)
      Promise.all([
        service.getAll({ company_id: [companyId], status: "pending" }, 1, 1),
        service.getAll({ company_id: [companyId], status: "approved" }, 1, 1),
      ])
        .then(([pending, approved]) => {
          if (active)
            setTotals({
              pending: pending.totalAdvanceAmount || 0,
              approved: approved.totalAdvanceAmount || 0,
            });
        })
        .catch(() => {
          if (active) setTotals(null);
        });
    return () => {
      active = false;
    };
  }, [rows, bulk, service]);
  const submit = async (event) => {
    event.preventDefault();
    const alertTarget = event.currentTarget;
    if (busy.current) return;
    if (!form.status) {
      setError("Select a status.");
      return;
    }
    if (
      !bulk &&
      (!form.paymentHead_id ||
        !Number.isFinite(Number(form.advance_amount)) ||
        Number(form.advance_amount) <= 0)
    ) {
      setError("Select a payment head and enter a valid requested amount.");
      return;
    }
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      const confirmation = await Swal.fire({
        title: "Update suspense issue status?",
        target: alertTarget,
        didOpen: () => {
          Swal.getContainer().style.zIndex = "100000";
        },
        text: `${rows.length} issue${bulk ? "s" : ""} will be marked ${form.status}.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Update Status",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#0f766e",
        color: "#334155",
        background: "#ffffff",
      });
      if (!confirmation.isConfirmed) return;
      const pendingRows = rows.filter(
        (row) => !completedIds.current.has(row.id),
      );
      const results = await Promise.allSettled(
        pendingRows.map((row) => {
          const source = bulk ? issueToForm(row) : form;
          return service
            .updateStatus(row.id, {
              status: form.status,
              approved_amount: Number(source.advance_amount || 0),
              payment_method: source.payment_method,
              payment_head_id: source.paymentHead_id,
              account_head: source.account_head,
            })
            .then((result) => {
              if (result?.success === false)
                throw new Error(result.message || "Status update failed.");
              completedIds.current.add(row.id);
              return result;
            });
        }),
      );
      const failed = results.filter((result) => result.status === "rejected");
      if (failed.length) {
        const reason = failed[0].reason;
        const details = Object.values(reason?.response?.data?.errors || {})
          .flat()
          .join(" ");
        const message = `${failed.length} of ${rows.length} updates failed. ${details || errorMessage(reason, "Retry to update only failed records.")}`;
        setError(message);
        await Swal.fire({
          target: alertTarget,
          didOpen: () => {
            Swal.getContainer().style.zIndex = "100000";
          },
          color: "#334155",
          background: "#ffffff",
          title: "Status update incomplete",
          text: message,
          icon: "error",
        });
        return;
      }
      await Swal.fire({
        target: alertTarget,
        didOpen: () => {
          Swal.getContainer().style.zIndex = "100000";
        },
        title: "Status updated",
        text: bulk
          ? "Selected statuses updated."
          : "Suspense issue status updated.",
        icon: "success",
        confirmButtonColor: "#0f766e",
      });
      onSaved();
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return (
    <StatusChangeModal
      title={
        bulk
          ? `Update ${rows.length} selected issues`
          : "Update Suspense Issue Status"
      }
      onClose={onClose}
      onSubmit={submit}
      options={issueStatuses}
      status={form.status}
      onChange={(status) => setForm((previous) => ({ ...previous, status }))}
      saving={saving}
      error={error}
    >
      {bulk ? (
        <p className="mb-4 text-sm">
          Each issue keeps its own requested amount and payment details.
        </p>
      ) : (
        <>
          <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-600 dark:bg-slate-900/40">
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">
                {rows[0].voucher_number || `Issue #${rows[0].id}`}
              </span>
              <StatusBadge status={rows[0].status} />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <span>Sector: {rows[0].sector?.name || "—"}</span>
              <span>Issue Date: {date(rows[0].issue_date)}</span>
              <span>Requested Amount: {amount(requestedAmount(rows[0]))}</span>
              <span>Approved Amount: {amount(rows[0].approved_amount)}</span>
            </div>
            {totals && (
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                <span className="rounded bg-emerald-100 px-3 py-2 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                  Company Approved Amount: {amount(totals.approved)}
                </span>
                <span className="rounded bg-amber-100 px-3 py-2 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  Company Pending Amount: {amount(totals.pending)}
                </span>
              </div>
            )}
          </div>
        </>
      )}
    </StatusChangeModal>
  );
}
