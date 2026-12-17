import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import AuthorizationService from "@/services/AuthorizationService";
import ChicksPrintPreview from "./ChicksPrintPreview.jsx";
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
// import ChicksFinancialSummaryChart from "@/pages/egg-dashboard/FinancialSummaryChart.jsx";
import ChicksFinancialSummaryChart from "./ChicksFinancialSummaryChart.jsx";
import ChicksDailySalesChart from "./ChicksDailySalesChart.jsx";
import ChicksDistributionChart from "./ChicksDistributionChart.jsx";
import ChicksProductBreakdownChart from "./ChicksProductBreakdownChart.jsx";
import ChicksSalesPointChart from "./ChicksSalesPointChart.jsx";
import ChicksTopPerformersCard from "./ChicksTopPerformersCard.jsx";
import ChicksRouteTable from "@/pages/chicks-dashboard/ChicksRouteTable.jsx";
import ChicksDateWiseSalesTable from "@/pages/chicks-dashboard/ChicksDateWiseSalesTable.jsx";
import ChicksDealerTable from "@/pages/chicks-dashboard/ChicksDealerTable.jsx";
import ChicksProductSummaryTable from "@/pages/chicks-dashboard/ChicksProductSummaryTable.jsx";
import Renderer from "@/components/ui/authorization/Renderer.jsx";
import permissions from "@/constant/permissions.js";
import ChicksProductDeliveryTable from "@/pages/chicks-dashboard/ChicksProductDeliveryTable.jsx";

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
export default function ChicksSalesDashboard() {
  const [range, setRange] = useState("1");
  const [values, setValues] = useState(() => buildDateRange(1));
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const { user } = useSelector((state) => state.auth);

  const startDate = values?.[0]?.format("DD-MM-YYYY") ?? "";
  const endDate = values?.[1]?.format("DD-MM-YYYY") ?? "";

  const fetchData = async () => {
    if (!startDate || !endDate) return;
    try {
      setLoading(true);
      const res =
        await AllSalesDashboardReportService.ChicksSalesDashboardReport({
          startDate,
          endDate,
        });

      console.log("chicks res", res);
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

  // ── Safe data extraction ─────────────────────────────────────────────────
  // NOTE: top-level payload is an ARRAY — the actual report object is at index 0
  const report = reportData;

  /* ------- chicksSales ------- */
  const ChicksCard = report?.chicksSales?.cards ?? [];
  const financialSummary = report?.chicksSales?.financialSummary ?? {
    chart: [],
  };
  /* ------- chicksDistribution ------- */
  const distCards = report?.chicksDistribution?.cards ?? [];
  const distChart = report?.chicksDistribution?.chart ?? [];
  const routeWise =
    report?.chicksDistribution?.routeWise ??
    report?.breakdowns?.deliveryRouteWise ??
    [];
  const productWise = report?.chicksDistribution?.productWise ?? [];

  const dailyChart = report?.dateWiseSales?.chart ?? [];
  const productSales = report?.productSalesSummary?.table ?? [];
  const dealers = report?.dealerSalesSummary?.table ?? [];
  const salesPoints = report?.salesPointPerformance?.table ?? [];
  const salesPersons = report?.salesPersonPerformance?.table ?? [];

  const topSalesPersons =
    report?.topPerformers?.topSalesPersons ??
    report?.breakdowns?.topSalesPersons ??
    [];
  const topDealers =
    report?.topPerformers?.topDealers ?? report?.breakdowns?.topDealers ?? [];

  const summary = report?.summary ?? {};
  const rawData = report?.data ?? [];

  const sections = [
    {
      id: "cards",
      label: "Sales summary cards",
      permission: "chicksCard",
      content: <GlobalCards cards={ChicksCard} loading={false} />,
    },
    {
      id: "financial",
      label: "Financial summary chart",
      permission: "financialSummary",
      content: (
        <ChicksFinancialSummaryChart financialSummary={financialSummary} />
      ),
    },
    {
      id: "daily",
      label: "Daily sales chart",
      permission: "dailySales",
      content: <ChicksDailySalesChart dailyChart={dailyChart} />,
    },
    {
      id: "distribution",
      label: "Distribution / delivery trend",
      permission: "distribution",
      content: (
        <ChicksDistributionChart distCards={distCards} distChart={distChart} />
      ),
    },
    {
      id: "product",
      label: "Product breakdown chart",
      permission: "productBreakdown",
      content: <ChicksProductBreakdownChart productSales={productSales} />,
    },
    {
      id: "sales-point",
      label: "Hatchery performance chart",
      permission: "salesPoint",
      content: <ChicksSalesPointChart salesPoints={salesPoints} />,
    },
    {
      id: "performers",
      label: "Top performers",
      permission: "topPerformers",
      content: (
        <ChicksTopPerformersCard
          topSalesPersons={topSalesPersons}
          topDealers={topDealers}
        />
      ),
    },
    {
      id: "routes",
      label: "Route-wise delivery table",
      permission: "routeWise",
      content: <ChicksRouteTable routes={routeWise} />,
    },
    {
      id: "delivery",
      label: "Product delivery table",
      permission: "routeWise",
      content: <ChicksProductDeliveryTable rows={productWise} />,
    },
    {
      id: "dates",
      label: "Date-wise sales table",
      permission: "dateWiseSales",
      content: (
        <ChicksDateWiseSalesTable
          dailyChart={dailyChart}
          rawData={rawData}
          summary={summary}
        />
      ),
    },
    {
      id: "dealers",
      label: "Dealer performance table",
      permission: "dealerTable",
      content: <ChicksDealerTable dealers={dealers} />,
    },
    {
      id: "summary",
      label: "Product summary table",
      permission: "productSummary",
      content: (
        <ChicksProductSummaryTable
          productSales={productSales}
          summary={summary}
        />
      ),
    },
  ].filter((section) =>
    new AuthorizationService().canRender(
      [permissions.chicksDashboard[section.permission]],
      user?.permissions || [],
    ),
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 pb-10">
      {/* ── Header / filters ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          Chicks Sales Dashboard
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

          {/* Preset range select */}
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

      <ChicksPrintPreview
        sections={sections}
        startDate={startDate}
        endDate={endDate}
        loading={loading}
        hasData={Boolean(reportData)}
      />

      {/* ── KPI cards (GlobalCards) ───────────────────────────────────────── */}
      {
        <Renderer permissions={[permissions.chicksDashboard.chicksCard]}>
          <GlobalCards cards={ChicksCard} loading={loading} />
        </Renderer>
      }

      {/* ── Financial summary + Daily sales ──────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Renderer permissions={[permissions.chicksDashboard.financialSummary]}>
          <ChicksFinancialSummaryChart financialSummary={financialSummary} />
        </Renderer>
        <Renderer permissions={[permissions.chicksDashboard.dailySales]}>
          <ChicksDailySalesChart dailyChart={dailyChart} />
        </Renderer>
      </div>

      {/* ── Distribution / delivery trend ────────────────────────────────── */}
      <Renderer permissions={[permissions.chicksDashboard.distribution]}>
        <ChicksDistributionChart distCards={distCards} distChart={distChart} />
      </Renderer>

      {/* ── Product doughnut + Hatchery performance ──────────────────────── */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Renderer permissions={[permissions.chicksDashboard.productBreakdown]}>
          <ChicksProductBreakdownChart productSales={productSales} />
        </Renderer>
        <Renderer permissions={[permissions.chicksDashboard.salesPoint]}>
          <ChicksSalesPointChart salesPoints={salesPoints} />
        </Renderer>
      </div>

      {/* ── Top performers (salespersons / dealers) ─────────────────────────── */}
      <Renderer permissions={[permissions.chicksDashboard.topPerformers]}>
        <ChicksTopPerformersCard
          topSalesPersons={topSalesPersons}
          topDealers={topDealers}
        />
      </Renderer>

      {/* ── Route-wise delivery table ────────────────────────────────────── */}
      <Renderer permissions={[permissions.chicksDashboard.routeWise]}>
        <ChicksRouteTable routes={routeWise} />
      </Renderer>

      <Renderer permissions={[permissions.chicksDashboard.routeWise]}>
        <ChicksProductDeliveryTable rows={productWise} />
      </Renderer>

      {/* ── Date-wise table ───────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.chicksDashboard.dateWiseSales]}>
        <ChicksDateWiseSalesTable
          dailyChart={dailyChart}
          rawData={rawData}
          summary={summary}
        />
      </Renderer>

      {/* ── Dealer table ──────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.chicksDashboard.dealerTable]}>
        <ChicksDealerTable dealers={dealers} />
      </Renderer>

      {/* ── Product summary table ─────────────────────────────────────────── */}
      <Renderer permissions={[permissions.chicksDashboard.productSummary]}>
        <ChicksProductSummaryTable
          productSales={productSales}
          summary={summary}
        />
      </Renderer>
    </div>
  );
}
