import React, { useEffect, useState } from "react";
import AccountDashboardService from "@/services/AccountDashboardService";

const TotalCollectionWeekly = ({ title }) => {
  const [mode, setMode] = useState("daily");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState(new Date());
  const [totalAmount, setTotalAmount] = useState(null);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  useEffect(() => {
    const fetchTotal = async () => {
      if (!category) return;

      try {
        const service = new AccountDashboardService();
        const fetchFn =
          category === "Egg"
            ? service.getEggBankTotal
            : service.getFeedBankTotal;

        const data = await fetchFn.call(service, mode, date);

        setTotalAmount(category === "Egg" ? data?.totalEgg : data?.totalFeed);
        setStartDate(data?.startDate);
        setEndDate(data?.endDate);
      } catch (err) {
        console.error("Failed to fetch total amount:", err);
        setTotalAmount(0);
      }
    };

    fetchTotal();
  }, [mode, category, date]);

  return (
    <div className="p-6">
      {/* <h6 className='text-xl font-semibold text-gray-800 dark:text-white mb-6'>
        Total Collection ({mode === 'daily' ? 'Daily' : 'Weekly'})
      </h6> */}
      <h4 className="inline-block text-xl font-medium capitalize text-slate-900 lg:text-2xl ltr:pr-4 rtl:pl-4">
        {title}
      </h4>
      {/* ── Row 1: Weekly range centered ── */}
      {mode === "weekly" && startDate && endDate && (
        <div className="mb-4 w-full">
          <div className="whitespace-nowrap text-center text-sm text-gray-600 dark:text-gray-300">
            From <b className="mx-1">{startDate}</b> to{" "}
            <b className="mx-1">{endDate}</b>
          </div>
        </div>
      )}

      {/* ── Row 2: Inputs + Total card, always right-aligned ── */}
      <div className="flex w-full items-end justify-end gap-4">
        {/* Mode Select */}
        <div className="flex flex-col">
          <label className="mb-1 text-sm font-bold text-gray-600 dark:text-gray-300">
            Mode
          </label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="w-40 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-slate-800 dark:text-white"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>

        {/* Category Select */}
        <div className="flex flex-col">
          <label className="mb-1 text-sm font-bold text-gray-600 dark:text-gray-300">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-44 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-slate-800 dark:text-white"
          >
            <option value="">-- Category --</option>
            <option value="Egg">Egg</option>
            <option value="Feed">Feed</option>
          </select>
        </div>

        {/* Date Input */}
        <div className="flex flex-col">
          <label className="mb-1 text-sm font-bold text-gray-600 dark:text-gray-300">
            Date
          </label>
          <input
            type="date"
            value={date.toISOString().split("T")[0]}
            onChange={(e) => setDate(new Date(e.target.value))}
            className="w-44 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-slate-800 dark:text-white"
          />
        </div>

        {/* Total Amount Inline Card */}
        {category && (
          <div className="w-[160px] rounded-xl border border-gray-200 bg-white px-3 py-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-0.5 text-xs font-medium text-gray-600 dark:text-slate-400">
              Total {category} Collection
            </div>
            <div className="text-center text-sm font-semibold tracking-wide text-gray-900 dark:text-white">
              {totalAmount !== null ? totalAmount.toLocaleString() : "..."}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TotalCollectionWeekly;
