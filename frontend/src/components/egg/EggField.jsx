import clsx from "clsx";

export default function EggField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className,
}) {
  return (
    <div className={clsx("min-w-0", className)}>
      {label ? (
        <label
          className="form-label mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
          htmlFor={htmlFor}
        >
          {label}
          {required ? <span className="text-rose-500"> *</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-rose-500">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[11px] text-slate-400 dark:text-slate-500">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
