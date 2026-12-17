import clsx from "clsx";
import Icon from "@/components/ui/Icon";

const VARIANTS = {
  primary:
    "bg-primary-500 text-white shadow-sm hover:bg-primary-600 focus-visible:ring-primary-500/40",
  subtle:
    "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-400/40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700",
  outline:
    "border border-primary-500/40 bg-primary-50 text-primary-600 hover:bg-primary-100 focus-visible:ring-primary-500/40 dark:border-primary-400/30 dark:bg-primary-500/10 dark:text-primary-300 dark:hover:bg-primary-500/20",
  success:
    "bg-emerald-500 text-white shadow-sm hover:bg-emerald-600 focus-visible:ring-emerald-500/40",
  warning:
    "bg-amber-500 text-white shadow-sm hover:bg-amber-600 focus-visible:ring-amber-500/40",
  danger:
    "bg-rose-500 text-white shadow-sm hover:bg-rose-600 focus-visible:ring-rose-500/40",
  ghost:
    "text-slate-600 hover:bg-slate-100 focus-visible:ring-slate-400/40 dark:text-slate-300 dark:hover:bg-slate-800",
};

const SIZES = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
};

export function eggButtonClass(variant = "primary", size = "sm", extra) {
  return clsx(
    "inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition focus:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant] || VARIANTS.primary,
    SIZES[size] || SIZES.sm,
    extra,
  );
}

export const eggLinkClass = eggButtonClass;

export default function EggButton({
  variant = "primary",
  size = "sm",
  icon,
  iconClassName,
  className,
  type = "button",
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={eggButtonClass(variant, size, className)}
      {...rest}
    >
      {icon ? (
        <Icon icon={icon} className={clsx("h-4 w-4", iconClassName)} />
      ) : null}
      {children}
    </button>
  );
}
