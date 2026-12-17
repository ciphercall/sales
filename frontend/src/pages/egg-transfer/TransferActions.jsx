import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import {
  EggRecordDelete,
  EggRecordStatus,
} from "@/components/encaps/EggRecordMutations";
import WaveLoader from "@/components/ui/WaveLoader";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import EggTransferService from "@/services/EggTransferService";
import permissions from "@/constant/permissions";
import {
  storeLabel,
  transferColumns,
  transferQuantity,
} from "./transferColumns";

const transferPermissions = permissions.eggTransfer;
const service = new EggTransferService();
const actions = [
  {
    value: "view",
    label: "View",
    icon: "heroicons-outline:eye",
    permission: transferPermissions.read,
  },
  {
    value: "challan",
    label: "Challan",
    icon: "heroicons-outline:document-text",
    permission: transferPermissions.posChallan,
  },
  {
    value: "edit",
    label: "Edit",
    icon: "heroicons:pencil-square",
    permission: transferPermissions.update,
  },
  {
    value: "delete",
    label: "Delete",
    icon: "heroicons-outline:trash",
    permission: transferPermissions.delete,
  },
];

export function TransferStatus({ row, onReload }) {
  return (
    <EggRecordStatus
      row={row}
      recordId={row.trId}
      title="Egg Transfer"
      permission={transferPermissions.approved}
      service={service}
      onReload={onReload}
    />
  );
}

export function TransferActions({ row, onReload }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);

  async function handleAction(value) {
    if (value === "edit") {
      navigate(`/update-egg-transfer/${row.id}`);
      return;
    }
    if (value === "challan") {
      if (!["approved", "received"].includes(row.status)) {
        toast.error("Transfer must be approved before generating a Challan.");
        return;
      }
      localStorage.setItem(
        "eggTransfer",
        JSON.stringify({
          ...row,
          fromStore: storeLabel(row.fromStore),
          tStore: storeLabel(row.tStore),
        }),
      );
      navigate(`/egg-transfer-chalan?id=${row.id}`);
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
        setError("Could not load egg transfer details.");
      }
    }
  }

  return (
    <>
      <RowActions row={row} actions={actions} onAction={handleAction} />
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={() => setAction(null)}
          title="Egg Transfer Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-5xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <TransferView details={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading egg transfer details" />
          )}
        </Modal>
      )}
      {action === "delete" && (
        <EggRecordDelete
          title="Egg Transfer"
          recordId={row.trId}
          service={service}
          row={row}
          onClose={() => setAction(null)}
          onReload={onReload}
        />
      )}
    </>
  );
}

function TransferView({ details, printTarget }) {
  return (
    <GlobalViewPrint
      title="Egg Transfer Details"
      documentTitle={`Egg Transfer - ${details.trId || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(transferPermissions.print)}
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <h3 className="!text-sm font-semibold">{details.trId || "—"}</h3>
        <span className="text-sm font-semibold">
          {transferQuantity(details).toLocaleString()}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
        {transferColumns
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
            <th className="p-2">Product</th>
            <th className="p-2">Quantity</th>
            <th className="p-2">Transfer For</th>
            <th className="p-2">Note</th>
          </tr>
        </thead>
        <tbody>
          {(details.details || []).map((item, index) => (
            <tr
              key={item.id ?? index}
              className="border-b border-slate-200 dark:border-slate-700"
            >
              <td className="p-2">
                {item.product?.productName || item.product?.shortName || "—"}
              </td>
              <td className="p-2">
                {item.qty ?? "—"} {item.product?.unitName}
              </td>
              <td className="p-2">{item.transferFor || "—"}</td>
              <td className="p-2">{item.note || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="my-3 text-sm">Status: {details.status || "—"}</p>
    </GlobalViewPrint>
  );
}
