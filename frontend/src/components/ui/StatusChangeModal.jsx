import Modal from "@/components/ui/Modal";
import { StatusBadge } from "@/components/table";
export default function StatusChangeModal({
  open = true,
  title,
  onClose,
  onSubmit,
  options,
  status,
  onChange,
  saving = false,
  error,
  children,
}) {
  return (
    <Modal
      activeModal={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={title}
      centered
      className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
      themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
      labelClass="hidden"
    >
      <form onSubmit={onSubmit}>
        {children}
        <fieldset
          className="mt-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"
          disabled={saving}
        >
          <legend className="px-2 text-sm font-semibold">Select Status</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {options.map((option) => (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${status === option.value ? "border-teal-500 bg-teal-50 dark:bg-teal-900/30" : "border-slate-200 dark:border-slate-600"}`}
              >
                <input
                  type="radio"
                  name="record_status"
                  value={option.value}
                  checked={status === option.value}
                  onChange={() => onChange(option.value)}
                />
                <StatusBadge status={option.value} />
              </label>
            ))}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="mt-3 text-danger-500">
            {error}
          </p>
        )}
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
            disabled={saving || !status}
            className="btn btn-sm bg-teal-700 text-white disabled:opacity-50"
          >
            {saving ? "Updating..." : "Update Status"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
