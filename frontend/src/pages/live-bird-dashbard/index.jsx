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
import LiveBirdFinancialSummaryChart from "./LiveBirdFinancialSummaryChart.jsx";
import LiveBirdDailySalesChart from "./LiveBirdDailySalesChart.jsx";
import LiveBirdStockMovementChart from "./LiveBirdStockMovementChart.jsx";
import LiveBirdProductBreakdownChart from "./LiveBirdProductBreakdownChart.jsx";
import LiveBirdSalesPointChart from "./LiveBirdSalesPointChart.jsx";
import LiveBirdTopPerformersCard from "./LiveBirdTopPerformersCard.jsx";
import LiveBirdDateWiseSalesTable from "./LiveBirdDateWiseSalesTable.jsx";
import LiveBirdDealerTable from "./LiveBirdDealerTable.jsx";
import LiveBirdProductSummaryTable from "./LiveBirdProductSummaryTable.jsx";
import LiveBirdSalesPersonTable from "./LiveBirdSalesPersonTable.jsx";
import LiveBirdHighestDueDealersTable from "@/pages/live-bird-dashbard/LiveBirdHighestDueDealersTable.jsx";
import Renderer from "@/components/ui/authorization/Renderer.jsx";
import permissions from "@/constant/permissions.js";
import RecentActivitiesChart from "@/pages/egg-dashboard/RecentActivitiesChart.jsx";

const THEMES = [
  "bg-gradient-to-r from-emerald-500 to-green-600",
  "bg-gradient-to-r from-amber-500 to-yellow-600",
  "bg-gradient-to-r from-sky-500 to-blue-600",
  "bg-gradient-to-r from-indigo-500 to-violet-600",
  "bg-gradient-to-r from-purple-500 to-fuchsia-600",
];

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
export default function LiveBirdSalesDashboard() {
  const [range, setRange] = useState("1");
  const [values, setValues] = useState(() => buildDateRange(1));
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [live, setLive] = useState(true);

  const [theme] = useState(
    () => THEMES[Math.floor(Math.random() * THEMES.length)],
  );

  const startDate = values?.[0]?.format("DD-MM-YYYY") ?? "";
  const endDate = values?.[1]?.format("DD-MM-YYYY") ?? "";

  const fetchData = async () => {
    if (!startDate || !endDate) return;

    try {
      setLoading(true);

      const res = await AllSalesDashboardReportService[
        live ? "LiveBirdSalesDashboardReport" : "CullBirdSalesDashboardReport"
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
  }, [startDate, endDate, live]);

  const handleRangeChange = (selectedOption) => {
    const days = selectedOption?.value;
    setRange(days);
    setValues(buildDateRange(days));
  };

  // ── Safe data extraction ─────────────────────────────────────────────────
  // NOTE: top-level payload is an ARRAY — the actual report object is at index 0
  const report = reportData ?? null;

  const salesData =
    report?.liveBirdSales ||
    report?.cullBirdSales ||
    reportData?.liveBirdSales ||
    reportData?.cullBirdSales ||
    {};

  const stockData =
    report?.liveBirdStockMovement ||
    report?.cullBirdStockMovement ||
    reportData?.liveBirdStockMovement ||
    reportData?.cullBirdStockMovement ||
    {};

  const LiveBirdCard = salesData?.cards ?? [];

  const financialSummary = salesData?.financialSummary ?? {
    chart: [],
  };

  const stockCards = stockData?.cards ?? [];

  const stockChart = stockData?.chart ?? [];

  const dailyChart = report?.dateWiseSales?.chart ?? [];

  const productSales = report?.productSalesSummary?.table ?? [];
  const dealers = report?.dealerSalesSummary?.table ?? [];
  const salesPoints = report?.salesPointPerformance?.table ?? [];
  const salesPersons = report?.salesPersonPerformance?.table ?? [];

  const topSalesPersons =
    report?.topPerformers?.topSalesPersons ??
    report?.breakdowns?.salesPersonWise ??
    [];

  const topDealers =
    report?.topPerformers?.topDealers ?? report?.breakdowns?.dealerWise ?? [];

  const highestDueDealers = report?.topPerformers?.highestDueDealers ?? [];

  const summary = report?.summary ?? {};
  const rawData = report?.data ?? [];

  const last10Payments = report?.recentActivities?.last10Payments ?? [];
  const last10Sales = report?.recentActivities?.last10Sales ?? [];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 pb-10">
      {/* ── Header / filters ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          {live ? "Live" : "Cull"} Bird Sales Dashboard
        </h1>

        {loading && <SpinnerSquare />}

        <div className="flex flex-wrap items-center gap-2">
          {/* Live/Cull Toggle */}
          <Renderer
            permissions={[permissions.liveBirdDashboard.toggleLiveCull]}
          >
            <div className="relative flex w-full overflow-hidden rounded border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800 sm:w-auto">
              {/* Sliding Background */}
              <div
                className={`absolute top-0 h-full w-1/2 rounded ${theme} transition-all duration-300 ease-in-out sm:w-32 ${
                  live ? "left-0" : "left-1/2 sm:left-32"
                }`}
              />

              <button
                type="button"
                onClick={() => setLive(true)}
                className={`relative z-10 flex-1 px-5 py-2 text-center text-sm font-semibold transition-colors duration-300 sm:w-32 sm:flex-none md:py-2.5 ${
                  live ? "text-white" : "text-gray-600 dark:text-gray-300"
                }`}
              >
                Live Bird
              </button>

              <button
                type="button"
                onClick={() => setLive(false)}
                className={`relative z-10 flex-1 px-5 py-2 text-center text-sm font-semibold transition-colors duration-300 sm:w-32 sm:flex-none md:py-2.5 ${
                  !live ? "text-white" : "text-gray-600 dark:text-gray-300"
                }`}
              >
                Cull Bird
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
      <Renderer permissions={[permissions.liveBirdDashboard.birdCard]}>
        <GlobalCards cards={LiveBirdCard} loading={loading} />
      </Renderer>

      {/* ── Financial summary + Daily sales ──────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Renderer
          permissions={[permissions.liveBirdDashboard.financialSummary]}
        >
          <LiveBirdFinancialSummaryChart financialSummary={financialSummary} />
        </Renderer>
        <Renderer permissions={[permissions.liveBirdDashboard.dailySales]}>
          <LiveBirdDailySalesChart dailyChart={dailyChart} />
        </Renderer>
      </div>

      {/* ── Stock movement (production / sales / closing) ───────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.stockMovement]}>
        <LiveBirdStockMovementChart cards={stockCards} chart={stockChart} />
      </Renderer>

      {/* ── Product doughnut + Shed performance ──────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Renderer
          permissions={[permissions.liveBirdDashboard.productBreakdown]}
        >
          <LiveBirdProductBreakdownChart productSales={productSales} />
        </Renderer>
        <Renderer permissions={[permissions.liveBirdDashboard.salesPoint]}>
          <LiveBirdSalesPointChart salesPoints={salesPoints} />
        </Renderer>
      </div>

      {/* ── Top performers (salespersons / dealers) ─────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.topPerformers]}>
        <LiveBirdTopPerformersCard
          topSalesPersons={topSalesPersons}
          topDealers={topDealers}
        />
      </Renderer>

      {/* ── Recent activities ───────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.recentActivities]}>
        <RecentActivitiesChart
          last10Payments={last10Payments}
          last10Sales={last10Sales}
        />
      </Renderer>

      {/* ── Date-wise table ───────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.dateWiseSales]}>
        <LiveBirdDateWiseSalesTable
          dailyChart={dailyChart}
          rawData={rawData}
          summary={summary}
        />
      </Renderer>

      {/* ── Dealer table ──────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.dealerTable]}>
        <LiveBirdDealerTable dealers={dealers} />
      </Renderer>

      {/* ── Product summary table ─────────────────────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.productSummary]}>
        <LiveBirdProductSummaryTable
          productSales={productSales}
          summary={summary}
        />
      </Renderer>

      {/* ── Salesperson performance table ─────────────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.salePerson]}>
        <LiveBirdSalesPersonTable salesPersons={salesPersons} />
      </Renderer>

      {/* ── Highest due dealers ───────────────────────────────────────────── */}
      <Renderer permissions={[permissions.liveBirdDashboard.highestDueDealer]}>
        <LiveBirdHighestDueDealersTable highestDueDealers={highestDueDealers} />
      </Renderer>
    </div>
  );
}
