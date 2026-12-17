import { useState } from "react";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import { performanceColumns } from "../performanceColumns";
export default function PerformanceView({ row }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(null);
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
          title="Sales Performance Details"
          onClose={() => setOpen(false)}
          headerActions={<div ref={setTarget} />}
          labelClass="hidden"
          className="max-w-4xl !rounded-2xl"
          themeClass="bg-teal-800 dark:bg-teal-950"
        >
          <GlobalViewPrint
            title="Sales Performance Details"
            printTarget={target}
          >
            <dl className="grid gap-3 sm:grid-cols-2">
              {performanceColumns
                .filter((column) => column.key !== "serial")
                .map((column) => (
                  <div
                    key={column.key}
                    className="rounded-lg border border-slate-300 p-3 dark:border-slate-600"
                  >
                    <dt className="text-xs text-slate-500 dark:text-slate-400">
                      {column.label}
                    </dt>
                    <dd className="mt-1 text-sm">{column.value(row)}</dd>
                  </div>
                ))}
            </dl>
          </GlobalViewPrint>
        </Modal>
      )}
    </>
  );
}
