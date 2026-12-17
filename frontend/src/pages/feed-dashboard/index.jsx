import { useEffect, useState } from "react";
import DatePicker, { DateObject } from "react-multi-date-picker";
import { FaRegCalendarAlt } from "react-icons/fa";
import {
  Chart,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

import GlobalCards from "@/components/cards/GlobalCards.jsx";
import { SelectField } from "@/components/ui/FromField.jsx";
import ReloadButton from "@/components/ui/ReloadButton.jsx";
import SpinnerSquare from "@/pages/chicks-sales/SpinnerSquare.jsx";
import AllSalesDashboardReportService from "@/services/AllSalesDashboardReportService.js";

import { RANGE_OPTIONS } from "./constants.js";
import FeedFinancialSummaryChart from "./FeedFinancialSummaryChart.jsx";
import FeedDailySalesChart from "./FeedDailySalesChart.jsx";
import FeedStockMovementChart from "./FeedStockMovementChart.jsx";
import FeedProductBreakdownChart from "./FeedProductBreakdownChart.jsx";
import FeedSalesPointChart from "./FeedSalesPointChart.jsx";
import FeedDateWiseSalesTable from "./FeedDateWiseSalesTable.jsx";
import FeedDealerTable from "./FeedDealerTable.jsx";
import FeedProductSummaryTable from "./FeedProductSummaryTable.jsx";
import FeedSalesPersonTable from "./FeedSalesPersonTable.jsx";
import Renderer from "@/components/ui/authorization/Renderer.jsx";
import permissions from "@/constant/permissions.js";
import LiveBirdTopPerformersCard from "@/pages/live-bird-dashbard/LiveBirdTopPerformersCard.jsx";
import RecentActivitiesChart from "@/pages/egg-dashboard/RecentActivitiesChart.jsx";
import LiveBirdHighestDueDealersTable from "@/pages/live-bird-dashbard/LiveBirdHighestDueDealersTable.jsx";

// Register Chart.js once
Chart.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

const buildDateRange = (days) => [
  new DateObject().subtract(Number(days) - 1, "days"),
  new DateObject(),
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function FeedSalesDashboard() {
  const [range, setRange] = useState("1");
  const [values, setValues] = useState(() => buildDateRange(1));
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  const [feed, setFeed] = useState(true);

  const startDate = values?.[0]?.format("DD-MM-YYYY") ?? "";
  const endDate = values?.[1]?.format("DD-MM-YYYY") ?? "";

  const fetchData = async () => {
    if (!startDate || !endDate) return;

    try {
      setLoading(true);

      const res = await AllSalesDashboardReportService[
        feed ? "FeedSalesDashboardReport" : "FertilizerSalesDashboardReport"
      ]({
        startDate,
        endDate,
      });

      setReportData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startDate && endDate) fetchData();
  }, [startDate, endDate, feed]);

  const handleRangeChange = (selectedOption) => {
    const days = selectedOption?.value;

    setRange(days);
    setValues(buildDateRange(days));
  };

  // ── Safe data extraction (all default to [] / {} so sub-components never crash)
  const FeedCard =
    reportData?.feedSales?.cards || reportData?.fertilizerSales?.cards || [];
  const financialSummary = reportData?.feedSales?.financialSummary ??
    reportData?.fertilizerSales?.financialSummary ?? { chart: [] };

  const stockCards =
    reportData?.feedStockMovement?.cards ||
    reportData?.fertilizerStockMovement?.cards ||
    [];
  const stockChartRaw =
    reportData?.feedStockMovement?.chart ||
    reportData?.fertilizerStockMovement?.chart ||
    [];
  const dailyChart = reportData?.dateWiseSales?.chart ?? [];
  const productSales = reportData?.productSalesSummary?.table ?? [];
  const dealers = reportData?.dealerSalesSummary?.table ?? [];
  const salesPoints = reportData?.salesPointPerformance?.table ?? [];
  const salesPersons = reportData?.salesPersonPerformance?.table ?? [];
  const summary = reportData?.summary ?? {};
  const rawData = reportData?.data ?? [];
  const highestDueDealers = reportData?.topPerformers?.highestDueDealers ?? [];
  const topDealers = reportData?.topPerformers?.topDealers ?? [];
  const topSalesPersons = reportData?.topPerformers?.topSalesPersons ?? [];
  const last10Payments = reportData?.recentActivities?.last10Payments ?? [];
  const last10Sales = reportData?.recentActivities?.last10Sales ?? [];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 pb-10">
      {/* ── Header / filters ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          {feed ? "Feed Sales" : "Fertilizer Sales"} Dashboard
        </h1>

        {loading && <SpinnerSquare />}

        <div className="flex flex-wrap items-center gap-2">
          {/* Feed/Fertilizer Toggle */}
          <Renderer
            permissions={[permissions.feedDashboard.toggleFeedFertilizer]}
          >
            <div className="relative flex w-full overflow-hidden rounded border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800 sm:w-auto">
              {/* Sliding Background */}
              <div
                className={`absolute top-0 h-full w-1/2 rounded bg-gradient-to-r from-emerald-500 to-green-600 transition-all duration-300 ease-in-out sm:w-32 ${
                  feed ? "left-0" : "left-1/2 sm:left-32"
                }`}
              />

              <button
                type="button"
                onClick={() => setFeed(true)}
                className={`relative z-10 flex-1 px-5 py-2 text-center text-sm font-semibold transition-colors duration-300 sm:w-32 sm:flex-none md:py-2.5 ${
                  feed ? "text-white" : "text-gray-600 dark:text-gray-300"
                }`}
              >
                Feed
              </button>

              <button
                type="button"
                onClick={() => setFeed(false)}
                className={`relative z-10 flex-1 px-5 py-2 text-center text-sm font-semibold transition-colors duration-300 sm:w-32 sm:flex-none md:py-2.5 ${
                  !feed ? "text-white" : "text-gray-600 dark:text-gray-300"
                }`}
              >
                Fertilizer
              </button>
            </div>
          </Renderer>

          <div className="flex items-center justify-between gap-2">
            {/* Date Picker */}
            <div className="w-full sm:w-[210px] md:w-[230px]">
              <DatePicker
                value={values}
                onChange={setValues}
                range
                format="DD-MM-YYYY"
                render={(value, openCalendar) => (
                  <div className="relative w-full">
                    <input
                      readOnly
                      value={value}
                      onClick={openCalendar}
                      className="w-full rounded border border-gray-300 px-2 py-[11px] pr-10 text-sm text-gray-700 outline-none hover:border-green-500 focus:border-[1.5px] focus:border-green-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    />
                    <FaRegCalendarAlt
                      onClick={openCalendar}
                      className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-gray-500 dark:text-gray-300"
                    />
                  </div>
                )}
              />
            </div>

            {/* Select */}
            <div className="w-full sm:w-[165px]">
              <SelectField
                name="range"
                value={range}
                options={RANGE_OPTIONS}
                isSearchable={false}
                isClearable={false}
                onChange={handleRangeChange}
              />
            </div>

            {/* Reload Button */}
            <div className="w-20 sm:w-auto">
              <ReloadButton
                reloading={loading}
                onClick={fetchData}
                className="w-full sm:w-auto"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── KPI cards (GlobalCards) ───────────────────────────────────────── */}
      {/* FIX: was reportData?.eggSales?.cards — corrected to feedSales.cards  */}
      <Renderer permissions={[permissions.feedDashboard.feedCard]}>
        <GlobalCards cards={FeedCard} loading={loading} />
      </Renderer>

      {/*── Financial summary + Daily sales ────────────────────────────────*/}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Renderer permissions={[permissions.feedDashboard.financialSummary]}>
          <FeedFinancialSummaryChart financialSummary={financialSummary} />
        </Renderer>
        <Renderer permissions={[permissions.feedDashboard.dailySales]}>
          <FeedDailySalesChart dailyChart={dailyChart} />
        </Renderer>
      </div>

      {/* ── Stock movement ────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.stockMovement]}>
        <FeedStockMovementChart
          stockCards={stockCards}
          stockChartRaw={stockChartRaw}
        />
      </Renderer>

      {/* ── Product doughnut + Sales point ───────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Renderer permissions={[permissions.feedDashboard.productBreakdown]}>
          <FeedProductBreakdownChart productSales={productSales} />
        </Renderer>
        <Renderer permissions={[permissions.feedDashboard.salesPoint]}>
          <FeedSalesPointChart salesPoints={salesPoints} />
        </Renderer>
      </div>

      {/* ── Top performers ──────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.topPerformers]}>
        <LiveBirdTopPerformersCard
          topDealers={topDealers}
          topSalesPersons={topSalesPersons}
        />
      </Renderer>

      {/* ── Recent activities ──────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.recentActivities]}>
        <RecentActivitiesChart
          last10Payments={last10Payments}
          last10Sales={last10Sales}
        />
      </Renderer>

      {/* ── Date-wise table ───────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.dateWiseSales]}>
        <FeedDateWiseSalesTable
          dailyChart={dailyChart}
          rawData={rawData}
          summary={summary}
        />
      </Renderer>

      {/* ── Dealer table ──────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.dealerTable]}>
        <FeedDealerTable dealers={dealers} />
      </Renderer>

      {/* ── Product summary table ─────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.productSummary]}>
        <FeedProductSummaryTable
          productSales={productSales}
          summary={summary}
        />
      </Renderer>

      {/* ── Salesperson performance table ─────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.topPerformers]}>
        <FeedSalesPersonTable salesPersons={salesPersons} />
      </Renderer>

      {/* ── Highest due dealers ───────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.feedDashboard.highestDueDealer]}>
        <LiveBirdHighestDueDealersTable highestDueDealers={highestDueDealers} />
      </Renderer>
    </div>
  );
}
