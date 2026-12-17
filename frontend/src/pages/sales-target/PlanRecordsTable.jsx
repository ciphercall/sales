import { useState } from "react";
import {
  TableCard,
  RowActions,
  StatusBadge,
  TableFooter,
} from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import Modal from "@/components/ui/Modal";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import SalesTargetPlanService from "@/services/SalesTargetPlanService";
import { toast } from "react-toastify";
import { planColumns, planSortFields, planTotals, amount } from "./planColumns";
export function PlanStatusCell({
  row,
  onReload,
  initialOpen = false,
  onClose,
}) {
  const [open, setOpen] = useState(initialOpen);
  const [status, setStatus] = useState(row.status || "draft");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await new SalesTargetPlanService().updateStatus(row.id, status);
      setOpen(false);
      onClose?.();
      await onReload?.();
      toast.success("Status updated successfully.");
    } catch (error) {
      setError(error?.response?.data?.message || "Failed to update status.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      {!initialOpen && (
        <Renderer
          permissions={[permissions.salesTargetPlans.approved]}
          status={row.status}
        >
          <button
            type="button"
            aria-label={`Change status for ${row.targetCode || row.id}`}
            onClick={() => {
              setStatus(row.status || "draft");
              setError("");
              setOpen(true);
            }}
          >
            <StatusBadge status={row.status || "draft"} />
          </button>
        </Renderer>
      )}
      {open && (
        <Modal
          activeModal
          centered
          title="Update Sales Target Status"
          labelClass="hidden"
          onClose={() => {
            if (!saving) {
              setOpen(false);
              onClose?.();
            }
          }}
          className="max-w-4xl !rounded-2xl"
          themeClass="bg-teal-800 dark:bg-teal-950"
        >
          <form onSubmit={submit}>
            <div className="mb-4 rounded-xl border border-slate-300 p-4 dark:border-slate-600">
              <div className="flex justify-between gap-3">
                <strong>{row.targetName}</strong>
                <StatusBadge status={row.status || "draft"} />
              </div>
              <p className="mt-2 text-sm">
                {row.targetCode} · {row.fromDate || "—"} to {row.toDate || "—"}
              </p>
            </div>
            <fieldset
              disabled={saving}
              className="rounded-xl border border-slate-300 p-4 dark:border-slate-600"
            >
              <legend className="px-2">Select Status</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {["draft", "pending", "approved", "completed", "cancelled"].map(
                  (value) => (
                    <label
                      key={value}
                      className={`flex items-center gap-2 rounded-lg border p-3 ${status === value ? "border-teal-500 bg-teal-500/10" : "border-slate-300 dark:border-slate-600"}`}
                    >
                      <input
                        type="radio"
                        name="plan-status"
                        checked={status === value}
                        onChange={() => setStatus(value)}
                      />
                      <StatusBadge status={value} />
                    </label>
                  ),
                )}
              </div>
            </fieldset>
            {error && (
              <p role="alert" className="mt-3 text-danger-500">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2 border-t pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setOpen(false);
                  onClose?.();
                }}
                className="btn btn-sm border"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-sm bg-teal-700 text-white"
              >
                {saving ? "Updating…" : "Update Status"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
export default function PlanRecordsTable({
  plans,
  loading,
  meta,
  openDetails,
  openEdit,
  deletePlan,
  changePage,
  dropdowns,
  onReload,
  limit,
}) {
  const rows = meta.per_page || limit || 25;
  const page = meta.current_page || 1;
  return (
    <TableCard
      title="Sales Target Plans"
      compactHeaderActions
      loading={loading}
      onReload={onReload}
      headerActions={<ExportCSV data={plans} />}
    >
      <GroupedRecordsTable
        data={plans}
        schema={planColumns(dropdowns)}
        sortFields={planSortFields}
        readStatus={(row) => row.status || "draft"}
        statusCell={PlanStatusCell}
        onReload={onReload}
        onAction={(action, row) => {
          if (action === "view") openDetails(row.id);
          if (action === "edit") openEdit(row.id);
          if (action === "delete") deletePlan(row.id);
        }}
        actionCell={PlanActions}
        pagination={{
          first: (page - 1) * rows,
          rows,
          page: page - 1,
          totalRecords: meta.total || 0,
        }}
        onPageChange={changePage}
        sortId="target-plan-sort"
        emptyMessage={loading ? "Loading…" : "No target found."}
        renderFooter={() => (
          <TableFooter>
            <tr>
              <td
                colSpan={3}
                className="sticky bottom-0 bg-amber-100 p-2 font-semibold dark:bg-yellow-950"
              >
                Total (this page)
              </td>
              <td
                colSpan={3}
                className="sticky bottom-0 bg-amber-100 p-2 dark:bg-yellow-950"
              >
                <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-right font-semibold">
                  {[
                    ["Qty", "targetQty"],
                    ["Bag", "targetBagQty"],
                    ["Weight KG", "targetWeightKg"],
                    ["Amount", "targetAmount"],
                  ].map(([label, key], index) => (
                    <span
                      key={key}
                      className="inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {index > 0 && (
                        <span aria-hidden="true" className="mr-1">
                          |
                        </span>
                      )}
                      <span>{label}:</span>
                      <strong>
                        {amount(
                          plans.reduce(
                            (sum, plan) => sum + planTotals(plan)[key],
                            0,
                          ),
                        )}
                      </strong>
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          </TableFooter>
        )}
      />
    </TableCard>
  );
}
function PlanActions({ row, onAction, onReload }) {
  const [statusOpen, setStatusOpen] = useState(false);
  return (
    <>
      <RowActions
        row={row}
        actions={[
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.salesTargetPlans.read,
          },
          {
            value: "status",
            label: "Status",
            icon: "heroicons-outline:cog",
            permission: permissions.salesTargetPlans.approved,
          },
          {
            value: "edit",
            label: "Edit",
            icon: "heroicons:pencil-square",
            permission: permissions.salesTargetPlans.update,
          },
          {
            value: "delete",
            label: "Delete",
            icon: "heroicons-outline:trash",
            permission: permissions.salesTargetPlans.delete,
          },
        ]}
        onAction={(value) =>
          value === "status" ? setStatusOpen(true) : onAction(value, row)
        }
      />
      {statusOpen && (
        <PlanStatusCell
          row={row}
          onReload={onReload}
          initialOpen
          onClose={() => setStatusOpen(false)}
        />
      )}
    </>
  );
}
