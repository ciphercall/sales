import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import {
  EggRecordDelete,
  EggRecordStatus,
} from "@/components/encaps/EggRecordMutations";
import WaveLoader from "@/components/ui/WaveLoader";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import EggReceiveService from "@/services/EggReceiveService";
import permissions from "@/constant/permissions";
import { itemFields, receiveColumns, receiveQuantity } from "./receiveColumns";

export const ReceiveExpansion = createContext(null);

function ReceiveDetailsToggle({ row }) {
  const { expandedIds, toggle } = useContext(ReceiveExpansion);
  const expanded = expandedIds.has(row.id);
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={expanded ? `egg-receive-items-${row.id}` : undefined}
      aria-label={`Toggle receive details for ${row.recId || row.id}`}
      onClick={() => toggle(row.id)}
      className="rounded p-2 hover:bg-slate-100 dark:hover:bg-slate-700"
    >
      <Icon
        icon={expanded ? "heroicons:chevron-down" : "heroicons:chevron-right"}
        className="h-4 w-4"
      />
    </button>
  );
}

const receivePermissions = permissions.eggReceive;
const service = new EggReceiveService();
const actions = [
  {
    value: "view",
    label: "View",
    icon: "heroicons-outline:eye",
    permission: receivePermissions.read,
  },
  {
    value: "edit",
    label: "Edit",
    icon: "heroicons:pencil-square",
    permission: receivePermissions.update,
  },
  {
    value: "delete",
    label: "Delete",
    icon: "heroicons-outline:trash",
    permission: receivePermissions.delete,
  },
];

export function ReceiveStatus({ row, onReload }) {
  return (
    <EggRecordStatus
      row={row}
      recordId={row.recId}
      title="Egg Receive"
      permission={receivePermissions.approved}
      service={service}
      onReload={onReload}
    />
  );
}

export function ReceiveActions({ row, onReload }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);

  async function handleAction(value) {
    if (value === "edit") {
      navigate(`/update-egg-receive/${row.id}`);
      return;
    }
    setAction(value);
    if (value === "view") {
      setDetails(null);
      setError("");
      try {
        const result = await service.getOne(row.id);
        if (!result) throw new Error();
        setDetails({ ...row, ...result });
      } catch {
        setError("Could not load egg receive details.");
      }
    }
  }

  return (
    <>
      <div className="flex items-center">
        <ReceiveDetailsToggle row={row} />
        <RowActions row={row} actions={actions} onAction={handleAction} />
      </div>
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={() => setAction(null)}
          title="Egg Receive Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <ReceiveView details={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading egg receive details" />
          )}
        </Modal>
      )}
      {action === "delete" && (
        <EggRecordDelete
          title="Egg Receive"
          recordId={row.recId}
          service={service}
          row={row}
          onClose={() => setAction(null)}
          onReload={onReload}
        />
      )}
    </>
  );
}

function ReceiveView({ details, printTarget }) {
  return (
    <GlobalViewPrint
      title="Egg Receive Details"
      documentTitle={`Egg Receive - ${details.recId || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(receivePermissions.print)}
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <h3 className="!text-sm font-semibold">{details.recId || "—"}</h3>
        <span className="text-sm font-semibold">
          {receiveQuantity(details).toLocaleString()}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
        {receiveColumns
          .filter((column) => column.fields)
          .map((column) => (
            <section
              key={column.key}
              className="min-w-0 break-inside-avoid rounded-xl border border-slate-200 p-3 dark:border-slate-700"
            >
              <h4 className="mb-2 !text-sm font-semibold">{column.label}</h4>
              <dl className="space-y-2">
                {column.fields
                  .filter((field) => field.key !== "items")
                  .map((field) => (
                    <div key={field.key}>
                      <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                        {field.label}
                      </dt>
                      <dd className="mt-0.5 break-words text-xs leading-5">
                        {field.value(details)}
                      </dd>
                    </div>
                  ))}
              </dl>
            </section>
          ))}
      </div>
      <table className="mt-3 w-full text-left text-xs">
        <thead className="bg-teal-50 dark:bg-teal-950/30">
          <tr>
            {itemFields.map((field) => (
              <th key={field.key} scope="col" className="p-2">
                {field.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(details.details || []).map((item, index) => (
            <tr
              key={item.id ?? index}
              className="border-b border-slate-200 dark:border-slate-700"
            >
              {itemFields.map((field) => (
                <td key={field.key} className="p-2">
                  {field.value(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="my-3 text-sm">Status: {details.status || "—"}</p>
    </GlobalViewPrint>
  );
}
