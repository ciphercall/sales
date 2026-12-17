import { RowActions, StatusBadge } from "@/components/table";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { status } from "./voucherColumns";
export function VoucherActions({ row, onAction }) {
  return (
    <RowActions
      row={row}
      actions={[
        {
          value: "view",
          label: "View",
          icon: "heroicons-outline:eye",
          permission: permissions.expenedDesert.read,
        },
        {
          value: "status",
          label: "Status",
          icon: "heroicons-outline:cog",
          permission: permissions.expenedDesert.approved,
        },
        {
          value: "edit",
          label: "Edit",
          icon: "heroicons:pencil-square",
          permission: permissions.expenedDesert.update,
          isVisible: (item) => status(item) === "draft",
        },
        {
          value: "delete",
          label: "Delete",
          icon: "heroicons-outline:trash",
          permission: permissions.expenedDesert.delete,
          isVisible: (item) => status(item) === "draft",
          disabled: row.actionBusy,
        },
      ]}
      onAction={(action) => onAction(action, row)}
    />
  );
}
export function VoucherStatusCell({ row, onAction }) {
  return (
    <Renderer
      permissions={[permissions.expenedDesert.approved]}
      status={status(row)}
    >
      <button
        type="button"
        aria-label="Change voucher status"
        onClick={() => onAction("status", row)}
      >
        <StatusBadge status={status(row)} />
      </button>
    </Renderer>
  );
}
