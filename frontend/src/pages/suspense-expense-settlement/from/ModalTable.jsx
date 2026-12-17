import {
  Table as TABLE,
  TableHead as THEAD,
  TableRow as HTR,
  TableHeaderCell as TH,
  TableBody as TBODY,
  TableCell as TD,
} from "@/components/table";
import clsx from "clsx";
export default function ModalTable({ columns, children, total, type }) {
  return (
    <div
      className={clsx(
        "overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700",
        type !== "settlement" && "h-60 overflow-y-auto",
      )}
    >
      <TABLE>
        <THEAD className={clsx(type === "settlement" && "bg-yellow-900")}>
          <HTR>
            {columns.map((column, i) => (
              <TH key={i}>{column}</TH>
            ))}
          </HTR>
        </THEAD>

        <TBODY>{children}</TBODY>

        {total != null && (
          <tfoot
            className={clsx(
              type === "settlement"
                ? "sticky bottom-0 bg-yellow-900/50"
                : "sticky bottom-0 bg-yellow-900",
            )}
          >
            <HTR>
              <TD
                colSpan={columns.length - 2}
                className="text-right font-semibold"
              >
                Total
              </TD>
              <TD className="text-right font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {Number(total || 0).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </TD>
              <TD />
            </HTR>
          </tfoot>
        )}
      </TABLE>
    </div>
  );
}
