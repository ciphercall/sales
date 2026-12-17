import "@/pages/pay-receive-info/PaymentReceiveGlow.css";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import PaymentPayableView from "./PaymentPayableView";
import DeletePaymentPayableDialog from "@/components/encaps/payment-payables/DeletePaymentPayableDialog";
import UpdatePaymentPayableStatus from "@/components/encaps/payment-payables/UpdatePaymentPayableStatus";
import { statusLabel as bankStatus } from "./payableColumns";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
const service = new PaymentPayableInfoService();
export function PayableStatusCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  return (
    <Renderer
      permissions={[permissions.ppInfo.approved]}
      status={bankStatus(row)}
    >
      <UpdatePaymentPayableStatus
        label={bankStatus(row)}
        details={details}
        onSuccess={onReload}
        onOpen={async () => {
          try {
            setDetails({
              ...(await service.getOne(row.id)),
              trImage: row.trImage,
            });
          } catch {
            toast.error("Could not load payment payable details.");
          }
        }}
      />
    </Renderer>
  );
}
export function PayableActionCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const navigate = useNavigate();
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails({ ...(await service.getOne(row.id)), trImage: row.trImage });
    } catch {
      toast.error("Could not load payment payable details.");
    }
  };
  const setOpen = (open) => {
    if (!open) setAction(null);
  };
  const actions = [
    {
      value: "view",
      label: "View",
      icon: "heroicons-outline:eye",
      permission: permissions.ppInfo.read,
    },
    {
      value: "status",
      label: "Status",
      icon: "heroicons-outline:cog",
      permission: permissions.ppInfo.approved,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.ppInfo.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.ppInfo.delete,
    },
  ];
  return (
    <>
      <RowActions
        row={row}
        actions={actions}
        onAction={(value) => {
          if (value === "edit") {
            navigate(`/update-pp-info/${row.id}`);
            return;
          }
          setDetails(null);
          setAction(value);
          if (value === "view") load();
        }}
      />
      {action === "view" && (
        <Modal
          activeModal
          onClose={() => setAction(null)}
          title="Payment Payable Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="payment-receive-glow-modal max-w-6xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900 [&>div:last-child]:max-h-[calc(100dvh-160px)] [&>div:last-child]:overflow-y-auto [&>div:last-child]:!px-3 [&>div:last-child]:!py-3"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <PaymentPayableView details={details} printTarget={printTarget} />
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading payment payable details" />
            </div>
          )}
        </Modal>
      )}
      {action === "status" && (
        <UpdatePaymentPayableStatus
          open
          setOpen={setOpen}
          hideTrigger
          onOpen={load}
          details={details}
          label={bankStatus(row)}
          onSuccess={onReload}
        />
      )}
      {action === "delete" && (
        <DeletePaymentPayableDialog
          open
          setOpen={setOpen}
          hideTrigger
          id={row.id}
          onSuccess={onReload}
          name=""
        />
      )}
    </>
  );
}
