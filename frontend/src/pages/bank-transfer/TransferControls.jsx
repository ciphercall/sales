import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import BankTransferInfoService from "@/services/BankTransferInfoService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import BankTransferDetails from "@/components/encaps/bank-transfers/BankTransferDetails";
import DeleteBankTransferDialog from "@/components/encaps/bank-transfers/DeleteBankTransferDialog";
import UpdateBankTransferStatus from "@/components/encaps/bank-transfers/UpdateBankTransferStatus";
import { status as bankStatus } from "./transferColumns";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
const service = new BankTransferInfoService();
export function TransferStatusCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  return (
    <Renderer
      permissions={[permissions.btInfo.approved]}
      status={bankStatus(row)}
    >
      <UpdateBankTransferStatus
        label={bankStatus(row)}
        details={details}
        onSuccess={onReload}
        onOpen={async () => {
          try {
            setDetails(await service.getOne(row.id));
          } catch {
            toast.error("Could not load transfer details.");
          }
        }}
      />
    </Renderer>
  );
}
export function TransferActionCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const navigate = useNavigate();
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails(await service.getOne(row.id));
    } catch {
      toast.error("Could not load transfer details.");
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
      permission: permissions.btInfo.read,
    },
    {
      value: "status",
      label: "Status",
      icon: "heroicons-outline:cog",
      permission: permissions.btInfo.approved,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.btInfo.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.btInfo.delete,
    },
  ];
  return (
    <>
      <RowActions
        row={row}
        actions={actions}
        onAction={(value) => {
          if (value === "edit") {
            navigate(`/update-bt-info/${row.id}`);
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
          title="Bank Transfer Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 [background-image:radial-gradient(ellipse_at_center,rgba(20,184,166,0.15),transparent_65%)] dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <BankTransferDetails details={details} printTarget={printTarget} />
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading transfer details" />
            </div>
          )}
        </Modal>
      )}
      {action === "status" && (
        <UpdateBankTransferStatus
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
        <DeleteBankTransferDialog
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
