import { TailwindDatePicker, LabelField } from "@/old/components/ui/FromField.jsx";
import { IoCallOutline, IoPersonOutline } from "react-icons/io5";
import { useEffect, useRef, useState } from "react";
import { getDefaultDateRange, formatCurrency } from "./dealerHelpers.js";
import { useDealerOverview } from "./useDealerOverview.js";
import {
  useMergedDayGroups,
  useModuleStats,
  useModuleGrandTotals,
} from "./useDealerTransactions.js";
import ReloadButton from "@/old/components/ui/ReloadButton.jsx";
import PrintButton from "@/old/components/ui/PrintButton.jsx";
import { StickyDayHeaderDetailed } from "./StickyDayHeader.jsx";
import EntryRow from "./EntryRow.jsx";

// Section heading used to separate the page into clear, scannable blocks:
// summary -> module breakdown -> transaction detail.
const SectionHeading = ({ children }) => (
  <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
    {children}
  </h3>
);

const DetailTransactions = ({ dealerId, onPrint, onDateRangeChange }) => {
  // Defaults: last 7 days. No type filter — always fetch/show every
  // module (feed, chicks, egg, fertilizer, liveBird) together.
  const [fromData, setFromData] = useState(getDefaultDateRange);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    onDateRangeChange?.({ ...fromData, filterType: "all" });
  }, [fromData, onDateRangeChange]);

  const { overview, loading, error, reload } = useDealerOverview(dealerId, {
    startDate: fromData.start_date,
    endDate: fromData.end_date,
    filterType: "all",
  });

  // Which entry rows are expanded, keyed by entry id. Collapse them
  // whenever the underlying data changes, so stale expanded state from a
  // previous dealer/date-range can't linger.
  const [expandedIds, setExpandedIds] = useState(() => new Set());
  useEffect(() => {
    setExpandedIds(new Set());
  }, [overview]);

  const toggleExpanded = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const summary = overview?.summary || {};
  const dealer = overview?.dealer || {};
  const totalDebit = Number(summary.totalDebit) || 0;
  const totalCredit = Number(summary.totalCredit) || 0;
  const outstandingBalance = Number(summary.outstandingBalance) || 0;

  const moduleStats = useModuleStats(overview);
  const grandTotals = useModuleGrandTotals(moduleStats);
  const dayGroups = useMergedDayGroups(overview, "all", { detailed: true });

  return (
    <div className="space-y-6">
      <div className="flex items-end gap-3 print:hidden">
        <div className="flex-1">
          <LabelField htmlFor="status">Start to End Date</LabelField>
          <TailwindDatePicker
            value={{
              startDate: fromData?.start_date || null,
              endDate: fromData?.end_date || null,
            }}
            onChange={(newValue) =>
              setFromData((prev) => ({
                ...prev,
                start_date: newValue?.startDate || "",
                end_date: newValue?.endDate || "",
              }))
            }
            inputClassName="h-10"
          />
        </div>

        <div className="flex h-11 items-center">
          <ReloadButton reloading={loading} onClick={reload} />
          <PrintButton onClick={onPrint} />
        </div>
      </div>

      {loading && (
        <div className="py-10 text-center text-gray-500">Loading...</div>
      )}
      {!loading && error && (
        <div className="py-10 text-center text-red-500">{error}</div>
      )}

      {!loading && !error && (
        <>
          <section>
            <SectionHeading>Summary</SectionHeading>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-gray-200 p-3 dark:border-slate-700">
                <div className="text-xs text-gray-500">Total Debit</div>
                <div className="mt-1 text-lg font-semibold text-red-600">
                  ৳ {formatCurrency(totalDebit)}
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 p-3 dark:border-slate-700">
                <div className="text-xs text-gray-500">Total Credit</div>
                <div className="mt-1 text-lg font-semibold text-green-600">
                  ৳ {formatCurrency(totalCredit)}
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 p-3 dark:border-slate-700">
                <div className="text-xs text-gray-500">Outstanding Balance</div>
                <div className="mt-1 text-lg font-semibold">
                  ৳ {formatCurrency(Math.abs(outstandingBalance))}
                  {summary.balanceType ? ` (${summary.balanceType})` : ""}
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 p-3 dark:border-slate-700">
                <div className="text-xs text-gray-500">Transactions</div>
                <div className="mt-1 text-lg font-semibold">
                  {summary.transactionCount ?? 0}
                </div>
              </div>
            </div>
          </section>

          {moduleStats.length > 0 && (
            <section>
              <SectionHeading>Module Breakdown</SectionHeading>
              <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-slate-700">
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <thead className="bg-gray-100 dark:bg-slate-800">
                      <tr>
                        <th className="px-4 py-3 text-left">Module</th>
                        <th className="px-4 py-3 text-right">Total Order</th>
                        <th className="px-4 py-3 text-right">Order Count</th>
                        <th className="px-4 py-3 text-right">Total Payment</th>
                        <th className="px-4 py-3 text-right">Payment Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {moduleStats.map((mod) => (
                        <tr key={mod.key} className="border-t">
                          <td className="px-4 py-3 font-medium">{mod.label}</td>
                          <td className="px-4 py-3 text-right text-red-600">
                            ৳ {formatCurrency(mod.orderTotal)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {mod.orderCount}
                          </td>
                          <td className="px-4 py-3 text-right text-green-600">
                            ৳ {formatCurrency(mod.paymentTotal)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {mod.paymentCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50 dark:bg-slate-800/60">
                      <tr className="border-t font-semibold">
                        <td className="px-4 py-3">Total</td>
                        <td className="px-4 py-3 text-right text-red-600">
                          ৳ {formatCurrency(grandTotals.orderTotal)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {grandTotals.orderCount}
                        </td>
                        <td className="px-4 py-3 text-right text-green-600">
                          ৳ {formatCurrency(grandTotals.paymentTotal)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {grandTotals.paymentCount}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </section>
          )}

          <section>
            <SectionHeading>Transaction Details</SectionHeading>

            {dayGroups.length === 0 ? (
              <div className="py-10 text-center text-gray-500">
                No transactions found.
              </div>
            ) : (
              <div
                ref={scrollContainerRef}
                className="h-[calc(100vh-480px)] min-h-[240px] overflow-y-auto scrollbar-thin"
              >
                <div className="space-y-6">
                  {dayGroups.map((day) => (
                    <div key={day.date}>
                      <StickyDayHeaderDetailed
                        day={day}
                        scrollContainerRef={scrollContainerRef}
                      />
                      <div className="overflow-hidden rounded-lg border border-gray-200 dark:border-slate-700">
                        <div className="overflow-x-auto">
                          <table className="min-w-full">
                            <thead className="bg-gray-100 dark:bg-slate-800">
                              <tr>
                                <th className="px-2 py-3" />
                                <th className="px-4 py-3 text-left">Time</th>
                                <th className="px-4 py-3 text-left">Title</th>
                                <th className="px-4 py-3 text-left">Voucher</th>
                                <th className="px-4 py-3 text-left">
                                  Description
                                </th>
                                <th className="px-4 py-3 text-right">Debit</th>
                                <th className="px-4 py-3 text-right">Credit</th>
                                <th className="px-4 py-3 text-right">
                                  Balance
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {day.entries.map((entry) => (
                                <EntryRow
                                  key={entry.id}
                                  entry={entry}
                                  expanded={expandedIds.has(entry.id)}
                                  onToggle={() => toggleExpanded(entry.id)}
                                />
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default DetailTransactions;
