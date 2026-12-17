import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import ZoneService from "@/services/ZoneService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import ZoneDetails from "@/components/encaps/zones/ZoneDetails";
import UpdateZoneModal from "@/components/encaps/zones/UpdateZoneModal";
import DeleteZoneDialog from "@/components/encaps/zones/DeleteZoneDialog";
import { toast } from "react-toastify";
const service = new ZoneService();
export function ZoneActionCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails(await service.getOne(row.id));
    } catch {
      toast.error("Could not load zone details.");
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
      permission: permissions.zone.read,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.zone.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.zone.delete,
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
          title="Zone Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <ZoneDetails details={details} printTarget={printTarget} />
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading zone details" />
            </div>
          )}
        </Modal>
      )}
      {action === "edit" && (
        <UpdateZoneModal
          open
          setOpen={setOpen}
          hideTrigger
          onOpen={load}
          details={details}
          onSuccess={onReload}
        />
      )}
      {action === "delete" && (
        <DeleteZoneDialog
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
