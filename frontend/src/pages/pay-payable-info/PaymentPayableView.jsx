import WaveLoader from "@/components/ui/WaveLoader";
import { StatusBadge } from "@/components/table";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import {
  payableColumns,
  amount,
  date,
  money,
  statusLabel,
  text,
} from "./payableColumns";
export default function PaymentPayableView({ details, printTarget }) {
  if (!details)
    return (
      <div className="flex justify-center p-4">
        <WaveLoader label="Loading payment details" />
      </div>
    );
  const party =
    details.paidType === "Vendor"
      ? details.vendor
      : details.paidType === "Employee"
        ? details.employee
        : details.dealer;
  return (
    <GlobalViewPrint
      title="Payment Payable Details"
      documentTitle={`Payment Payable - ${details.voucherNo || details.id}`}
      printTarget={printTarget}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 dark:border-teal-800 dark:bg-teal-950/30">
        <div>
          <h3 className="text-lg font-semibold">{text(details.voucherNo)}</h3>
          <p className="mt-1 text-sm">{date(details.paidDate)}</p>
        </div>
        <div className="text-right">
          <p className="mb-2 text-lg font-semibold">{money(amount(details))}</p>
          <StatusBadge status={statusLabel(details)} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {payableColumns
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
      <section className="mt-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
        <h3 className="mb-3 text-sm font-semibold">Receiver Contact</h3>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Phone", party?.phone],
            ["Email", party?.email],
            ["Zone", party?.zoneName],
            ["Address", party?.address],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {label}
              </dt>
              <dd className="mt-1 text-sm">{text(value)}</dd>
            </div>
          ))}
        </dl>
      </section>
      {details.trImage?.imageUrl && (
        <div className="mt-4">
          <h3 className="mb-2 text-sm font-semibold">Payment Image</h3>
          <a href={details.trImage.imageUrl} target="_blank" rel="noreferrer">
            <img
              src={details.trImage.imageUrl}
              alt="Payment Payable"
              className="h-24 w-24 rounded border border-slate-300 object-contain"
            />
          </a>
        </div>
      )}
    </GlobalViewPrint>
  );
}
