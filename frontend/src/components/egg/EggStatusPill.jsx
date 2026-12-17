import clsx from "clsx";

const TONES = {
  slate:
    "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
  emerald:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  amber:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  rose: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  sky: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300",
  primary:
    "border-primary-200 bg-primary-50 text-primary-600 dark:border-primary-500/30 dark:bg-primary-500/10 dark:text-primary-300",
};

const DOTS = {
  slate: "bg-slate-400",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  sky: "bg-sky-500",
  primary: "bg-primary-500",
};

const STATUSES = {
  draft: ["slate", "Draft"],
  pending: ["amber", "Pending"],
  running: ["emerald", "Running"],
  closed: ["rose", "Closed"],
  review: ["amber", "Needs review"],
  needs_review: ["amber", "Needs review"],
  reviewed: ["emerald", "Reviewed"],
  parsed: ["emerald", "Parsed"],
  unparsed: ["rose", "Unparsed"],
  no_tender: ["amber", "No tender"],
  no_dealer: ["rose", "No dealer"],
  sent: ["emerald", "Sent"],
  failed: ["rose", "Failed"],
  dry_run: ["sky", "Dry run"],
  sold: ["emerald", "Sold"],
  unsold: ["slate", "Not sold"],
};

export default function EggStatusPill({ status, label, tone, className }) {
  const key = String(status ?? "")
    .trim()
    .toLowerCase();
  const [statusTone, statusLabel] = STATUSES[key] || [
    "slate",
    key ? key.replace(/_/g, " ") : "—",
  ];
  const resolvedTone = TONES[tone] ? tone : statusTone;

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize",
        TONES[resolvedTone],
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={clsx(
          "h-1.5 w-1.5 flex-none rounded-full",
          DOTS[resolvedTone],
        )}
      />
      {label ?? statusLabel}
    </span>
  );
}
