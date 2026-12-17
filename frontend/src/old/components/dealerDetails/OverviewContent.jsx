import { IoStopwatchOutline } from "react-icons/io5";
import { TailwindDatePicker, LabelField } from "@/old/components/ui/FromField.jsx";
import { useEffect, useRef, useState } from "react";
import {
  getDefaultDateRange,
  TYPE_FILTER_OPTIONS,
  formatCurrency,
} from "./dealerHelpers.js";
import { useDealerOverview } from "./useDealerOverview.js";
import {
  useModuleAvailability,
  useFilterFallback,
  useMergedDayGroups,
} from "./useDealerTransactions.js";
import TypeFilterDropdown from "./TypeFilterDropdown.jsx";
import { StickyDayHeader } from "./StickyDayHeader.jsx";
import ReloadButton from "@/old/components/ui/ReloadButton.jsx";
import PrintButton from "@/old/components/ui/PrintButton.jsx";

const OverviewContent = ({ dealerId, onPrint, onDateRangeChange }) => {
  // Defaults: last 7 days, "Feed" only, on first render.
  const [fromData, setFromData] = useState(getDefaultDateRange);
  const [filterType, setFilterType] = useState("feed");
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    onDateRangeChange?.({ ...fromData, filterType });
  }, [fromData, filterType, onDateRangeChange]);

  const { overview, loading, error, reload } = useDealerOverview(dealerId, {
    startDate: fromData.start_date,
    endDate: fromData.end_date,
    filterType,
  });

  const moduleAvailability = useModuleAvailability(overview);
  useFilterFallback(overview, filterType, setFilterType, moduleAvailability);

  // Only offer a specific-module filter if that module actually has data;
  // "All" is always offered so the dealer can see everything at once.
  const visibleTypeOptions = TYPE_FILTER_OPTIONS.filter(
    (opt) => opt.value === "all" || moduleAvailability[opt.value],
  );

  const dayGroups = useMergedDayGroups(overview, filterType);

  const summary = overview?.summary || {};
  const totalDebit = Number(summary.totalDebit) || 0;
  const totalCredit = Number(summary.totalCredit) || 0;
  const outstandingBalance = Number(summary.outstandingBalance) || 0;

  return (
    <div>
      <div className="flex items-end gap-3 print:hidden">
        <TypeFilterDropdown
          value={filterType}
          options={visibleTypeOptions}
          onChange={setFilterType}
        />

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

      <div className="mt-4 grid grid-cols-1 gap-5 text-center sm:grid-cols-2 lg:grid-cols-3 print:hidden">
        <div className="rounded shadow">
          <div className="rounded-t-lg bg-gradient-to-r from-cyan-500 to-blue-500 py-4 dark:from-black-500 dark:to-black-500">
            <p className="text-white dark:text-gray-300">
              ৳ {formatCurrency(totalDebit)}
            </p>
          </div>
          <p className="bg-white py-4 dark:bg-slate-700 dark:text-gray-400">
            Total Debit
          </p>
        </div>
        <div className="rounded shadow">
          <div className="rounded-t-lg bg-gradient-to-r from-cyan-500 to-blue-500 py-4 dark:from-black-500 dark:to-black-500">
            <p className="text-white dark:text-gray-300">
              ৳ {formatCurrency(totalCredit)}
            </p>
          </div>
          <p className="bg-white py-4 dark:bg-slate-700 dark:text-gray-400">
            Total Credit
          </p>
        </div>
        <div className="shadow">
          <div className="rounded-t-lg bg-gradient-to-r from-cyan-500 to-blue-500 py-4 dark:from-black-500 dark:to-black-500">
            <p className="text-white dark:text-gray-300">
              ৳ {formatCurrency(outstandingBalance)}
            </p>
          </div>
          <p className="bg-white py-4 dark:bg-slate-700 dark:text-gray-400">
            Outstanding Balance
          </p>
        </div>
      </div>

      <div className="overview-print-summary text-black mb-4 hidden grid-cols-3 divide-x divide-gray-400 border border-gray-400 bg-gray-200 text-xs print:grid">
        <p className="px-3 py-2 text-center">
          <strong>Total Debit:</strong> ৳ {formatCurrency(totalDebit)}
        </p>
        <p className="px-3 py-2 text-center">
          <strong>Total Credit:</strong> ৳ {formatCurrency(totalCredit)}
        </p>
        <p className="px-3 py-2 text-center">
          <strong>Outstanding Balance:</strong> ৳{" "}
          {formatCurrency(outstandingBalance)}
        </p>
      </div>

      <div
        ref={scrollContainerRef}
        className="dealer-overview-transactions mt-6 h-[calc(100vh-100px)] overflow-y-auto scrollbar-thin"
      >
        {loading && (
          <p className="py-6 text-sm text-gray-500 dark:text-gray-400">
            Loading transactions...
          </p>
        )}

        {!loading && error && (
          <p className="py-6 text-sm text-red-500">{error}</p>
        )}

        {!loading && !error && dayGroups.length === 0 && (
          <p className="py-6 text-sm text-gray-500 dark:text-gray-400">
            No transaction entries found for the selected period.
          </p>
        )}

        {!loading &&
          !error &&
          dayGroups.map((day) => (
            <div key={day.date} className="mb-6">
              <StickyDayHeader
                formattedDate={day.formattedDate}
                scrollContainerRef={scrollContainerRef}
              />
              <ol className="relative border-s border-gray-300 dark:border-gray-700">
                {day.entries.map((entry) => {
                  const isDebit = entry.direction === "debit";
                  return (
                    <li key={entry.id} className="mb-6 ms-4">
                      <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700"></div>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                            {entry.title}
                          </h3>
                          <h3 className="mt-1 text-sm font-semibold text-blue-900 dark:text-white">
                            {entry.voucherType}
                            {entry.voucherNo
                              ? ` \u2014 ${entry.voucherNo}`
                              : ""}
                          </h3>
                          <p className="mt-1 text-sm font-normal text-gray-500 dark:text-gray-400">
                            {entry.description || entry.note}
                          </p>
                          {entry.companyName && (
                            <p className="mt-1 text-xs font-normal text-gray-400 dark:text-gray-500">
                              {entry.companyName}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <p
                            className={`text-sm font-semibold ${
                              isDebit
                                ? "text-red-600 dark:text-red-400"
                                : "text-green-600 dark:text-green-400"
                            }`}
                          >
                            {isDebit ? "-" : "+"} ৳{" "}
                            {formatCurrency(entry.amount)}
                          </p>
                          <p className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
                            <IoStopwatchOutline /> {entry.time}
                          </p>
                          {typeof entry.balance === "number" && (
                            <p className="text-xs text-gray-400 dark:text-gray-500">
                              Bal: ৳ {formatCurrency(entry.balance)}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
      </div>
    </div>
  );
};

export default OverviewContent;
