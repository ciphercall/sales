import { useState } from "react";
import { useNavigate } from "react-router-dom";
import WaveLoader from "@/components/ui/WaveLoader";
import { RowActions } from "@/components/table";
import Renderer from "@/components/ui/authorization/Renderer";
import Modal from "@/components/ui/Modal";
import DeleteDialog from "@/components/ui/DeleteDialog";
import permissions from "@/constant/permissions";
import FarmEggProductionService from "@/services/FarmEggProductionService";
import UpdateFarmEggProductionStatus from "@/components/encaps/farm-productions/UpdateFarmEggProductionStatus";
import ProductionView from "./ProductionView";
const service = new FarmEggProductionService();
export function ProductionStatusCell({ row, onReload }) {
  return (
    <Renderer
      permissions={[permissions.farmEggProduction.approved]}
      status={row.status}
    >
      <UpdateFarmEggProductionStatus
        details={row}
        label={row.status}
        onOpen={() => {}}
        onSuccess={onReload}
      />
    </Renderer>
  );
}
export function ProductionActionCell({ row, onReload }) {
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
            permission: permissions.farmEggProduction.approved,
          },
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: permissions.farmEggProduction.read,
          },
          {
            value: "print",
            label: "Print",
            icon: "heroicons-outline:printer",
            permission: permissions.farmEggProduction.print,
          },
          {
            value: "edit",
            label: "Edit",
            icon: "heroicons:pencil-square",
            permission: permissions.farmEggProduction.update,
          },
          {
            value: "delete",
            label: "Delete",
            icon: "heroicons-outline:trash",
            permission: permissions.farmEggProduction.delete,
          },
        ]}
        onAction={async (value) => {
          if (value === "edit") {
            navigate(`/update-egg-production/${row.id}`);
            return;
          }
          setAction(value);
          setDetails(null);
          setError("");
          if (value === "view" || value === "print")
            try {
              const result = await service.getOne(row.id);
              if (!result) throw new Error("Production not found.");
              setDetails({
                ...result,
                employeeName: result.employeeName || row.employeeName,
              });
            } catch {
              setError("Could not load production details.");
            }
        }}
      />
      {(action === "view" || action === "print") && (
        <Modal
          activeModal
          centered
          onClose={() => setAction(null)}
          title="Farm Egg Production Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <ProductionView details={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading production details" />
          )}
        </Modal>
      )}
      {action === "delete" && (
        <DeleteDialog
          open
          setOpen={(open) => {
            if (!open) setAction(null);
          }}
          title="Delete Farm Egg Production"
          label="Delete"
          labelClass="hidden"
          message="Are you sure you want to delete this Farm Egg Production?"
          onConfirm={async () => {
            await service.delete(row.id);
            await onReload();
          }}
        />
      )}
      {action === "status" && (
        <UpdateFarmEggProductionStatus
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
