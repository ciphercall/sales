import { LabelField, TailwindDatePicker } from "@/old/components/ui/FromField.jsx";
import { useEffect, useState } from "react";
import { getDefaultDateRange, TYPE_FILTER_OPTIONS } from "./dealerHelpers.js";
import { useDealerOverview } from "./useDealerOverview.js";
import {
  useModuleAvailability,
  useFilterFallback,
  useEntriesByType,
  usePagination,
} from "./useDealerTransactions.js";
import ReloadButton from "@/old/components/ui/ReloadButton.jsx";
import PrintButton from "@/old/components/ui/PrintButton.jsx";
import TypeFilterDropdown from "./TypeFilterDropdown.jsx";
import TransactionsTable from "./TransactionsTable.jsx";
import Pagination from "./Pagination.jsx";

const PER_PAGE = 10;

const PaymentDetails = ({ dealerId, onPrint, onDateRangeChange }) => {
  // Defaults: last 7 days, "Feed" only, on first render.
  const [fromData, setFromData] = useState(getDefaultDateRange);
  const [filterType, setFilterType] = useState("feed");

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

  const visibleTypeOptions = TYPE_FILTER_OPTIONS.filter(
    (opt) => opt.value === "all" || moduleAvailability[opt.value],
  );

  const transactions = useEntriesByType(overview, "payment");
  const { page, setPage, totalPages, pageItems } = usePagination(
    transactions,
    PER_PAGE,
  );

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

      <div className="mt-6 h-[calc(100vh-220px)] overflow-y-auto scrollbar-thin">
        {loading && (
          <div className="py-10 text-center text-gray-500">Loading...</div>
        )}

        {!loading && error && (
          <div className="py-10 text-center text-red-500">{error}</div>
        )}

        {!loading && !error && transactions.length === 0 && (
          <div className="py-10 text-center text-gray-500">
            No transactions found.
          </div>
        )}

        {!loading && !error && transactions.length > 0 && (
          <TransactionsTable entries={pageItems} totalEntries={transactions} />
        )}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        total={transactions.length}
        perPage={PER_PAGE}
        onPageChange={setPage}
      />
    </div>
  );
};

export default PaymentDetails;
