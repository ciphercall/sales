import WaveLoader from "@/components/ui/WaveLoader";
import { useState } from "react";
import DailyPriceService from "@/services/DailyPriceService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import Modal from "@/components/ui/Modal";
import { RowActions } from "@/components/table";
import DailyPriceDetails from "@/components/encaps/daily-prices/DailyPriceDetails";
import UpdateDailyPriceStatus from "@/components/encaps/daily-prices/UpdateDailyPriceStatus";
import UpdateDailyPriceModal from "@/components/encaps/daily-prices/UpdateDailyPriceModal";
import { priceColumns, dateValue, money } from "./priceColumns";
import AuthorizationService from "@/services/AuthorizationService";

import DeleteDailyPriceDialog from "@/components/encaps/daily-prices/DeleteDailyPriceDialog";
import { toast } from "react-toastify";
const service = new DailyPriceService();
export function DailyPriceStatusCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  return (
    <Renderer
      permissions={[permissions.dailyPrice.approved]}
      status={row.status}
    >
      <UpdateDailyPriceStatus
        label={row.status}
        details={details}
        onSuccess={onReload}
        onOpen={async () => {
          setDetails(null);
          try {
            setDetails(await service.getOne(row.id));
          } catch (error) {
            toast.error(
              error?.response?.data?.message ||
                "Could not load daily price details.",
            );
          }
        }}
      />
    </Renderer>
  );
}

export function DailyPriceActionCell({ row, onReload }) {
  const [details, setDetails] = useState(null);
  const [action, setAction] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);
  const load = async () => {
    try {
      setDetails(await service.getOne(row.id));
    } catch {
      toast.error("Could not load daily price details.");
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
      permission: permissions.dailyPrice.read,
    },
    {
      value: "status",
      label: "Status",
      icon: "heroicons-outline:cog",
      permission: permissions.dailyPrice.approved,
    },
    {
      value: "history",
      label: "Price History",
      icon: "heroicons-outline:clock",
      permission: permissions.dailyPrice.read,
    },
    {
      value: "edit",
      label: "Edit",
      icon: "heroicons:pencil-square",
      permission: permissions.dailyPrice.update,
    },
    {
      value: "delete",
      label: "Delete",
      icon: "heroicons-outline:trash",
      permission: permissions.dailyPrice.delete,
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
          title="Daily Price Details"
          headerActions={<div ref={setPrintTarget} />}
          centered
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
          labelClass="hidden"
        >
          {details ? (
            <DailyPriceDetails details={details} printTarget={printTarget} />
          ) : (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading daily price details" />
            </div>
          )}
        </Modal>
      )}
      {action === "history" && (
        <Modal
          activeModal
          centered
          title="Daily Price History"
          onClose={() => setAction(null)}
          className="max-w-5xl !rounded-2xl"
          themeClass="bg-teal-800 dark:bg-teal-950"
          labelClass="hidden"
        >
          <PriceHistory rows={row.daily_price_histories || []} />
        </Modal>
      )}
      {action === "edit" && (
        <UpdateDailyPriceModal
          open
          hideTrigger
          setOpen={setOpen}
          onOpen={load}
          details={details}
          onSuccess={onReload}
        />
      )}
      {action === "status" && (
        <UpdateDailyPriceStatus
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
        <DeleteDailyPriceDialog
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

function PriceHistory({ rows }) {
  return (
    <div className="overflow-auto">
      <table className="w-full text-sm">
        <thead className="bg-amber-100 dark:bg-yellow-900">
          <tr>
            {[
              "Product",
              "Category",
              "Available Qty",
              "Old Price",
              "New Price",
              "Date",
              "Time",
            ].map((label) => (
              <th key={label} className="p-2 text-left">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((item, index) => (
            <tr
              key={item.id ?? index}
              className="border-b border-slate-200 dark:border-slate-700"
            >
              {[
                item.product?.productName,
                item.category?.name,
                item.availableQty,
                money(item.price),
                money(item.newPrice),
                dateValue(item.date),
                item.time,
              ].map((value, i) => (
                <td key={i} className="p-2">
                  {value ?? "—"}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td colSpan={7} className="p-5 text-center">
                No price history found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
export function InlinePriceCell({ row, field, onReload }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const displayed =
    field === "date" ? dateValue(row.date) : money(row.currentPrice);
  if (!new AuthorizationService().canShow(permissions.dailyPrice.update))
    return <span>{displayed || "—"}</span>;
  async function save(event) {
    event.preventDefault();
    if (saving) return;
    if (
      value === "" ||
      (field === "currentPrice" &&
        (!Number.isFinite(Number(value)) || Number(value) < 0))
    ) {
      setError("Enter a valid value.");
      return;
    }
    if (String(value) === String(row[field])) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = new FormData();
      payload.append("_method", "PATCH");
      payload.append("id", row.id);
      payload.append(field, value);
      if (field === "date") payload.append("currentPrice", row.currentPrice);
      await new DailyPriceService().update(row.id, payload);
      setEditing(false);
      await onReload?.();
      toast.success("Data updated successfully!");
    } catch (error) {
      setError(
        error?.response?.data?.message || "Could not update daily price.",
      );
    } finally {
      setSaving(false);
    }
  }
  return editing ? (
    <form onSubmit={save} className="min-w-[150px] space-y-2">
      <input
        aria-label={`Edit ${field} for price ${row.id}`}
        autoFocus
        type={field === "date" ? "date" : "number"}
        step={field === "date" ? undefined : "any"}
        value={value}
        disabled={saving}
        onChange={(event) => setValue(event.target.value)}
        className="w-full rounded border border-slate-400 bg-white p-1 dark:bg-slate-900"
      />
      <div className="flex gap-2">
        <button
          disabled={saving}
          className="text-teal-600 dark:text-teal-400"
          type="submit"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          disabled={saving}
          type="button"
          onClick={() => setEditing(false)}
        >
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="text-danger-500">
          {error}
        </p>
      )}
    </form>
  ) : (
    <button
      type="button"
      title="Click to edit"
      aria-label={`Edit ${field} for price ${row.id}`}
      className="rounded px-1 text-left underline decoration-dotted underline-offset-4"
      onClick={() => {
        setValue(
          field === "date"
            ? dateValue(row.date)
            : String(row.currentPrice ?? ""),
        );
        setError("");
        setEditing(true);
      }}
    >
      {displayed || "—"}
    </button>
  );
}
