import WaveLoader from "@/components/ui/WaveLoader";
import React, { useEffect } from "react";
import { createPortal } from "react-dom";

const nf = (n, digits = 2) =>
  Number(n || 0).toLocaleString("en-BD", {
    maximumFractionDigits: digits,
  });

export default function DealerSaleProductDetailsModal({
  open,
  onClose,
  dealer,
  loading,
  error,
  rows = [],
  totals = {},
}) {
  useEffect(() => {
    if (!open) return;

    const handleEscape = (e) => {
      if (e.key === "Escape") onClose?.();
    };

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  if (!open) return null;

  const difference = Number(totals.difference || 0);
  const isMatched = Math.abs(difference) < 0.01;

  return createPortal(
    <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
      <div className="bg-black/50 absolute inset-0" onClick={onClose} />

      <div className="relative z-10 flex w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
        <div className="flex items-start justify-between border-b border-slate-200 p-4 dark:border-slate-700">
          <div>
            <h3 className="text-base font-semibold">
              Product-wise Sale Details
            </h3>
            <p className="mt-1 text-sm">{dealer?.tradeName || "-"}</p>
            <p className="text-xs text-slate-500">
              Dealer ID: {dealer?.dealerId || "-"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded border border-slate-300 px-3 py-1.5 text-sm dark:border-slate-700"
          >
            Close
          </button>
        </div>

        <div className="max-h-[75vh] overflow-auto p-4">
          {loading ? (
            <div className="flex justify-center p-4">
              <WaveLoader label="Loading sale details" />
            </div>
          ) : error ? (
            <div className="rounded border border-red-300 bg-red-50 p-4 text-red-700">
              {error}
            </div>
          ) : rows.length === 0 ? (
            <div className="p-6 text-center">No sale details found.</div>
          ) : (
            <>
              <div className="overflow-x-auto rounded border border-slate-200 dark:border-slate-700">
                <table className="w-full min-w-[850px] border-collapse text-sm">
                  <thead className="bg-slate-100 dark:bg-slate-900">
                    <tr>
                      {[
                        "SN",
                        "Product",
                        "Orders",
                        "Qty (Kg)",
                        "Qty (Ton)",
                        "Qty (Bag)",
                        "Avg Price/Bag",
                        "Sale Amount",
                      ].map((title) => (
                        <th
                          key={title}
                          className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700"
                        >
                          {title}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={`${r.productId}-${i}`}>
                        <td className="border border-slate-200 px-3 py-2 text-center dark:border-slate-700">
                          {i + 1}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 dark:border-slate-700">
                          <div className="font-semibold">{r.productName}</div>
                          <div className="text-xs text-slate-500">
                            {r.shortName || ""}
                          </div>
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                          {nf(r.orderCount, 0)}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                          {nf(r.qtyKg)}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                          {nf(r.qtyTon, 3)}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                          {nf(r.qtyBag)}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                          {nf(r.avgSalePrice, 4)}
                        </td>
                        <td className="border border-slate-200 px-3 py-2 text-right font-semibold dark:border-slate-700">
                          {nf(r.saleAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                  <tfoot className="bg-slate-100 font-bold dark:bg-slate-900">
                    <tr>
                      <td
                        colSpan={3}
                        className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700"
                      >
                        TOTAL
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                        {nf(totals.qtyKg)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                        {nf(totals.qtyTon, 3)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                        {nf(totals.qtyBag)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 dark:border-slate-700">
                        -
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right dark:border-slate-700">
                        {nf(totals.productSaleAmount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* <div className="mt-4 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700">
                <div className="flex justify-between gap-3">
                  <span>Product-wise Sale Total</span>
                  <strong>{nf(totals.productSaleAmount)}</strong>
                </div>

                <div className="mt-2 flex justify-between gap-3">
                  <span>Main Report Sale Total</span>
                  <strong>{nf(totals.reportSaleAmount)}</strong>
                </div>

                <div className="mt-2 flex justify-between gap-3 border-t border-slate-200 pt-2 dark:border-slate-700">
                  <span>Difference</span>
                  <strong
                    className={isMatched ? "text-emerald-600" : "text-red-600"}
                  >
                    {nf(difference)}
                  </strong>
                </div>

                <p className="mt-2 text-xs">
                  {isMatched
                    ? "Matched with the sale report."
                    : "Difference found. Check order discount, VAT and other adjustments."}
                </p>
              </div> */}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
