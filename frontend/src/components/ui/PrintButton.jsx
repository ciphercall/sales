import { PrinterIcon } from "@heroicons/react/24/solid";
import clsx from "clsx";

export default function PrintButton({ onClick, className }) {
  return (
    <div className="ml-2 border-l border-gray-300 pl-2 dark:border-gray-600 print:hidden">
      <button type="button" onClick={onClick} title="Print">
        <PrinterIcon
          className={clsx(
            "h-8 w-8 text-blue-600 hover:text-green-600",
            className,
          )}
        />
      </button>
    </div>
  );
}
