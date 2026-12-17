import "./ExpenditureAppearance.css";
import Modal from "@/components/ui/Modal";
import { StatusBadge } from "@/components/table";
import { money, status } from "./voucherColumns";
export default function VoucherStatusModal({
  voucher,
  selectedStatus,
  onSelect,
  onClose,
  onConfirm,
  saving,
}) {
  return (
    <Modal
      activeModal
      centered
      title="Update Expenditure Voucher Status"
      onClose={onClose}
      labelClass="hidden"
      className="expenditure-glow-modal max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
      themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm();
        }}
      >
        <div className="mb-4 rounded-xl border border-slate-200 p-4 dark:border-slate-600">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold">{voucher.voucherNo}</span>
            <StatusBadge status={status(voucher)} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span>{voucher.companyName}</span>
            <span>{voucher.sectorName}</span>
            <span>Net Amount: {money(voucher.netAmount)}</span>
          </div>
        </div>
        <fieldset
          disabled={saving}
          className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
        >
          <legend className="px-2 text-sm font-semibold">Select Status</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {["draft", "approved", "declined"].map((value) => (
              <label
                key={value}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${selectedStatus === value ? "border-teal-500 bg-teal-50 dark:bg-teal-900/30" : "border-slate-200 dark:border-slate-600"}`}
              >
                <input
                  type="radio"
                  name="voucher_status"
                  checked={selectedStatus === value}
                  onChange={() => onSelect(value)}
                />
                <StatusBadge status={value} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="btn btn-sm border border-slate-300 dark:border-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || selectedStatus === status(voucher)}
            className="btn btn-sm bg-teal-700 text-white disabled:opacity-50"
          >
            {saving ? "Updating..." : "Update Status"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
