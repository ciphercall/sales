import { useState } from "react";
import dayjs from "dayjs";
import { RowActions } from "@/components/table";
import Modal from "@/components/ui/Modal";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import { periodColumns } from "./periodColumns";
const f2 = (value) => Number(value || 0).toFixed(2);
export default function PeriodView({
  row,
  readPermission = permissions.eggSalePeriodReport.read,
  printPermission = permissions.eggSalePeriodReport.print,
}) {
  const [open, setOpen] = useState(false),
    [target, setTarget] = useState(null);
  const rowKey = row.id;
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
          title="Egg Period Sales Details"
          labelClass="hidden"
          headerActions={<div ref={setTarget} />}
          className="max-w-6xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900"
          themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
        >
          <GlobalViewPrint
            title="Egg Period Sales Details"
            documentTitle={`${row.periodLabel} - ${row.productname}`}
            printTarget={target}
            canPrint={new AuthorizationService().canShow(printPermission)}
          >
            <div className="mb-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3 print:!grid-cols-3">
              {periodColumns
                .filter((column) => column.fields)
                .map((column) => (
                  <section
                    key={column.key}
                    className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                  >
                    <h4 className="mb-2 !text-sm font-semibold">
                      {column.label}
                    </h4>
                    {column.fields.map((field) => (
                      <p key={field.key} className="mt-2 text-xs">
                        {field.label}: {field.value(row)}
                      </p>
                    ))}
                  </section>
                ))}
            </div>
            <p className="mb-3 text-sm font-semibold">
              Net Amount: {f2(row.netAmount)}
            </p>
            <div className="overflow-x-auto">
              {" "}
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="border p-2">Sales Point</th>

                    <th className="border p-2">Dealer</th>

                    <th className="border p-2">Product</th>

                    <th className="border p-2">Unit Batch No</th>

                    <th className="border p-2">Invoice Date</th>

                    <th className="border p-2">Sales Person</th>

                    <th className="border p-2">Unit</th>

                    <th className="border p-2">Qty</th>

                    <th className="border p-2">Sale P</th>

                    <th className="border p-2">Amt</th>

                    <th className="border p-2">Return Qty</th>

                    <th className="border p-2">Return Amt</th>
                  </tr>
                </thead>

                <tbody>
                  {(row.details || []).map((detail, detailIndex) => (
                    <tr
                      key={`${rowKey}-${detailIndex}`}
                      className="text-center"
                    >
                      <td className="border p-2">
                        {detail.salespointname || "N/A"}
                      </td>

                      <td className="border p-2">
                        {detail.dealername || "N/A"}
                      </td>

                      <td className="border p-2">
                        {detail.productname || "N/A"}
                      </td>

                      <td className="border p-2">{detail.batchNo || "—"}</td>

                      <td className="border p-2">
                        {detail.invoice_date
                          ? dayjs(detail.invoice_date).format("DD/MM/YYYY")
                          : "—"}
                      </td>

                      <td className="border p-2">
                        {detail.spname || detail.employeeName || "N/A"}
                      </td>

                      <td className="border p-2">{detail.unitName || "N/A"}</td>

                      <td className="border p-2">{f2(detail.total_qty)}</td>

                      <td className="border p-2">{f2(detail.salePrice)}</td>

                      <td className="border p-2">{f2(detail.total_amount)}</td>

                      <td className="border p-2">{f2(detail.return_qty)}</td>

                      <td className="border p-2">{f2(detail.return_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlobalViewPrint>
        </Modal>
      )}
    </>
  );
}
