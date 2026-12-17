import clsx from "clsx";

export const Table = ({ className, ...props }) => (
  <table
    className={clsx(
      "w-full table-auto border-collapse border border-yellow-500 text-left text-sm text-gray-700 dark:border-yellow-900 dark:text-gray-200",
      className,
    )}
    {...props}
  />
);
export const TableHead = ({ className, ...props }) => (
  <thead
    className={clsx(
      "bg-amber-500 text-xs uppercase dark:bg-yellow-900 dark:text-white",
      className,
    )}
    {...props}
  />
);
export const TableHeaderCell = ({ className, ...props }) => (
  <th
    scope="col"
    className={clsx(
      "border border-amber-500 px-6 py-3 text-left text-xs font-medium uppercase dark:border-yellow-900",
      className,
    )}
    {...props}
  />
);
export const TableBody = ({ className, ...props }) => (
  <tbody
    className={clsx(
      "bg-white text-gray-700 dark:bg-slate-900 dark:text-gray-200",
      className,
    )}
    {...props}
  />
);
export const TableRow = ({ className, ...props }) => (
  <tr
    className={clsx(
      "transition-colors hover:bg-amber-50 dark:hover:bg-slate-800",
      className,
    )}
    {...props}
  />
);
export const TableCell = ({ className, ...props }) => (
  <td
    className={clsx(
      "border border-yellow-500 p-2 text-sm dark:border-yellow-900",
      className,
    )}
    {...props}
  />
);
export const TableFooter = ({ className, ...props }) => (
  <tfoot
    className={clsx(
      "border-t-2 bg-amber-100 font-semibold dark:bg-yellow-900/30 dark:text-gray-200",
      className,
    )}
    {...props}
  />
);
