import { useEffect, useRef, useState } from "react";
import { formatCurrency } from "./dealerHelpers.js";

// Detects when an element has actually scrolled to the top of its
// scroll container (as opposed to just sitting there in normal flow).
// CSS `position: sticky` alone can't tell you this reliably across
// browsers, so we watch a 1px sentinel placed immediately above the
// header: once the sentinel scrolls out of view, the header must be stuck.
function useStuck(scrollContainerRef) {
  const sentinelRef = useRef(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const root = scrollContainerRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting),
      {
        root,
        threshold: 1,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [scrollContainerRef]);

  return { sentinelRef, stuck };
}

// Plain day-group heading — just the date. Used by the Overview tab.
export const StickyDayHeader = ({ formattedDate, scrollContainerRef }) => {
  const { sentinelRef, stuck } = useStuck(scrollContainerRef);

  return (
    <>
      <div ref={sentinelRef} className="h-px" aria-hidden="true" />
      <h4
        className={`sticky top-0 mb-2 py-1 text-xs uppercase tracking-wide transition-colors ${
          stuck
            ? "bg-white font-bold text-green-500 dark:bg-slate-800 dark:text-amber-500"
            : "bg-white font-semibold text-gray-400 dark:bg-slate-800 dark:text-gray-500"
        }`}
      >
        {formattedDate}
      </h4>
    </>
  );
};

// Day-group heading with an opening -> debit/credit -> closing roll-up.
// Used by the Statement and Detail Transactions tabs, whose day-groups
// carry the extra balance fields (see useMergedDayGroups({ detailed: true })).
export const StickyDayHeaderDetailed = ({ day, scrollContainerRef }) => {
  const { sentinelRef, stuck } = useStuck(scrollContainerRef);
  const netChange = (day.totalCredit || 0) - (day.totalDebit || 0);

  return (
    <>
      <div ref={sentinelRef} className="h-px" aria-hidden="true" />
      <div className="sticky top-0 z-[1] flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 bg-white py-1 dark:bg-slate-800">
        <h4
          className={`text-xs uppercase tracking-wide ${
            stuck
              ? "font-bold text-green-500 dark:text-amber-500"
              : "font-semibold text-gray-400 dark:text-gray-500"
          }`}
        >
          {day.formattedDate}
        </h4>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
          <span>
            Open{" "}
            <span className="font-medium text-gray-700 dark:text-gray-200">
              ৳ {formatCurrency(day.openingBalance)}
            </span>
          </span>
          <span className="text-red-500">
            Dr ৳ {formatCurrency(day.totalDebit)}
          </span>
          <span className="text-green-600">
            Cr ৳ {formatCurrency(day.totalCredit)}
          </span>
          <span>
            Close{" "}
            <span className="font-medium text-gray-700 dark:text-gray-200">
              ৳ {formatCurrency(day.closingBalance)}
            </span>
          </span>
          <span
            className={`font-medium ${netChange >= 0 ? "text-green-600" : "text-red-500"}`}
          >
            Net {netChange >= 0 ? "+" : "-"}৳{" "}
            {formatCurrency(Math.abs(netChange))}
          </span>
        </div>
      </div>
    </>
  );
};
