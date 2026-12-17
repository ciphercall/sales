import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { sectorLabel } from "@/services/SectorService";
import { toast } from "react-toastify";
import WaveLoader from "@/components/ui/WaveLoader";
import { RowActions } from "@/components/table";
import Renderer from "@/components/ui/authorization/Renderer";
import Modal from "@/components/ui/Modal";
import DeleteDialog from "@/components/ui/DeleteDialog";
import permissions from "@/constant/permissions";
import SalesOrderService from "@/services/SalesOrderService";
import UpdateSalesOrderStatus from "@/components/encaps/sales-orders/UpdateSalesOrderStatus";
import OrderView from "./OrderView";
const service = new SalesOrderService();
export function OrderStatusCell({ row, onReload }) {
  return (
    <Renderer
      permissions={[permissions.salesOrder.approved]}
      status={row.status}
    >
      <UpdateSalesOrderStatus
        details={row}
        label={row.status}
        onOpen={() => {}}
        onSuccess={onReload}
      />
    </Renderer>
  );
}
export function OrderActionCell({ row, onReload }) {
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
            permission: permissions.salesOrder.approved,
          },
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.salesOrder.read,
          },
          {
            value: "invoice",
            label: "Invoice / Challan",
            icon: "heroicons-outline:document-text",
            permission: permissions.salesOrder.invoiceChallan,
          },
          {
            value: "edit",
            label: "Edit",
            icon: "heroicons:pencil-square",
            permission: permissions.salesOrder.update,
          },
          {
            value: "delete",
            label: "Delete",
            icon: "heroicons-outline:trash",
            permission: permissions.salesOrder.delete,
          },
        ]}
        onAction={async (value) => {
          if (value === "invoice") {
            if (row.status !== "approved") {
              toast.error(
                "Order must be approved before generating an invoice!",
              );
              return;
            }
            localStorage.setItem(
              "saleOrder",
              JSON.stringify({
                ...row,
                dealer: {
                  ...row.dealer,
                  name: `${row.dealer?.tradeName || row.dealer?.name || ""} (${row.dealer?.dealerCode || ""})`,
                },
                sector:
                  typeof row.sector === "object"
                    ? sectorLabel(row.sector)
                    : row.sector,
                outTransportInfo:
                  typeof row.outTransportInfo === "object"
                    ? [
                        row.outTransportInfo?.driverName || "Null",
                        row.outTransportInfo?.driverPhone || "Null",
                        row.outTransportInfo?.driverPlace || "Null",
                      ].join(", ")
                    : row.outTransportInfo,
                status: { id: row.id, status: row.status },
              }),
            );
            navigate(`/sales-order-invoice?id=${row.id}`);
            return;
          }
          if (value === "edit") {
            navigate(`/update-sales-order/${row.id}`);
            return;
          }
          setAction(value);
          setDetails(null);
          setError("");
          if (value === "view")
            try {
              const result = await service.getOne(row.id);
              if (!result) throw new Error("Order not found.");
              setDetails({
                ...result,
                employeeName: result.employeeName || row.employeeName,
              });
            } catch {
              setError("Could not load order details.");
            }
        }}
      />
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={() => setAction(null)}
          title="Sales Order Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <OrderView details={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading order details" />
          )}
        </Modal>
      )}
      {action === "delete" && (
        <DeleteDialog
          open
          setOpen={(open) => {
            if (!open) setAction(null);
          }}
          title="Delete Sales Order"
          label="Delete"
          labelClass="hidden"
          message="Are you sure you want to delete this Sales Order?"
          onConfirm={async () => {
            await service.delete(row.id);
            await onReload();
          }}
        />
      )}
      {action === "status" && (
        <UpdateSalesOrderStatus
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
