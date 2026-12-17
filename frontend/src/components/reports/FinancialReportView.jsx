import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import { reportColumns, money, text, date } from "./financialReportColumns";
import "@/pages/bank-ledger/BankLedgerAppearance.css";
export default function FinancialReportView({
  row,
  title,
  readPermission,
  printPermission,
  compactAppearance = false,
}) {
  const [open, setOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState(null);
  return (
    <>
      <RowActions
        row={row}
        actions={[
          {
            value: "view",
            label: "View",
            icon: "heroicons-outline:eye",
            permission: readPermission,
          },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          onClose={() => setOpen(false)}
          title={`${title} Details`}
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className={`${compactAppearance ? "bank-ledger-view payment-receive-glow-modal" : ""} max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900`}
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title={`${title} Details`}
            documentTitle={`${title} - ${row.voucherNo || row.id}`}
            printTarget={printTarget}
            canPrint={new AuthorizationService().canShow(printPermission)}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-800 dark:bg-teal-950/30">
              <div>
                <h3 className="text-lg font-semibold">{text(row.voucherNo)}</h3>
                <p className="mt-1 text-sm">{date(row.recDate)}</p>
              </div>
              <p className="text-lg font-semibold">{money(row.amount)}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {reportColumns
                .filter((column) => column.fields)
                .map((column) => (
                  <section
                    key={column.key}
                    className="rounded-xl border border-slate-200 p-5 dark:border-slate-700 dark:bg-slate-800/50"
                  >
                    <h3 className="mb-4 text-sm font-semibold">
                      {column.label}
                    </h3>
                    <dl className="space-y-3">
                      {column.fields.map((field) => (
                        <div key={field.key}>
                          <dt className="text-xs text-slate-500 dark:text-slate-400">
                            {field.label}
                          </dt>
                          <dd className="mt-1 break-words text-sm">
                            {field.value(row)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
            </div>
          </GlobalViewPrint>
        </Modal>
      )}
    </>
  );
}
