import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { reportColumns, text } from "./reportColumns";

export default function DealerReportView({ row }) {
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
            permission: permissions.allEggDelSalesReport.read,
          },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          onClose={() => setOpen(false)}
          title="Egg Dealer Sale Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title="Egg Dealer Sale Details"
            documentTitle={`Egg Dealer Sale - ${text(row.tradeName)}`}
            printTarget={printTarget}
            canPrint={new AuthorizationService().canShow(
              permissions.allEggDelSalesReport.print,
            )}
          >
            <h3 className="mb-4 rounded-xl bg-teal-50 p-4 text-lg font-semibold dark:bg-teal-950/30">
              {text(row.tradeName)}
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {reportColumns.map((column) => (
                <section
                  key={column.key}
                  className="break-inside-avoid rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <h4 className="mb-3 font-semibold">{column.label}</h4>
                  <dl className="space-y-3">
                    {column.fields.map((item) => (
                      <div key={item.key}>
                        <dt className="text-xs text-slate-500 dark:text-slate-400">
                          {item.label}
                        </dt>
                        <dd className="mt-1 break-words text-sm">
                          {item.value(row)}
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
