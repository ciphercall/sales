import { StatusBadge } from "@/components/table";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import {
  transferColumns,
  text,
  date,
  money,
} from "@/pages/bank-transfer/transferColumns";
export default function BankTransferDetails({ details, printTarget }) {
  if (!details) return <p role="status">Loading transfer details…</p>;
  return (
    <GlobalViewPrint
      title="Bank Transfer Details"
      documentTitle={`Bank Transfer - ${details.btrId || details.id}`}
      printTarget={printTarget}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-800 dark:bg-teal-950/30">
        <div>
          <h3 className="text-lg font-semibold">{text(details.btrId)}</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {date(details.transactionDate)}
          </p>
        </div>
        <div className="text-right">
          <p className="mb-2 text-lg font-semibold">{money(details.amount)}</p>
          <StatusBadge status={details.status} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {transferColumns
          .filter((column) => column.fields)
          .map((column) => (
            <section
              key={column.key}
              className="rounded-xl border border-slate-200 p-5 dark:border-slate-700 dark:bg-slate-800/50"
            >
              <h3 className="mb-4 text-sm font-semibold">{column.label}</h3>
              <dl className="space-y-3">
                {column.fields.map((field) => (
                  <div key={field.key}>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">
                      {field.label}
                    </dt>
                    <dd className="mt-1 break-words text-sm">
                      {field.value(details)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
      </div>
    </GlobalViewPrint>
  );
}
