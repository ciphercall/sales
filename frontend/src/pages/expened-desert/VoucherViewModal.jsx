import "./ExpenditureAppearance.css";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import Modal from "@/components/ui/Modal";
import { StatusBadge } from "@/components/table";
import GlobalViewPrint from "@/components/printing/GlobalViewPrint";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import ExpenditureVoucherService from "@/services/ExpenditureVoucherService";
import { voucherColumns, text, money, date, status } from "./voucherColumns";
export default function VoucherViewModal({ row, onClose }) {
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [printTarget, setPrintTarget] = useState(null);
  useEffect(() => {
    let active = true;
    new ExpenditureVoucherService()
      .getOne(row.id)
      .then((value) => {
        if (active) setDetails(value);
      })
      .catch((err) => {
        if (active) {
          setError("Could not load voucher details.");
          toast.error(
            err?.response?.data?.message || "Could not load voucher details.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [row.id]);
  return (
    <Modal
      activeModal
      centered
      title="Expenditure Voucher Details"
      onClose={onClose}
      headerActions={<div ref={setPrintTarget} />}
      labelClass="hidden"
      className="expenditure-glow-modal max-w-6xl !rounded-2xl border border-slate-200 !bg-slate-50 dark:border-slate-700 dark:!bg-slate-900 [&>div:last-child]:max-h-[calc(100dvh-160px)] [&>div:last-child]:overflow-y-auto [&>div:last-child]:!px-3 [&>div:last-child]:!py-3"
      themeClass="bg-teal-800 dark:bg-teal-950 border-b border-teal-700/40"
    >
      {error ? (
        <p role="alert">{error}</p>
      ) : !details ? (
        <p role="status">Loading voucher details…</p>
      ) : (
        <GlobalViewPrint
          title="Expenditure Voucher Details"
          documentTitle={`Expenditure - ${details.voucherNo || details.id}`}
          printStyles={`
            .global-view-print { padding: 9mm !important; min-height: 296mm; display: flex; flex-direction: column; font-size: 12px !important; }
            .global-view-print > * { flex-shrink: 0; }
            .global-view-print header { min-height: 72px !important; padding-top: 0 !important; padding-bottom: 6px !important; margin-bottom: 6px !important; }
            .global-view-print header img { width: 55px !important; height: 60px !important; }
            .global-view-print header h1 { font-size: 21px !important; line-height: 27px !important; }
            .global-view-print header p { font-size: 10px !important; line-height: 14px !important; }
            .global-view-print > div:first-child h2 { font-size: 15px !important; margin-bottom: 12px !important; }
            .global-view-print h3, .global-view-print h4 { font-size: 12px !important; line-height: 18px !important; margin-top: 0 !important; margin-bottom: 5px !important; }
            .global-view-print p, .global-view-print dd { font-size: 12px !important; line-height: 18px !important; }
            .global-view-print dt { font-size: 11px !important; line-height: 16px !important; }
            .global-view-print section { padding: 11px !important; }
            .global-view-print .space-y-1\\.5 > :not([hidden]) ~ :not([hidden]) { margin-top: 6px !important; }
            .global-view-print > .rounded-xl { padding: 12px !important; margin-bottom: 10px !important; }
            .voucher-details-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; grid-auto-rows: minmax(52mm, auto); gap: 10px !important; margin-bottom: 12px !important; }
            .voucher-expense-fields { grid-template-columns: repeat(5, minmax(0, 1fr)) !important; gap: 12px 10px !important; }
            .global-view-print-signatures { margin-top: auto !important; padding-top: 12mm; }
            .global-view-print > img { max-height: 24mm !important; width: auto !important; margin-top: 6px !important; }
          `}
          printTarget={printTarget}
          canPrint={new AuthorizationService().canShow(
            permissions.expenedDesert.print,
          )}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 dark:border-teal-800 dark:bg-teal-950/30">
            <div>
              <h3 className="text-lg font-semibold">
                {text(details.voucherNo)}
              </h3>
              <p className="mt-1 text-sm">{date(details.voucherDate)}</p>
            </div>
            <div className="text-right">
              <p className="mb-2 text-lg font-semibold">
                {money(details.netAmount)}
              </p>
              <StatusBadge status={status(details)} />
            </div>
          </div>
          <div className="voucher-details-grid grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {voucherColumns
              .filter((column) => column.fields)
              .map((column) => (
                <section
                  key={column.key}
                  className="rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <h3 className="mb-2 text-sm font-semibold">{column.label}</h3>
                  <dl className="space-y-1.5">
                    {column.fields.map((field) => (
                      <div
                        key={field.key}
                        className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-start gap-2"
                      >
                        <dt className="text-xs text-slate-500 dark:text-slate-400">
                          {field.label}
                        </dt>
                        <dd className="break-words text-[13px] leading-5">
                          {field.value(details)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
          </div>
          <h3 className="mb-2 mt-3 text-base font-semibold">
            Expense Items ({details.items?.length || 0})
          </h3>
          <div className="space-y-3">
            {(details.items || []).map((item, index) => (
              <section
                key={item.id || index}
                className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
              >
                <h4 className="mb-2 text-sm font-semibold">
                  {index + 1}. {text(item.ledgerName || item.ledgerId)}
                </h4>
                <dl className="voucher-expense-fields grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    ["Description", item.description],
                    ["Quantity", item.qty],
                    ["Rate", money(item.rate)],
                    ["Gross Amount", money(item.amount)],
                    ["VAT (+)", money(item.vatAmount)],
                    ["Tax (−)", money(item.taxAmount)],
                    ["Item Net", money(item.netAmount)],
                    ...[
                      ["Department", "department"],
                      ["Cost Center", "costCenter"],
                      ["Vehicle", "vehicle"],
                      ["Farm", "farm"],
                      ["Flock", "flock"],
                      ["Employee", "employee"],
                      ["Project", "project"],
                    ].map(([label, key]) => [
                      label,
                      item[`${key}Name`] || item[`${key}Id`],
                    ]),
                    [
                      "Payment Method",
                      item.paymentMethod || item.payment_method,
                    ],
                    [
                      "Payment Head",
                      item.payableAccountLedgerName?.name ||
                        item.paymentHeadId ||
                        item.payment_head_id,
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-slate-500 dark:text-slate-400">
                        {label}
                      </dt>
                      <dd className="break-words text-[13px] leading-5">
                        {text(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
          {row.trImage?.imageUrl && (
            <a href={row.trImage.imageUrl} target="_blank" rel="noreferrer">
              <img
                src={row.trImage.imageUrl}
                alt="Expenditure attachment"
                className="mt-4 h-40 w-40 rounded border border-slate-300 object-contain"
              />
            </a>
          )}
        </GlobalViewPrint>
      )}
    </Modal>
  );
}
