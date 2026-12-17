import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { draftColumns, draftItems, text, money } from "./draftColumns";
export default function DraftView({ details, printTarget }) {
  return (
    <GlobalViewPrint
      title="Sales Draft Details"
      documentTitle={`Sales Draft - ${details.saleId || details.id}`}
      printTarget={printTarget}
      canPrint={new AuthorizationService().canShow(
        permissions.salesDraft.print,
      )}
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 rounded-xl bg-teal-50 p-3 dark:bg-teal-950/30">
        <h3 className="!text-sm font-semibold">{text(details.saleId)}</h3>
        <span className="text-sm font-semibold">
          {money(details.totalAmount)}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
        {draftColumns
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
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              {[
                "Product",
                "Unit",
                "Qty",
                "Trade Price",
                "Sale Price",
                "Total",
                "Batch No",
              ].map((title) => (
                <th
                  key={title}
                  className="border border-slate-300 p-2 text-left dark:border-slate-600"
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {draftItems(details).map((item, index) => (
              <tr key={item.id || index}>
                {[
                  text(item.product?.productName),
                  text(item.unit?.name),
                  item.qty ?? 0,
                  money(item.tradePrice),
                  money(item.salePrice),
                  money(Number(item.qty || 0) * Number(item.salePrice || 0)),
                  text(item.unitBatchNo),
                ].map((value, column) => (
                  <td
                    key={column}
                    className="border border-slate-300 p-2 dark:border-slate-600"
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlobalViewPrint>
  );
}
