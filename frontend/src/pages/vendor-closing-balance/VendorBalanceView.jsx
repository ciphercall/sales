import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import { vendorColumns as closingColumns, money } from "./vendorColumns";
export default function VendorBalanceView({ row }) {
  const [open, setOpen] = useState(false),
    [target, setTarget] = useState(null);
  return (
    <>
      <RowActions
        row={row}
        actions={[
          { value: "view", label: "View", icon: "heroicons-outline:eye" },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          title="Vendor Closing Balance Details"
          onClose={() => setOpen(false)}
          headerActions={<div ref={setTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title="Vendor Closing Balance Details"
            documentTitle={`Vendor Balance - ${row.vendorName || row.ledgerId}`}
            printTarget={target}
          >
            <div className="mb-5 rounded-xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-800 dark:bg-teal-950/30">
              <h3 className="text-lg font-semibold">
                {row.vendorName || row.displayName || row.ledgerName}
              </h3>
              <p className="mt-2 text-xl font-semibold">
                {money(row.closingBalance)}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {closingColumns
                .filter((column) => column.fields)
                .map((column) => (
                  <section
                    key={column.key}
                    className="rounded-xl border border-slate-200 p-5 dark:border-slate-700"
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
            <section className="mt-4 rounded-xl border border-slate-200 p-5 dark:border-slate-700">
              <dl className="grid grid-cols-2 gap-4">
                {closingColumns
                  .filter((column) => !column.fields)
                  .map((column) => (
                    <div key={column.key}>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">
                        {column.label}
                      </dt>
                      <dd className="mt-1 font-semibold">
                        {column.value(row)}
                      </dd>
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
