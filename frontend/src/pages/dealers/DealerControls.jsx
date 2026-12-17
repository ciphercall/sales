import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import DealerService from "@/services/DealerService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import DealerView from "./DealerView";
import UpdateDealerStatus from "@/components/encaps/dealers/UpdateDealerStatus";
import { Link, useNavigate } from "react-router-dom";

import DeleteDealerDialog from "@/components/encaps/dealers/DeleteDealerDialog";
import { toast } from "react-toastify";
const service = new DealerService();
export function DealerActionCell({ row, onReload }) {
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails(await service.getOne(row.id));
    } catch {
      toast.error("Could not load dealer details.");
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
      permission: permissions.dealer.read,
    },
    {
      value: "status",
      label: "Status",
      icon: "heroicons-outline:cog",
      permission: permissions.dealer.approved,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.dealer.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.dealer.delete,
    },
  ];
  return (
    <>
      <RowActions
        row={row}
        actions={actions}
        onAction={(value) => {
          if (value === "edit") {
            navigate(`/update-dealer/${row.id}`);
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
          title="Dealer Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <>
              <Link
                className="mb-4 inline-block text-primary-500 underline"
                to={`/dealer-details/${row.id}`}
              >
                Open dealer overview and sales reports
              </Link>
              <DealerView details={details} printTarget={printTarget} />
            </>
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading dealer details" />
            </div>
          )}
        </Modal>
      )}
      {action === "status" && (
        <UpdateDealerStatus
          open
          setOpen={setOpen}
          hideTrigger
          onOpen={load}
          details={details}
          label={row.status}
          onSuccess={onReload}
        />
      )}
      {action === "delete" && (
        <DeleteDealerDialog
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
