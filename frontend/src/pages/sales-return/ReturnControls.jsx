import { useState } from "react";
import { useNavigate } from "react-router-dom";
import WaveLoader from "@/components/ui/WaveLoader";
import { RowActions } from "@/components/table";
import Renderer from "@/components/ui/authorization/Renderer";
import Modal from "@/components/ui/Modal";
import DeleteDialog from "@/components/ui/DeleteDialog";
import permissions from "@/constant/permissions";
import SalesReturnService from "@/services/SalesReturnService";
import UpdateSalesReturnStatus from "@/components/encaps/sales-returns/UpdateSalesReturnStatus";
import ReturnView from "./ReturnView";
const service = new SalesReturnService();
export function ReturnStatusCell({ row, onReload }) {
  return (
    <Renderer
      permissions={[permissions.salesReturn.approved]}
      status={row.status}
    >
      <UpdateSalesReturnStatus
        details={row}
        label={row.status}
        onOpen={() => {}}
        onSuccess={onReload}
      />
    </Renderer>
  );
}
export function ReturnActionCell({ row, onReload }) {
  const navigate = useNavigate();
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
            value: "status",
            label: "Status",
            icon: "heroicons-outline:cog",
            permission: permissions.salesReturn.approved,
          },
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.salesReturn.read,
          },
          {
            value: "edit",
            label: "Edit",
            icon: "heroicons:pencil-square",
            permission: permissions.salesReturn.update,
          },
          {
            value: "delete",
            label: "Delete",
            icon: "heroicons-outline:trash",
            permission: permissions.salesReturn.delete,
          },
        ]}
        onAction={async (value) => {
          if (value === "edit") {
            navigate(`/update-sales-return/${row.id}`);
            return;
          }
          setAction(value);
          setDetails(null);
          setError("");
          if (value === "view")
            try {
              const result = await service.getOne(row.id);
              if (!result) throw new Error("Return not found.");
              setDetails({
                ...result,
                employeeName: result.employeeName || row.employeeName,
              });
            } catch {
              setError("Could not load return details.");
            }
        }}
      />
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={() => setAction(null)}
          title="Sales Return Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <ReturnView details={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading return details" />
          )}
        </Modal>
      )}
      {action === "delete" && (
        <DeleteDialog
          open
          setOpen={(open) => {
            if (!open) setAction(null);
          }}
          title="Delete Sales Return"
          label="Delete"
          labelClass="hidden"
          message="Are you sure you want to delete this Sales Return?"
          onConfirm={async () => {
            await service.delete(row.id);
            await onReload();
          }}
        />
      )}
      {action === "status" && (
        <UpdateSalesReturnStatus
          open
          setOpen={(open) => {
            if (!open) setAction(null);
          }}
          hideTrigger
          details={row}
          label={row.status}
          onSuccess={onReload}
        />
      )}
    </>
  );
}
