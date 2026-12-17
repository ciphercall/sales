const actionButton =
  "inline-flex min-h-[38px] items-center gap-2 !px-3.5 focus-visible:ring-2 focus-visible:ring-amber-500";

export const searchButtonClass =
  `${actionButton} bg-amber-400 font-semibold text-slate-950 hover:bg-amber-300`;

export const secondaryFilterButtonClass =
  `${actionButton} border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-sky-100/35 dark:text-slate-100 dark:hover:bg-white/10`;

export const createFilterButtonClass =
  `${actionButton} !border-amber-300 !bg-amber-50 !text-amber-900 hover:!bg-amber-100 dark:!border-amber-400/40 dark:!bg-amber-400/20 dark:!text-amber-200 dark:hover:!bg-amber-400/30`;

export const closePrintButtonClass =
  `${actionButton} bg-danger-600 text-white hover:bg-danger-700`;

export const filterActionsClass =
  "border-t border-yellow-500/40 pt-3 dark:border-yellow-900/60";

export const filterToolbarClass =
  `${filterActionsClass} col-span-full -mx-4 mt-1 flex flex-wrap items-center justify-between gap-3 px-4 py-3`;
