import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { historyColumns } from "./historyColumns";
export default function HistoryView({ row }) {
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
            permission: permissions.dailyPriceHistory.read,
          },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          title="Daily Price History Details"
          onClose={() => setOpen(false)}
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title="Daily Price History Details"
            printTarget={printTarget}
            canPrint={new AuthorizationService().canShow(
              permissions.dailyPriceHistory.print,
            )}
          >
            <div className="mb-4 rounded-xl border border-teal-600/30 bg-teal-50 p-4 dark:bg-teal-950/30">
              <h3 className="text-lg font-semibold">
                {row.product?.productName || "Price History"}
              </h3>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {historyColumns.map((column) => (
                <section
                  key={column.key}
                  className="break-inside-avoid rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <h4 className="mb-3 text-base font-semibold">
                    {column.label}
                  </h4>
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
