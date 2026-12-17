import { StatusBadge } from "@/components/table";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import {
  journalColumns,
  date,
  money,
  amount,
  statusLabel,
  text,
} from "./journalColumns";
export default function JournalEntryView({ details, printTarget }) {
  return (
    <GlobalViewPrint
      title="Journal Entry Details"
      documentTitle={`Journal Entry - ${details.voucherNo || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(permissions.jEntry.print)}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 dark:border-teal-800 dark:bg-teal-950/30">
        <div>
          <h3 className="text-lg font-semibold">{text(details.voucherNo)}</h3>
          <p className="mt-1 text-sm">{date(details.voucherDate)}</p>
        </div>
        <div className="text-right">
          <p className="mb-2 text-lg font-semibold">{money(amount(details))}</p>
          <StatusBadge status={statusLabel(details)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {journalColumns
          .filter((column) => column.fields)
          .map((column) => (
            <section
              key={column.key}
              className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/50"
            >
              <h3 className="mb-2 text-sm font-semibold">{column.label}</h3>
              <dl className="space-y-2">
                {column.fields.map((field) => (
                  <div
                    key={field.key}
                    className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2"
                  >
                    <dt className="text-xs text-slate-500 dark:text-slate-400">
                      {field.label}
                    </dt>
                    <dd className="break-words text-[13px] leading-5">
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
