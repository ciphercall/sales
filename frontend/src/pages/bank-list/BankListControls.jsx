import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import BankListService from "@/services/BankListService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import BankListDetails from "@/components/encaps/banklists/BankListDetails";
import UpdateBankListModal from "@/components/encaps/banklists/UpdateBankListModal";
import DeleteBankListDialog from "@/components/encaps/banklists/DeleteBankListDialog";
import UpdateBankListStatus from "@/components/encaps/banklists/UpdateBankListStatus";
import { bankStatus } from "./bankListColumns";
import { toast } from "react-toastify";
const service = new BankListService();
export function BankStatusCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  return (
    <Renderer
      permissions={[permissions.bankList.approved]}
      status={bankStatus(row)}
    >
      <UpdateBankListStatus
        label={bankStatus(row)}
        details={details}
        onSuccess={onReload}
        onOpen={async () => {
          try {
            setDetails(await service.getOne(row.id));
          } catch {
            toast.error("Could not load bank details.");
          }
        }}
      />
    </Renderer>
  );
}
export function BankActionCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails(await service.getOne(row.id));
    } catch {
      toast.error("Could not load bank details.");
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
      permission: permissions.bankList.read,
    },
    {
      value: "status",
      label: "Status",
      icon: "heroicons-outline:cog",
      permission: permissions.bankList.approved,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.bankList.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.bankList.delete,
    },
  ];
  return (
    <>
      <RowActions
        row={row}
        actions={actions}
        onAction={(value) => {
          setDetails(null);
          setAction(value);
          if (value === "view") load();
        }}
      />
      {action === "view" && (
        <Modal
          activeModal
          onClose={() => setAction(null)}
          title="Bank List Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 [background-image:radial-gradient(ellipse_at_center,rgba(20,184,166,0.15),transparent_65%)] dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <BankListDetails details={details} printTarget={printTarget} />
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading bank details" />
            </div>
          )}
        </Modal>
      )}
      {action === "edit" && (
        <UpdateBankListModal
          open
          setOpen={setOpen}
          hideTrigger
          onOpen={load}
          details={details}
          onSuccess={onReload}
        />
      )}
      {action === "status" && (
        <UpdateBankListStatus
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
        <DeleteBankListDialog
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
