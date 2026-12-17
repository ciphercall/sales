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
import FinancialSummaryChart from "./FinancialSummaryChart.jsx";
import DailySalesChart from "./DailySalesChart.jsx";
import StockMovementChart from "./StockMovementChart.jsx";
import ProductBreakdownChart from "./ProductBreakdownChart.jsx";
import SalesPointChart from "./SalesPointChart.jsx";
import DateWiseSalesTable from "./DateWiseSalesTable.jsx";
import DealerTable from "./DealerTable.jsx";
import ProductSummaryTable from "./ProductSummaryTable.jsx";
import Renderer from "@/components/ui/authorization/Renderer.jsx";
import permissions from "@/constant/permissions.js";
import LiveBirdHighestDueDealersTable from "@/pages/live-bird-dashbard/LiveBirdHighestDueDealersTable.jsx";
import LiveBirdTopPerformersCard from "@/pages/live-bird-dashbard/LiveBirdTopPerformersCard.jsx";
import RecentActivitiesChart from "@/pages/egg-dashboard/RecentActivitiesChart.jsx";

// Register Chart.js once at module level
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
export default function EggSalesDashboard() {
  const [range, setRange] = useState("1");
  const [values, setValues] = useState(() => buildDateRange(1));
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  const startDate = values?.[0]?.format("DD-MM-YYYY") ?? "";
  const endDate = values?.[1]?.format("DD-MM-YYYY") ?? "";

  const fetchData = async () => {
    if (!startDate || !endDate) return;
    try {
      setLoading(true);
      const res = await AllSalesDashboardReportService.EggSalesDashboardReport({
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
  }, [startDate, endDate]);

  const handleRangeChange = (selectedOption) => {
    const days = selectedOption?.value;
    setRange(days);
    setValues(buildDateRange(days));
  };

  // ── Extract data slices (safe defaults so sub-components never crash) ────────
  const EggCard = reportData?.eggSales?.cards ?? [];
  const financialSummary = reportData?.eggSales?.financialSummary ?? {};
  const stockCards = reportData?.eggStockMovement?.cards ?? [];
  const stockChartRaw = reportData?.eggStockMovement?.chart ?? [];
  const dailyChart = reportData?.dateWiseSales?.chart ?? [];
  const productSales = reportData?.productSalesSummary?.table ?? [];
  const dealers = reportData?.dealerSalesSummary?.table ?? [];
  const salesPoints = reportData?.salesPointPerformance?.table ?? [];
  const summary = reportData?.summary ?? {};
  const rawData = reportData?.data ?? [];
  const highestDueDealers = reportData?.topPerformers?.highestDueDealers ?? [];
  const topDealers = reportData?.topPerformers?.topDealers ?? [];
  const topSalesPersons = reportData?.topPerformers?.topSalesPersons ?? [];

  const last10Payments = reportData?.recentActivities?.last10Payments ?? [];
  const last10Sales = reportData?.recentActivities?.last10Sales ?? [];

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 pb-10">
      {/* ── Header / filters ─────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          Egg Sales Dashboard
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          {loading && <SpinnerSquare />}

          {/* Date range picker */}
          <div className="w-[210px]">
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
                    className="w-full rounded-lg border border-gray-300 px-2 py-2 pr-8 text-sm text-gray-700 outline-none transition-colors hover:border-blue-400 focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                  />
                  <FaRegCalendarAlt
                    onClick={openCalendar}
                    className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400"
                  />
                </div>
              )}
            />
          </div>

          {/* Preset select */}
          <div className="w-[160px]">
            <SelectField
              name="range"
              value={range}
              options={RANGE_OPTIONS}
              isSearchable={false}
              isClearable={false}
              onChange={handleRangeChange}
            />
          </div>

          <ReloadButton reloading={loading} onClick={fetchData} />
        </div>
      </div>

      {/* ── KPI cards (GlobalCards) ───────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.eggCard]}>
        <GlobalCards cards={EggCard} loading={loading} />
      </Renderer>

      {/* ── Financial summary + Daily sales ──────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Renderer permissions={[permissions.eggDashboard.financialSummary]}>
          <FinancialSummaryChart financialSummary={financialSummary} />
        </Renderer>

        <Renderer permissions={[permissions.eggDashboard.dailySales]}>
          <DailySalesChart dailyChart={dailyChart} />
        </Renderer>
      </div>

      {/* ── Stock movement ────────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.stockMovement]}>
        <StockMovementChart
          stockCards={stockCards}
          stockChartRaw={stockChartRaw}
        />
      </Renderer>

      {/* ── Product doughnut + Sales point ───────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Renderer permissions={[permissions.eggDashboard.productBreakdown]}>
          <ProductBreakdownChart productSales={productSales} />
        </Renderer>
        <Renderer permissions={[permissions.eggDashboard.salesPoint]}>
          <SalesPointChart salesPoints={salesPoints} />
        </Renderer>
      </div>

      {/* ── Top performers ───────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.topPerformers]}>
        <LiveBirdTopPerformersCard
          topDealers={topDealers}
          topSalesPersons={topSalesPersons}
        />
      </Renderer>

      {/* ── Recent activities ───────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.recentActivities]}>
        <RecentActivitiesChart
          last10Payments={last10Payments}
          last10Sales={last10Sales}
        />
      </Renderer>

      {/* ── Date-wise table ───────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.dateWiseSales]}>
        <DateWiseSalesTable
          dailyChart={dailyChart}
          rawData={rawData}
          summary={summary}
        />
      </Renderer>

      {/* ── Dealer table ──────────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.dealerTable]}>
        <DealerTable dealers={dealers} />
      </Renderer>

      {/* ── Product summary table ─────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.productSummary]}>
        <ProductSummaryTable productSales={productSales} summary={summary} />
      </Renderer>

      {/* ── Highest due dealers ───────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.eggDashboard.highestDueDealer]}>
        <LiveBirdHighestDueDealersTable highestDueDealers={highestDueDealers} />
      </Renderer>
    </div>
  );
}
