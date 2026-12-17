import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DataTable, RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import WaveLoader from "@/components/ui/WaveLoader";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import {
  EggRecordDelete,
  EggRecordStatus,
} from "@/components/encaps/EggRecordMutations";
import AuthorizationService from "@/services/AuthorizationService";
import StockAdjustmentService from "@/services/StockAdjustmentService";
import permissions from "@/constant/permissions";
import { adjustmentColumns } from "./adjustmentColumns";

const access = permissions.stockAdjustment;
const service = new StockAdjustmentService();
const title = "Stock Adjustment";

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

export function AdjustmentStatus({ row, onReload, onClose }) {
  if (!row.showActions) return null;
  return (
    <EggRecordStatus
      row={row}
      recordId={row.adjId}
      statusId={row.adjId}
      title={title}
      permission={access.approved}
      service={service}
      onReload={onReload}
      onClose={onClose}
    />
  );
}

const findColumn = (key) =>
  adjustmentColumns.find((column) => column.key === key);
const findField = (group, key) =>
  findColumn(group).fields.find((field) => field.key === key);
const detailsColumns = [
  findField("stock", "product"),
  findField("balance", "initialQty"),
  findColumn("adjQty"),
  findField("balance", "finalQty"),
  findField("reason", "note"),
].map(({ key, label, value }) => ({ key, header: label, render: value }));

function AdjustmentView({ rows, printTarget }) {
  const row = rows[0];
  const fields = [
    findField("identity", "adjId"),
    findField("stock", "sector"),
    findField("identity", "date"),
    findField("reason", "adjType"),
    findField("reason", "adjCategory"),
    ...findColumn("authorization").fields,
  ];
  return (
    <GlobalViewPrint
      title="Stock Adjustment Details"
      documentTitle={`Stock Adjustment - ${row.adjId || row.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(access.print)}
    >
      <dl className="mb-3 grid gap-3 rounded-xl bg-teal-50 p-3 text-sm dark:bg-teal-950/30 sm:grid-cols-3">
        {fields.map((field) => (
          <div key={field.key}>
            <dt className="text-xs text-slate-500 dark:text-slate-400">
              {field.label}
            </dt>
            <dd className="break-words font-semibold">{field.value(row)}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto">
        <DataTable
          className="min-w-[32rem] print:min-w-0"
          data={rows}
          columns={detailsColumns}
        />
      </div>
    </GlobalViewPrint>
  );
}

export function AdjustmentActions({ row, onReload }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);

  if (!row.showActions) return null;
  const close = () => setAction(null);
  async function handleAction(value) {
    if (value === "edit") {
      navigate(`/update-stock-adj/${row.id}`);
      return;
    }
    setAction(value);
    if (value === "view") {
      setDetails(null);
      setError("");
      try {
        const records = await service.getOne(row.adjId);
        if (!Array.isArray(records) || !records.length) throw new Error();
        setDetails(records);
      } catch {
        setError("Could not load stock adjustment details.");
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
          onClose={close}
          title="Stock Adjustment Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <AdjustmentView rows={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading stock adjustment details" />
          )}
        </Modal>
      )}
      {action === "status" && (
        <AdjustmentStatus row={row} onReload={onReload} onClose={close} />
      )}
      {action === "delete" && (
        <EggRecordDelete
          row={row}
          recordId={row.adjId}
          title={title}
          service={service}
          onClose={close}
          onReload={onReload}
        />
      )}
    </>
  );
}
