import { useState } from "react";
import WaveLoader from "@/components/ui/WaveLoader";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import DeleteDialog from "@/components/ui/DeleteDialog";
import permissions from "@/constant/permissions";
import SalesDraftService from "@/services/SalesDraftService";
import DraftView from "./DraftView";
const service = new SalesDraftService();
export function DraftActionCell({ row, onReload }) {
  const [action, setAction] = useState(null),
    [details, setDetails] = useState(null),
    [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);
  return (
    <>
      <RowActions
        row={row}
        actions={[
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.salesDraft.read,
          },
          {
            value: "delete",
            label: "Delete",
            icon: "heroicons-outline:trash",
            permission: permissions.salesDraft.delete,
          },
        ]}
        onAction={async (value) => {
          setAction(value);
          setDetails(null);
          setError("");
          if (value === "view")
            try {
              const result = await service.getOne(row.id);
              if (!result) throw new Error("Draft not found.");
              setDetails({
                ...row,
                ...result,
                employeeName: result.employeeName || row.employeeName,
              });
            } catch {
              setError("Could not load draft details.");
            }
        }}
      />
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={() => setAction(null)}
          title="Sales Draft Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <DraftView details={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading draft details" />
          )}
        </Modal>
      )}
      {action === "delete" && (
        <DeleteDialog
          open
          setOpen={(open) => {
            if (!open) setAction(null);
          }}
          title="Delete Sales Draft"
          label="Delete"
          labelClass="hidden"
          message="Are you sure you want to delete this Sales Draft?"
          onConfirm={async () => {
            const result = await service.delete(row.id);
            if (result?.success === false)
              throw new Error(result.message || "Could not delete draft.");
            await onReload();
          }}
        />
      )}
    </>
  );
}
