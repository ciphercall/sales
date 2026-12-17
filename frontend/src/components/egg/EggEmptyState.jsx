import clsx from "clsx";
import Icon from "@/components/ui/Icon";

export default function EggEmptyState({
  icon = "heroicons:inbox",
  title = "Nothing here yet",
  hint,
  action,
  className,
}) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center gap-1 px-4 py-10 text-center",
        className,
      )}
    >
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <Icon icon={icon} className="h-5 w-5" />
      </span>
      <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">
        {title}
      </p>
      {hint ? (
        <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
