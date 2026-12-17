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
import FeedBookingService from "@/services/FeedBookingService";
import permissions from "@/constant/permissions";
import { text } from "../bank-ledger/ledgerHelpers.js";
import { bookingColumns, bookingItemFields } from "./bookingColumns";

const access = permissions.feedBooking;
const service = new FeedBookingService();
const title = "Feed Booking";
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
const itemColumns = bookingItemFields.map(({ key, label, value }) => ({
  key,
  header: label,
  render: value,
}));

export const BookingExpansion = createContext(null);

export function BookingItems({ row, expanded = false }) {
  return (
    <div
      id={expanded ? `feed-booking-items-${row.id}` : undefined}
      className="overflow-x-auto"
    >
      <DataTable
        className={
          expanded
            ? "min-w-[32rem] text-xs [&>thead>tr>th]:!static [&>thead>tr>th]:!bg-slate-200 dark:[&>thead>tr>th]:!bg-slate-800"
            : "min-w-[32rem] print:min-w-0"
        }
        data={row.feed_bookings || []}
        columns={itemColumns}
        rowKey={(item, index) => item.id ?? index}
        emptyMessage="No booking items found."
      />
    </div>
  );
}

function BookingItemsToggle({ row }) {
  const { expandedIds, toggle } = useContext(BookingExpansion);
  const expanded = expandedIds.has(row.id);
  return (
    <button
      type="button"
      aria-label={`Toggle booking items for ${row.bookingId || row.id}`}
      aria-expanded={expanded}
      aria-controls={expanded ? `feed-booking-items-${row.id}` : undefined}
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

export function BookingStatus({ row, onReload, onClose }) {
  return (
    <EggRecordStatus
      row={row}
      recordId={row.bookingId}
      title={title}
      permission={access.approved}
      service={service}
      onReload={onReload}
      onClose={onClose}
    />
  );
}

function BookingView({ row, printTarget }) {
  const fields = bookingColumns
    .flatMap((column) => column.fields || [column])
    .concat([
      {
        key: "saleCategory",
        label: "Sale Category",
        value: (row) => text(row.saleCategory?.name),
      },
      {
        key: "commission",
        label: "Commission No",
        value: (row) => text(row.commission?.commissionNo),
      },
      {
        key: "discountType",
        label: "Discount Type",
        value: (row) => text(row.discountType),
      },
    ]);
  return (
    <GlobalViewPrint
      title="Feed Booking Details"
      documentTitle={`Feed Booking - ${row.bookingId || row.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(access.print)}
    >
      <div className="mb-3 flex items-center justify-between rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <span className="text-sm font-semibold">{row.bookingId || row.id}</span>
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
      <BookingItems row={row} />
    </GlobalViewPrint>
  );
}

export function BookingActions({ row, onReload }) {
  const navigate = useNavigate();
  const [action, setAction] = useState(null);
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);
  const close = () => setAction(null);

  async function handleAction(value) {
    if (value === "edit") {
      navigate(`/update-feed-booking/${row.id}`);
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
        setError("Could not load feed booking details.");
      }
    }
  }

  return (
    <>
      <div className="flex items-center">
        <BookingItemsToggle row={row} />
        <RowActions row={row} actions={actions} onAction={handleAction} />
      </div>
      {action === "view" && (
        <Modal
          activeModal
          centered
          onClose={close}
          title="Feed Booking Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          {error ? (
            <p role="alert">{error}</p>
          ) : details ? (
            <BookingView row={details} printTarget={printTarget} />
          ) : (
            <WaveLoader label="Loading feed booking details" />
          )}
        </Modal>
      )}
      {action === "status" && (
        <BookingStatus row={row} onReload={onReload} onClose={close} />
      )}
      {action === "delete" && (
        <EggRecordDelete
          row={row}
          recordId={row.bookingId}
          title={title}
          service={service}
          onClose={close}
          onReload={onReload}
        />
      )}
    </>
  );
}
