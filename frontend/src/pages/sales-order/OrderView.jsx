import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { orderColumns, text, money } from "./orderColumns";
export default function OrderView({ details, printTarget }) {
  return (
    <GlobalViewPrint
      title="Sales Order Details"
      documentTitle={`Sales Order - ${details.saleId || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(
        permissions.salesOrder.print,
      )}
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <h3 className="!text-sm font-semibold">{text(details.saleId)}</h3>
        <span className="text-sm font-semibold">
          {money(details.totalAmount)}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
        {orderColumns
          .filter((column) => column.fields && column.key !== "items")
          .map((column) => (
            <section
              key={column.key}
              className="min-w-0 break-inside-avoid rounded-xl border border-slate-200 p-3 dark:border-slate-700"
            >
              <h4 className="mb-2 !text-sm font-semibold">{column.label}</h4>
              <dl className="space-y-2">
                {column.fields.map((item) => (
                  <div key={item.key}>
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.label}
                    </dt>
                    <dd className="mt-0.5 break-words text-xs leading-5">
                      {item.value(details)}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
      </div>
      <p className="my-3 text-sm">Status: {text(details.status)}</p>
      <section className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
        <h4 className="!text-sm font-semibold">Sales / Returns</h4>
        {orderColumns
          .find((column) => column.key === "items")
          .fields.map((item) => (
            <p key={item.key} className="mt-2 text-xs leading-5">
              {item.label}: {item.value(details)}
            </p>
          ))}
      </section>
    </GlobalViewPrint>
  );
}
