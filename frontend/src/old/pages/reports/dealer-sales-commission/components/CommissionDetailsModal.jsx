import React, { useLayoutEffect, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

export default function CommissionDetailsModal({
  open,
  onClose,
  dealer,
  loading,
  error,
  rows = [],
  totals = {},
  anchorEl, // clicked button element
}) {
  const dialogRef = useRef(null);
  const [pos, setPos] = useState({ top: 80, left: 80 });

  const computePosition = () => {
    if (!open || !anchorEl || !dialogRef.current) return;

    const rect = anchorEl.getBoundingClientRect();
    const el = dialogRef.current;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const gap = 10;
    const pad = 12;

    const w = el.offsetWidth || 720;
    const h = el.offsetHeight || 380;

    // default: right side of clicked cell
    let left = rect.right + gap;
    // align top with the clicked row (a bit up feels better)
    let top = rect.top - 6;

    // overflow right -> show on left side
    if (left + w > vw - pad) {
      left = rect.left - gap - w;
    }
    // overflow left -> clamp
    if (left < pad) left = pad;

    // overflow bottom -> clamp
    if (top + h > vh - pad) {
      top = vh - pad - h;
    }
    if (top < pad) top = pad;

    setPos({ top, left });
  };

  useLayoutEffect(() => {
    if (!open) return;
    // wait for modal paint, then measure
    const id = requestAnimationFrame(() => computePosition());
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, loading, error, rows.length, anchorEl]);

  useEffect(() => {
    if (!open) return;

    const onMove = () => computePosition();

    window.addEventListener("resize", onMove);
    // capture scroll from any scroll container too
    window.addEventListener("scroll", onMove, true);

    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, anchorEl]);

  // ESC close
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[999999]">
      {/* overlay */}
      <div
        className="bg-black/30 dark:bg-black/50 absolute inset-0"
        onClick={onClose}
      />

      {/* dialog */}
      <div
        ref={dialogRef}
        className={[
          "fixed w-[92vw] max-w-3xl rounded-xl shadow-2xl",
          "border border-slate-200 bg-white/95 text-slate-900",
          "dark:border-slate-700/60 dark:bg-slate-950/95 dark:text-slate-100",
        ].join(" ")}
        style={{ top: `${pos.top}px`, left: `${pos.left}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700/60">
          <div>
            <div className="text-sm font-semibold">Commission Details</div>
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {dealer?.tradeName || "-"} (ID: {dealer?.dealerId || "-"})
            </div>
          </div>

          <button
            onClick={onClose}
            className={[
              "rounded-lg px-3 py-1.5 text-xs",
              "border border-slate-200 hover:bg-slate-100",
              "dark:border-slate-700/60 dark:hover:bg-slate-800/50",
            ].join(" ")}
          >
            Close
          </button>
        </div>

        {/* body */}
        <div className="p-4">
          {loading ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700/60 dark:bg-slate-900/30">
              Loading commission details...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-700/50 dark:bg-rose-900/20 dark:text-rose-200">
              {error}
            </div>
          ) : (
            <div className="max-h-[65vh] overflow-auto rounded-lg border border-slate-200 dark:border-slate-700/60">
              <table className="min-w-full border-collapse text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/40">
                  <tr>
                    <th className="border border-slate-200 px-2 py-2 text-left dark:border-slate-700/60">
                      Product
                    </th>
                    <th className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                      MT
                    </th>
                    <th className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                      YT
                    </th>
                    <th className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                      CashBack
                    </th>
                    <th className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                      Total Price
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="border border-slate-200 px-2 py-6 text-center text-slate-500 dark:border-slate-700/60 dark:text-slate-400"
                      >
                        No commission product found
                      </td>
                    </tr>
                  ) : (
                    rows.map((r, i) => (
                      <tr key={`${r.productId}-${i}`}>
                        <td className="border border-slate-200 px-2 py-2 dark:border-slate-700/60">
                          {r.productName}
                        </td>
                        <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                          {nf(r.monthlyTarget)}
                        </td>
                        <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                          {nf(r.yearlyTarget)}
                        </td>
                        <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                          {nf(r.cashBack)}
                        </td>
                        <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                          {nf(r.totalPrice)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>

                {rows.length > 0 ? (
                  <tfoot className="bg-slate-50 font-semibold dark:bg-slate-900/40">
                    <tr>
                      <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                        TOTAL
                      </td>
                      <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                        {nf(totals.monthlyTarget)}
                      </td>
                      <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                        {nf(totals.yearlyTarget)}
                      </td>
                      <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                        {nf(totals.cashBack)}
                      </td>
                      <td className="border border-slate-200 px-2 py-2 text-right dark:border-slate-700/60">
                        {nf(totals.totalPrice)}
                      </td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
