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
import Renderer from "@/components/ui/authorization/Renderer.jsx";
import permissions from "@/constant/permissions.js";

import { RANGE_OPTIONS } from "./constants.js";
import AccountFinancialSummaryChart from "./AccountFinancialSummaryChart.jsx";
import AccountPaymentReceiveChart from "./AccountPaymentReceiveChart.jsx";
import AccountPaymentForWiseChart from "@/pages/account-dashboard/AccountPaymentForWiseChart.jsx";
import AccountBankTable from "./AccountBankTable.jsx";
import AccountDealerTable from "@/pages/account-dashboard/AccountDealerTable.jsx";
import AccountTopPerformersCard from "@/pages/account-dashboard/AccountTopPerformersCard.jsx";
import AccountTransactionTable from "@/pages/account-dashboard/AccountTransactionTable.jsx";
import AccountChartOfHeadTable from "@/pages/account-dashboard/AccountChartOfHeadTable.jsx";
import AccountRecentActivity from "@/pages/account-dashboard/AccountRecentActivity.jsx";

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
export default function AccountDashboard() {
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
      const res = await AllSalesDashboardReportService.AccountDashboardReport({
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

  // ── Safe data extraction ─────────────────────────────────────────────────
  // API returns an ARRAY → actual report is at index [0]
  const report = Array.isArray(reportData)
    ? (reportData[0] ?? null)
    : (reportData ?? null);

  // Global KPI cards
  const accountCards = report?.accountDashboard?.cards ?? [];
  const financialSummary = report?.accountDashboard?.financialSummary ?? {
    chart: [],
  };

  // Payment receive summary
  const paymentReceiveCards = report?.paymentReceiveSummary?.cards ?? [];
  const paymentReceiveChart = report?.paymentReceiveSummary?.chart ?? [];

  // Payment-for-wise breakdown (Feed / Chicks / Egg / etc.)
  const paymentForWiseChart = report?.paymentForWisePayments?.chart ?? [];
  const paymentForWiseTable = report?.paymentForWisePayments?.table ?? [];

  // Bank accounts
  const bankCards = report?.bankAccountSummary?.cards ?? [];
  const banks = report?.bankAccountSummary?.table ?? [];

  // Dealer accounts
  const dealerCards = report?.dealerAccountSummary?.cards ?? [];
  const dealers = report?.dealerAccountSummary?.table ?? [];

  // Top performers (all three lists)
  const topDealerPayments = report?.topPerformers?.topDealerPayments ?? [];
  const highestBalanceDealers =
    report?.topPerformers?.highestBalanceDealers ?? [];
  const topBankBalances = report?.topPerformers?.topBankBalances ?? [];

  // Transactions ledger
  const transactionCards = report?.transactionsSummary?.cards ?? [];
  const transactionTable = report?.transactionsSummary?.table ?? [];

  // Chart of accounts
  const chartOfHeadCards = report?.chartOfAccountsSummary?.cards ?? [];
  const chartOfHeadAccounts = report?.chartOfAccountsSummary?.table ?? [];

  // Recent activity
  const last10Payments = report?.recentActivities?.last10Payments ?? [];
  const last10Transactions = report?.recentActivities?.last10Transactions ?? [];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4 pb-10">
      {/* ── Header / filters ─────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
          Account Dashboard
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

      {/* ── 1. KPI cards ─────────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.card]}>
        <GlobalCards cards={accountCards} loading={loading} />
      </Renderer>

      {/* ── 2. Financial summary bar chart ───────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.financialSummary]}>
        <AccountFinancialSummaryChart financialSummary={financialSummary} />
      </Renderer>

      {/* ── 3. Daily payment receive chart + table ───────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.paymentReceive]}>
        <AccountPaymentReceiveChart
          cards={paymentReceiveCards}
          chart={paymentReceiveChart}
        />
      </Renderer>

      {/* ── 4. Payment-for-wise doughnut + table ─────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.paymentReceive]}>
        <AccountPaymentForWiseChart
          chart={paymentForWiseChart}
          table={paymentForWiseTable}
        />
      </Renderer>

      {/* ── 7. Top performers (3 line charts) ────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.topPerformers]}>
        <AccountTopPerformersCard
          topDealerPayments={topDealerPayments}
          highestBalanceDealers={highestBalanceDealers}
          topBankBalances={topBankBalances}
        />
      </Renderer>

      {/* ── 5. Bank accounts ─────────────────────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.bankAccount]}>
        <AccountBankTable banks={banks} cards={bankCards} />
      </Renderer>

      {/* ── 6. Dealer accounts ───────────────────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.dealerAccount]}>
        <AccountDealerTable dealers={dealers} cards={dealerCards} />
      </Renderer>

      {/* ── 8. Transactions ledger ───────────────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.transaction]}>
        <AccountTransactionTable
          cards={transactionCards}
          table={transactionTable}
        />
      </Renderer>

      {/* ── 9. Chart of accounts ─────────────────────────────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.chartOfAccount]}>
        <AccountChartOfHeadTable
          accounts={chartOfHeadAccounts}
          cards={chartOfHeadCards}
        />
      </Renderer>

      {/* ── 10. Recent activity (payments + transactions) ─────────────────── */}
      <Renderer permissions={[permissions.accountDashboard.recentActivity]}>
        <AccountRecentActivity
          last10Payments={last10Payments}
          last10Transactions={last10Transactions}
        />
      </Renderer>
    </div>
  );
}
