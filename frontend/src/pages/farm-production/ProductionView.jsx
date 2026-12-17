import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { productionColumns, text, money } from "./productionColumns";
export default function ProductionView({ details, printTarget }) {
  return (
    <GlobalViewPrint
      title="Farm Egg Production Details"
      documentTitle={`Farm Egg Production - ${details.productionId || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(
        permissions.farmEggProduction.print,
      )}
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <h3 className="!text-sm font-semibold">{text(details.productionId)}</h3>
        <span className="text-sm font-semibold">{money(details.qty)}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
        {productionColumns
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
    </GlobalViewPrint>
  );
}
