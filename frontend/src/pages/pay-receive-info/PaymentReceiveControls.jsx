import "./PaymentReceiveGlow.css";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import PaymentReceiveView from "./PaymentReceiveView";
import DeletePaymentReceiveDialog from "@/components/encaps/payment-receives/DeletePaymentReceiveDialog";
import UpdatePaymentReceiveStatus from "@/components/encaps/payment-receives/UpdatePaymentReceiveStatus";
import { statusLabel as bankStatus } from "./paymentReceiveColumns";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
const service = new PaymentReceiveInfoService();
export function PaymentStatusCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  return (
    <Renderer
      permissions={[permissions.prInfo.approved]}
      status={bankStatus(row)}
    >
      <UpdatePaymentReceiveStatus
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
            toast.error("Could not load payment receive details.");
          }
        }}
      />
    </Renderer>
  );
}
export function PaymentActionCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const navigate = useNavigate();
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails({ ...(await service.getOne(row.id)), trImage: row.trImage });
    } catch {
      toast.error("Could not load payment receive details.");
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
      permission: permissions.prInfo.read,
    },
    {
      value: "status",
      label: "Status",
      icon: "heroicons-outline:cog",
      permission: permissions.prInfo.approved,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.prInfo.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.prInfo.delete,
    },
  ];
  return (
    <>
      <RowActions
        row={row}
        actions={actions}
        onAction={(value) => {
          if (value === "edit") {
            navigate(`/update-pr-info/${row.id}`);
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
          title="Payment Receive Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="payment-receive-glow-modal max-w-6xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900 [&>div:last-child]:max-h-[calc(100dvh-160px)] [&>div:last-child]:overflow-y-auto [&>div:last-child]:!px-5 [&>div:last-child]:!py-4"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <PaymentReceiveView details={details} printTarget={printTarget} />
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading payment receive details" />
            </div>
          )}
        </Modal>
      )}
      {action === "status" && (
        <UpdatePaymentReceiveStatus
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
        <DeletePaymentReceiveDialog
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
