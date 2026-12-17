import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { StatusBadge } from "@/components/table";
import { priceColumns } from "@/pages/daily-price/priceColumns";
export default function DailyPriceDetails({ details, printTarget }) {
  if (!details) return <p role="status">Loading daily price details…</p>;
  return (
    <GlobalViewPrint
      title="Daily Price Details"
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(
        permissions.dailyPrice.print,
      )}
    >
      <div className="mb-5 flex items-center justify-between rounded-xl border border-teal-700/40 bg-teal-50 p-4 dark:bg-teal-950/30">
        <h3 className="text-lg font-semibold">
          {details.product?.productName}
        </h3>
        <StatusBadge status={details.status} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {priceColumns
          .filter((column) => column.key !== "status")
          .map((column) => (
            <section
              key={column.key}
              className="break-inside-avoid rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            >
              <h4 className="mb-3 text-base font-semibold">{column.label}</h4>
              <dl className="grid gap-3 sm:grid-cols-2">
                {(
                  column.fields || [
                    { label: column.label, value: column.value },
                  ]
                ).map((field) => (
                  <div key={field.label}>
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
