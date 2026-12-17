import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import CSVClass from "./CSVClass";

const ExportCSV = ({ data = [] }) => {
  function onExport(arr) {
    const csvDriver = new CSVClass();
    csvDriver.download(arr);
  }

  return (
    <button
      type="button"
      className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-cyan-300 bg-cyan-400 px-3 text-xs font-semibold text-slate-950 shadow-sm transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 dark:border-cyan-400/40 dark:focus-visible:ring-offset-slate-900"
      onClick={() => onExport(data)}
    >
      <ArrowDownTrayIcon aria-hidden="true" className="h-5 w-5" />
      Export
    </button>
  );
};

export default ExportCSV;
