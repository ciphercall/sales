import { detailColumns } from "./periodColumns";
export default function PeriodSalesDetails({ row }) {
  const details = Array.isArray(row.details) ? row.details : [];
  if (!details.length)
    return (
      <span className="text-slate-500 dark:text-slate-400">
        No sales details.
      </span>
    );
  return (
    <div className="w-full overflow-x-auto">
      <table
        aria-label={`Sales details for ${row.periodLabel} - ${row.productname}`}
        className="w-full min-w-[1000px] border-collapse text-xs"
      >
        <thead>
          <tr>
            {detailColumns.map((column) => (
              <th
                key={column.key}
                className="border border-amber-300 bg-amber-100 p-2 text-left text-slate-800 dark:border-yellow-800 dark:bg-yellow-950 dark:text-slate-200"
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {details.map((detail, index) => (
            <tr key={detail.id ?? index}>
              {detailColumns.map((column) => (
                <td
                  key={column.key}
                  className="border border-slate-200 p-2 align-top dark:border-slate-700"
                >
                  {column.value(detail)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
