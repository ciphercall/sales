import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { ledgerColumns, money, date, text } from "./ledgerHelpers";
export default function CompanyLedgerView({
  row,
  schema = ledgerColumns,
  title = "Company Ledger Transaction",
  readPermission = permissions.comLedger.read,
  printPermission = permissions.comLedger.print,
}) {
  const [open, setOpen] = useState(false),
    [printTarget, setPrintTarget] = useState(null);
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
          title={title}
          onClose={() => setOpen(false)}
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title={title}
            documentTitle={`${title} - ${row.voucherNo || row.serial}`}
            printTarget={printTarget}
            canPrint={new AuthorizationService().canShow(printPermission)}
          >
            <div className="mb-5 rounded-xl border border-teal-200 bg-teal-50 p-3 dark:border-teal-800 dark:bg-teal-950/30">
              <h3 className="!text-sm font-semibold">{text(row.voucherNo)}</h3>
              <p className="mt-1 text-xs">{date(row.voucherDate)}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
              {schema
                .filter((column) => column.fields)
                .map((column) => (
                  <section
                    key={column.key}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800/50"
                  >
                    <h3 className="mb-2 !text-sm font-semibold">
                      {column.label}
                    </h3>
                    <dl className="space-y-2">
                      {column.fields.map((field) => (
                        <div key={field.key}>
                          <dt className="text-xs text-slate-500 dark:text-slate-400">
                            {field.label}
                          </dt>
                          <dd className="mt-1 break-words text-xs">
                            {field.value(row)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ))}
            </div>
            {schema.some(
              (column) =>
                !column.fields &&
                !["debit", "credit", "balance"].includes(column.key),
            ) && (
              <section className="mt-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <dl className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
                  {schema
                    .filter(
                      (column) =>
                        !column.fields &&
                        !["debit", "credit", "balance"].includes(column.key),
                    )
                    .map((column) => (
                      <div key={column.key}>
                        <dt className="text-xs text-slate-500 dark:text-slate-400">
                          {column.label}
                        </dt>
                        <dd className="mt-1 break-words text-xs">
                          {column.render
                            ? column.render(row)
                            : column.value
                              ? column.value(row)
                              : column.lines(row).join("; ")}
                        </dd>
                      </div>
                    ))}
                </dl>
              </section>
            )}
            <section className="mt-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Opening Balance", row.openingBalance],
                  ["Debit", row.debit],
                  ["Credit", row.credit],
                  ["Balance", row.balance],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-slate-500 dark:text-slate-400">
                      {label}
                    </dt>
                    <dd className="mt-1 font-semibold">{money(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </GlobalViewPrint>
        </Modal>
      )}
    </>
  );
}
