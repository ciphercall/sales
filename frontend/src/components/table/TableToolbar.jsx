import { AddButton, CloseButton, PrintButton } from "@/components/ui/UiButton";
import Renderer from "@/components/ui/authorization/Renderer";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import clsx from "clsx";

export default function TableToolbar({
  summaryItems = [],
  compactSummary = false,
  mobileActions = false,
  filterActions = false,
  printing = false,
  onTogglePrint,
  printLabel = "Print",
  closePrintLabel = "Close Print",
  printPermission,
  addTo,
  addLabel = "Add",
  addPermission,
  children,
}) {
  return (
    <div className="my-2 flex flex-wrap items-center justify-between gap-4">
      <div
        className={
          compactSummary
            ? "flex w-full items-center gap-1 text-[10px] sm:w-auto sm:gap-2 sm:text-xs"
            : "ml-2 flex flex-wrap items-center gap-3 text-sm"
        }
      >
        {summaryItems.map((item, index) => (
          <span
            key={item.key ?? item.label}
            className={clsx(
              "inline-flex items-center rounded-lg py-1 font-medium text-white shadow",
              compactSummary
                ? "flex-1 justify-center whitespace-nowrap px-1.5 sm:flex-none sm:px-2"
                : "px-3",
              item.className ??
                (index % 2 ? "bg-info-700/90" : "bg-indigo-600/90"),
            )}
          >
            {item.label}: {item.value ?? 0}
          </span>
        ))}
      </div>
      <div
        className={
          mobileActions
            ? "grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-4 [&>a>span]:text-xs [&>a>svg]:shrink-0 [&>a]:items-center [&>a]:justify-center [&>a]:whitespace-nowrap [&>a]:px-2 [&>button:last-child]:col-span-2 sm:[&>button:last-child]:col-span-1 [&>button>span]:text-xs [&>button>svg]:shrink-0 [&>button]:items-center [&>button]:justify-center [&>button]:whitespace-nowrap [&>button]:px-2"
            : "flex items-center gap-4"
        }
      >
        {onTogglePrint && (
          <Renderer permissions={printPermission ? [printPermission] : []}>
            {printing ? (
              <CloseButton
                onClick={onTogglePrint}
                title={closePrintLabel}
                btnClassName={
                  filterActions
                    ? `${closePrintButtonClass} !bg-danger-600 hover:!bg-danger-700`
                    : undefined
                }
              />
            ) : (
              <PrintButton
                onClick={onTogglePrint}
                title={printLabel}
                btnClassName={
                  filterActions
                    ? `${secondaryFilterButtonClass} !bg-transparent hover:!bg-slate-100 dark:hover:!bg-white/10`
                    : undefined
                }
                titleClassName={filterActions ? "!text-current" : undefined}
                iconClassName={filterActions ? "!text-current" : undefined}
              />
            )}
          </Renderer>
        )}
        {addTo && (
          <Renderer permissions={addPermission ? [addPermission] : []}>
            <AddButton
              to={addTo}
              title={addLabel}
              btnClassName={filterActions ? createFilterButtonClass : "btn-sm bg-primary-500"}
              titleClassName={filterActions ? "!text-current" : "text-white"}
              iconClassName={filterActions ? "!text-current" : "text-white"}
            />
          </Renderer>
        )}
        {children}
      </div>
    </div>
  );
}
