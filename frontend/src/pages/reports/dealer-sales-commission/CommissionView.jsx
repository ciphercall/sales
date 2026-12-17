import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { commissionColumns } from "./commissionColumns";

export default function CommissionView({ row }) {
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
            permission: permissions.allDelSalesReport.read,
          },
        ]}
        onAction={() => setOpen(true)}
      />
      {open && (
        <Modal
          activeModal
          centered
          onClose={() => setOpen(false)}
          title="Dealer Sale Commission Details"
          headerActions={<div ref={setPrintTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title="Dealer Sale Commission Details"
            documentTitle={`Dealer Sale Commission - ${row.tradeName || "—"}`}
            printTarget={printTarget}
            canPrint={new AuthorizationService().canShow(
              permissions.allDelSalesReport.print,
            )}
          >
            <h3 className="mb-3 rounded-xl bg-teal-50 p-3 !text-sm font-semibold dark:bg-teal-950/30">
              {row.tradeName || "—"}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
              {commissionColumns.map((column) => (
                <section
                  key={column.key}
                  className="min-w-0 break-inside-avoid rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                >
                  <h4 className="mb-2 !text-sm font-semibold">
                    {column.label}
                  </h4>
                  <dl className="space-y-2">
                    {column.fields.map((item) => (
                      <div key={item.key}>
                        <dt className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.label}
                        </dt>
                        <dd className="mt-0.5 break-words text-xs leading-5">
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
