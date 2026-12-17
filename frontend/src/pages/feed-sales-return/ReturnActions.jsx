import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable, RowActions, StatusBadge } from "@/components/table";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import WaveLoader from "@/components/ui/WaveLoader";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import {
  EggRecordDelete,
  EggRecordStatus,
} from "@/components/encaps/EggRecordMutations";
import AuthorizationService from "@/services/AuthorizationService";
import FeedSalesReturnService from "@/services/FeedSalesReturnService";
import permissions from "@/constant/permissions";
import { returnColumns, returnItemFields } from "./returnColumns";

const access = permissions.feedSalesReturn;
const service = new FeedSalesReturnService();
const title = "Feed Sales Return";
const actions = [
  {
    value: "view",
    label: "View",
    icon: "heroicons-outline:eye",
    permission: access.read,
  },
  {
    value: "status",
    label: "Status",
    icon: "heroicons-outline:cog",
    permission: access.approved,
  },
  {
    value: "edit",
    label: "Edit",
    icon: "heroicons:pencil-square",
    permission: access.update,
  },
  {
    value: "delete",
    label: "Delete",
    icon: "heroicons-outline:trash",
    permission: access.delete,
  },
];
const itemColumns = returnItemFields.map(({ key, label, value }) => ({
  key,
  header: label,
  render: value,
}));

export const ReturnExpansion = createContext(null);

export function ReturnItems({ row, expanded = false }) {
  return (
    <div
      id={expanded ? `feed-sales-return-items-${row.id}` : undefined}
      className="overflow-x-auto"
    >
      <DataTable
        className={
          expanded
            ? "min-w-[32rem] text-xs [&>thead>tr>th]:!static [&>thead>tr>th]:!bg-slate-200 dark:[&>thead>tr>th]:!bg-slate-800"
            : "min-w-[32rem] print:min-w-0"
        }
        data={row.sales_return_details || []}
        columns={itemColumns}
        rowKey={(item, index) => item.id ?? index}
        emptyMessage="No return items found."
      />
    </div>
  );
}

function ReturnItemsToggle({ row }) {
  const { expandedIds, toggle } = useContext(ReturnExpansion);
  const expanded = expandedIds.has(row.id);
  return (
    <button
      type="button"
      aria-label={`Toggle return items for ${row.saleReturnId || row.id}`}
      aria-expanded={expanded}
      aria-controls={expanded ? `feed-sales-return-items-${row.id}` : undefined}
      className="rounded p-2 hover:bg-slate-100 dark:hover:bg-slate-700"
      onClick={() => toggle(row.id)}
    >
      <Icon
        icon={expanded ? "heroicons:chevron-down" : "heroicons:chevron-right"}
        className="h-4 w-4"
      />
    </button>
  );
}

export function ReturnStatus({ row, onReload, onClose }) {
  return (
    <EggRecordStatus
      row={row}
      recordId={row.saleReturnId}
      title={title}
      permission={access.approved}
      service={service}
      onReload={onReload}
      onClose={onClose}
    />
  );
}

function ReturnView({ row, printTarget }) {
  const fields = returnColumns
    .flatMap((column) => column.fields || [column])
    .filter((field) => field.key !== "items");
  return (
    <GlobalViewPrint
      title="Feed Sales Return Details"
      documentTitle={`Feed Sales Return - ${row.saleReturnId || row.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(access.print)}
    >
      <div className="mb-3 flex items-center justify-between rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <span className="text-sm font-semibold">
          {row.saleReturnId || row.id}
        </span>
        <StatusBadge status={row.status || "—"} />
      </div>
      <dl className="mb-3 grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 sm:grid-cols-3">
        {fields.map((field) => (
          <div key={field.key}>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              {field.label}
            </dt>
            <dd className="break-words">{field.value(row)}</dd>
          </div>
        ))}
      </dl>
      <ReturnItems row={row} />
    </GlobalViewPrint>
  );
}

export function ReturnActions({ row, onReload }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);
  const close = () => setAction(null);

  async function handleAction(value) {
    if (value === "edit") {
      navigate(`/update-feed-sales-return/${row.id}`);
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
        setError("Could not load feed sales return details.");
      }
    }
  }

  return (
    <>
      <div className="flex items-center">
        <ReturnItemsToggle row={row} />
        <RowActions row={row} actions={actions} onAction={handleAction} />
      </div>
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={close}
          title="Feed Sales Return Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <ReturnView row={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading feed sales return details" />
          )}
        </Modal>
      )}
      {action === "status" && (
        <ReturnStatus row={row} onReload={onReload} onClose={close} />
      )}
      {action === "delete" && (
        <EggRecordDelete
          row={row}
          recordId={row.saleReturnId}
          title={title}
          service={service}
          onClose={close}
          onReload={onReload}
        />
      )}
    </>
  );
}
