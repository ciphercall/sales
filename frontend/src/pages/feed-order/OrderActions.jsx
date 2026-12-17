import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { DataTable, RowActions, StatusBadge } from "@/components/table";
import Icon from "@/components/ui/Icon";
import Modal from "@/components/ui/Modal";
import WaveLoader from "@/components/ui/WaveLoader";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import Renderer from "@/components/ui/authorization/Renderer";
import { EggRecordDelete } from "@/components/encaps/EggRecordMutations";
import UpdateFeedOrderStatus from "@/components/encaps/feed-orders/UpdateFeedOrderStatus";
import AuthorizationService from "@/services/AuthorizationService";
import FeedOrderService from "@/services/FeedOrderService";
import { toSectorCode } from "@/services/SectorService";
import permissions from "@/constant/permissions";
import {
  dealerName,
  driverInfo,
  orderColumns,
  orderPrintDetails,
  salesPoint,
} from "./orderColumns";

const access = permissions.feedOrder;
const service = new FeedOrderService();
export const OrderExpansion = createContext(null);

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
    value: "invoice",
    label: "Invoice / Challan",
    icon: "heroicons-outline:document-text",
    permission: access.invoiceChallanFeed,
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

export function OrderItems({ row, inView = false }) {
  const { showSales, showReturns, showPrice } = useContext(OrderExpansion);
  const tables = orderPrintDetails.filter((table) =>
    table.key === "sales"
      ? inView || showSales
      : showReturns && table.rows(row).length > 0,
  );
  return (
    <div
      id={inView ? undefined : `feed-order-items-${row.id}`}
      className="space-y-2"
    >
      {tables.map((table) => (
        <section
          key={table.key}
          aria-label={table.label}
          className="overflow-x-auto"
        >
          <h3 className="mb-1 !text-xs font-semibold text-slate-600 dark:text-slate-300">
            {table.label}
          </h3>
          <DataTable
            data={table.rows(row)}
            columns={table.columns
              .filter((column) => showPrice || column.key !== "salePrice")
              .map(({ key, label, value }) => ({
                key,
                header: label,
                render: value,
              }))}
            className="min-w-[32rem] text-xs [&>thead>tr>th]:!static [&>thead>tr>th]:!bg-slate-200 dark:[&>thead>tr>th]:!bg-slate-800"
            rowKey={(item, index) => item.id ?? index}
            emptyMessage="No sales items found."
          />
        </section>
      ))}
    </div>
  );
}

function OrderItemsToggle({ row }) {
  const { expandedIds, toggle } = useContext(OrderExpansion);
  const expanded = expandedIds.has(row.id);
  return (
    <button
      type="button"
      aria-label={`Toggle order items for ${row.feedId || row.id}`}
      aria-expanded={expanded}
      aria-controls={expanded ? `feed-order-items-${row.id}` : undefined}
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

export function OrderStatus({ row, onReload, onClose }) {
  return (
    <Renderer permissions={[access.approved]} status={row.status}>
      <UpdateFeedOrderStatus
        label={row.status}
        details={row}
        onSuccess={onReload}
        onClose={onClose}
      />
    </Renderer>
  );
}

function OrderView({ row, printTarget }) {
  const fields = orderColumns.flatMap((column) => column.fields || [column]);
  return (
    <GlobalViewPrint
      title="Feed Order Details"
      documentTitle={`Feed Order - ${row.feedId || row.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(access.print)}
    >
      <div className="mb-3 flex justify-between rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <span className="font-semibold">{row.feedId || row.id}</span>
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
      <OrderItems row={row} inView />
    </GlobalViewPrint>
  );
}

function invoiceData(row) {
  const {
    booking,
    commission,
    dealer,
    labInfo,
    othersCost,
    saleCategory,
    sector,
  } = row;
  return {
    ...row,
    booking: {
      name: [
        booking?.bookingId,
        booking?.dealerCode,
        booking?.tradeName,
        booking?.zoneName,
      ]
        .filter(Boolean)
        .join(" "),
    },
    commission: commission?.commissionNo,
    dealer: { name: dealerName(row), phone: dealer?.phone },
    saleCategory: saleCategory?.name,
    sector: salesPoint(row),
    sectorCode: toSectorCode(sector),
    description: sector?.description,
    labInfo: {
      name: [labInfo?.labourName, labInfo?.name].filter(Boolean).join("-"),
    },
    action: row.id,
    status: { id: row.id, status: row.status },
    outTransportInfo:
      typeof row.outTransportInfo === "string"
        ? driverInfo(row)
        : [
            row.outTransportInfo?.driverName,
            row.outTransportInfo?.driverPhone,
            row.outTransportInfo?.driverPlace,
          ]
            .map((value) => value || "Null")
            .join(", "),
    othersCost: {
      display: [othersCost?.othersName, othersCost?.othersMoney]
        .filter((value) => value != null)
        .join(" "),
      original: othersCost || { othersName: "", othersMoney: 0 },
    },
  };
}

export function OrderActions({ row, onReload }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);
  const close = () => setAction(null);

  async function handleAction(value) {
    if (value === "edit") {
      navigate(`/update-feed-order/${row.id}`);
      return;
    }
    if (value === "invoice") {
      if (row.status !== "approved") {
        toast.error("Order must be approved before generating an invoice!");
        return;
      }
      localStorage.setItem("feedOrder", JSON.stringify(invoiceData(row)));
      navigate(`/feed-order-invoice?id=${row.id}`);
      return;
    }
    setAction(value);
    if (value === "view") {
      setDetails(null);
      setError("");
      try {
        const result = await service.getOne(row.id);
        if (!result) throw new Error();
        setDetails({
          ...row,
          ...result,
          employeeName: result.employeeName || row.employeeName,
        });
      } catch {
        setError("Could not load feed order details.");
      }
    }
  }

  return (
    <>
      <div className="flex items-center">
        <OrderItemsToggle row={row} />
        <RowActions row={row} actions={actions} onAction={handleAction} />
      </div>
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={close}
          title="Feed Order Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <OrderView row={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading feed order details" />
          )}
        </Modal>
      )}
      {action === "status" && (
        <OrderStatus row={row} onReload={onReload} onClose={close} />
      )}
      {action === "delete" && (
        <EggRecordDelete
          row={row}
          recordId={row.feedId}
          title="Feed Order"
          service={service}
          onClose={close}
          onReload={onReload}
        />
      )}
    </>
  );
}
