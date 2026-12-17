import { useState } from "react";
import Modal from "@/components/ui/Modal";
export default function PrintOptions({
  total,
  onClose,
  onGenerate,
  title = "Print Egg Production Ledger",
  allowCurrentPage = true,
}) {
  const [mode, setMode] = useState(allowCurrentPage ? "current" : "all"),
    [from, setFrom] = useState(1),
    [to, setTo] = useState(Math.min(1000, total)),
    [size, setSize] = useState(500);
  const valid =
    mode !== "range" ||
    (Number.isInteger(Number(from)) &&
      Number.isInteger(Number(to)) &&
      Number(from) >= 1 &&
      Number(to) >= Number(from) &&
      Number(to) <= total);
  const count =
    mode === "all"
      ? total
      : mode === "range"
        ? Math.max(0, Number(to) - Number(from) + 1)
        : 0;
  return (
    <Modal
      activeModal
      centered
      title={title}
      onClose={onClose}
      labelClass="hidden"
      className="max-w-2xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
      themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (valid)
            onGenerate({
              mode,
              from: Number(from),
              to: Number(to),
              size: Number(size),
            });
        }}
      >
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">
            Records to print
          </legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              ["current", "Current page"],
              ["range", "Record range"],
              ["all", "All records"],
            ]
              .filter(([value]) => allowCurrentPage || value !== "current")
              .map(([value, label]) => (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${mode === value ? "border-teal-500 bg-teal-50 dark:bg-teal-950/40" : "border-slate-300 dark:border-slate-600"}`}
                >
                  <input
                    type="radio"
                    name="print-scope"
                    value={value}
                    checked={mode === value}
                    onChange={() => setMode(value)}
                  />
                  {label}
                </label>
              ))}
          </div>
        </fieldset>
        {mode === "range" && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-sm">
              From record
              <input
                aria-label="From record"
                type="number"
                min="1"
                max={total}
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                className="form-control mt-1"
              />
            </label>
            <label className="text-sm">
              To record
              <input
                aria-label="To record"
                type="number"
                min="1"
                max={total}
                value={to}
                onChange={(event) => setTo(event.target.value)}
                className="form-control mt-1"
              />
            </label>
          </div>
        )}
        {mode !== "current" && (
          <label className="mt-4 block text-sm">
            Records per PDF
            <select
              aria-label="Records per PDF"
              value={size}
              onChange={(event) => setSize(Number(event.target.value))}
              className="form-control mt-1"
            >
              <option value={500}>500</option>
              <option value={1000}>1000</option>
            </select>
          </label>
        )}
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
          {mode === "current"
            ? "Preview the records currently on this page."
            : `${count.toLocaleString()} records · ${Math.ceil(count / size)} PDF parts. Only the selected part loads for preview.`}
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Uses the filters applied to the table. Record ranges refer to report
          positions, not record IDs.
        </p>
        {!valid && (
          <p role="alert" className="mt-2 text-sm text-danger-500">
            Enter a range between 1 and {total}.
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm border border-slate-300 dark:border-slate-600"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!valid || !total}
            className="btn btn-sm bg-teal-700 text-white disabled:opacity-50"
          >
            Generate Preview
          </button>
        </div>
      </form>
    </Modal>
  );
}
