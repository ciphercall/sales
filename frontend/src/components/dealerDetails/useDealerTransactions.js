import { useEffect, useMemo, useState } from "react";
import { MODULES } from "./dealerHelpers.js";

// Which modules actually have day-groups in the current response. Drives
// which filter options are worth showing — no point offering "Egg" if
// the dealer has zero egg transactions in range.
export function useModuleAvailability(overview) {
  return useMemo(() => {
    const availability = {};
    MODULES.forEach(({ key }) => {
      availability[key] = (overview?.[key] || []).length > 0;
    });
    return availability;
  }, [overview]);
}

// If the selected filter no longer has data for this dealer/date-range
// (switched dealer, or a range with no entries for that module), fall
// back to "all" instead of showing an empty, orphaned filter button.
export function useFilterFallback(
  overview,
  filterType,
  setFilterType,
  moduleAvailability,
) {
  useEffect(() => {
    if (overview && filterType !== "all" && !moduleAvailability[filterType]) {
      setFilterType("all");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview]);
}

const moduleKeysForFilter = (filterType) =>
  filterType === "all" ? MODULES.map((m) => m.key) : [filterType];

// Merges the day-groups of one or more modules by date, sorts entries
// within a day by time, and sorts days newest-first. Pass `detailed:
// true` to also carry per-day opening/closing balance and debit/credit
// totals (used by the Statement and Detail Transactions tabs).
export function useMergedDayGroups(
  overview,
  filterType,
  { detailed = false } = {},
) {
  const moduleKeys = moduleKeysForFilter(filterType);

  return useMemo(() => {
    const rawGroups = moduleKeys.flatMap((key) => overview?.[key] || []);
    const byDate = new Map();

    rawGroups.forEach((day) => {
      if (!day?.date) return;
      if (!byDate.has(day.date)) {
        byDate.set(day.date, {
          date: day.date,
          formattedDate: day.formattedDate,
          entries: [],
          ...(detailed && {
            openingBalance: day.summary?.openingBalance ?? 0,
            closingBalance: day.summary?.closingBalance ?? 0,
            totalDebit: 0,
            totalCredit: 0,
          }),
        });
      }
      const bucket = byDate.get(day.date);
      bucket.entries.push(...(day.entries || []));
      if (detailed) {
        bucket.totalDebit += Number(day.summary?.totalDebit) || 0;
        bucket.totalCredit += Number(day.summary?.totalCredit) || 0;
        // When multiple modules land on the same day, keep the widest
        // opening/closing span rather than whichever module happened last.
        bucket.openingBalance = Math.min(
          bucket.openingBalance,
          day.summary?.openingBalance ?? bucket.openingBalance,
        );
        bucket.closingBalance =
          day.summary?.closingBalance ?? bucket.closingBalance;
      }
    });

    return Array.from(byDate.values())
      .map((day) => ({
        ...day,
        entries: [...day.entries].sort((a, b) =>
          (a.time || "").localeCompare(b.time || ""),
        ),
      }))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview, filterType, detailed]);
}

// Flat, paginated-ready list of entries of a single `type` ("order" or
// "payment") across every module, newest first. Used by the Sales and
// Payment/Receipt tabs, which each only care about one entry type.
export function useEntriesByType(overview, entryType) {
  return useMemo(() => {
    const groups = MODULES.flatMap((m) => overview?.[m.key] || []);
    return groups
      .flatMap((day) =>
        (day.entries || [])
          .filter((entry) => entry.type === entryType)
          .map((entry) => ({ ...entry, date: day.formattedDate })),
      )
      .sort(
        (a, b) =>
          new Date(`${b.date} ${b.time}`) - new Date(`${a.date} ${a.time}`),
      );
  }, [overview, entryType]);
}

// Per-module order vs. payment breakdown (total amount + count), used by
// the Statement and Detail Transactions tabs. Only modules that actually
// have data are included.
export function useModuleStats(overview) {
  return useMemo(() => {
    return MODULES.filter((mod) => (overview?.[mod.key] || []).length > 0).map(
      (mod) => {
        const entries = (overview?.[mod.key] || []).flatMap(
          (day) => day.entries || [],
        );
        const orderEntries = entries.filter((e) => e.type === "order");
        const paymentEntries = entries.filter((e) => e.type === "payment");
        return {
          ...mod,
          orderTotal: orderEntries.reduce(
            (sum, e) => sum + (Number(e.amount) || 0),
            0,
          ),
          orderCount: orderEntries.length,
          paymentTotal: paymentEntries.reduce(
            (sum, e) => sum + (Number(e.amount) || 0),
            0,
          ),
          paymentCount: paymentEntries.length,
        };
      },
    );
  }, [overview]);
}

export function useModuleGrandTotals(moduleStats) {
  return useMemo(
    () =>
      moduleStats.reduce(
        (acc, m) => ({
          orderTotal: acc.orderTotal + m.orderTotal,
          orderCount: acc.orderCount + m.orderCount,
          paymentTotal: acc.paymentTotal + m.paymentTotal,
          paymentCount: acc.paymentCount + m.paymentCount,
        }),
        { orderTotal: 0, orderCount: 0, paymentTotal: 0, paymentCount: 0 },
      ),
    [moduleStats],
  );
}

// Simple client-side pagination over an array; resets to page 1 whenever
// the underlying array reference changes.
export function usePagination(items, perPage = 10) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [items]);

  const totalPages = Math.ceil(items.length / perPage);
  const pageItems = items.slice((page - 1) * perPage, page * perPage);

  return { page, setPage, totalPages, pageItems };
}
