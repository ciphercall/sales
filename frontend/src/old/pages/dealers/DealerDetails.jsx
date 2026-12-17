import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import DealerService from "@/services/DealerService.js";
import Loading from "@/old/components/Loading.jsx";
import {
  FaFileInvoice,
  FaFileInvoiceDollar,
  FaNewspaper,
  FaRegArrowAltCircleRight,
} from "react-icons/fa";

import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import OverviewContent from "@/old/components/dealerDetails/OverviewContent.jsx";
import DealerInfoDetails from "@/old/components/dealerDetails/DealerDetails.jsx";
import DealerSalesContent from "@/old/components/dealerDetails/Sales.jsx";
import DealerPaymentContent from "@/old/components/dealerDetails/PaymentDetails.jsx";
import StatementContent from "@/old/components/dealerDetails/StatementContent.jsx";
import DetailTransactions from "@/old/components/dealerDetails/DetailTransactions.jsx";
import SimpleViewPrint from "@/old/components/printing/SimpleViewPrint.jsx";

const categories = [
  { label: "Dealer Info", value: "dealerOverview" },
  { label: "Overview", value: "overview" },
  { label: "Sales", value: "purchase_sales" },
  { label: "Payment/Receipt", value: "payment_receipts" },
  { label: "Statement", value: "statement" },
  { label: "Detail Transactions", value: "detail_transactions" },
];

// Derives up to 2 initials from a dealer's trade name, e.g.
// "Alamgir Enterprise ( Basabo)" -> "AE"
const getInitials = (name) => {
  if (!name) return "";
  const words = name
    .replace(/[^a-zA-Z\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

// NOTE: exported but not referenced anywhere in this file — kept in case
// another page imports it. If nothing does, it's safe to delete.
export const ProfileInfoCard = ({ icon, name, value }) => {
  return (
    <li className="flex space-x-3 rtl:space-x-reverse">
      <div className="flex-none text-2xl text-slate-600 dark:text-slate-300">
        {icon}
      </div>
      <div className="flex-1">
        <div className="mb-1 text-xs uppercase leading-[12px] text-slate-500 dark:text-slate-300">
          {name?.toUpperCase()}
        </div>
        <a className="text-base text-slate-600 dark:text-slate-50">{value}</a>
      </div>
    </li>
  );
};

const DealerDetails = () => {
  const params = useParams();
  const { id } = params;

  const [activeTab, setActiveTab] = useState("dealerOverview");
  const [loading, setLoading] = useState(false);
  const [printDateRange, setPrintDateRange] = useState(null);
  const [indicatorStyle, setIndicatorStyle] = useState({
    left: 0,
    width: 0,
    opacity: 0,
  });
  const tabListRef = useRef(null);
  const tabRefs = useRef({});

  const dispatch = useDispatch();

  // Measure the active tab's position/width relative to the scrollable
  // tab list so the sliding indicator works even when tabs scroll on mobile.
  const updateIndicator = () => {
    const activeEl = tabRefs.current[activeTab];
    const listEl = tabListRef.current;
    if (!activeEl || !listEl) return;
    setIndicatorStyle({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      opacity: 1,
    });
  };

  useEffect(() => {
    updateIndicator();
  }, [activeTab, loading]);

  useEffect(() => {
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeTab]);

  const [details, setDetails] = useState(null);

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new DealerService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getOne(id);
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  if (loading) return <Loading />;

  const activeCategory =
    categories.find((category) => category.value === activeTab) ||
    categories[0];

  const renderActiveSection = (onPrint) => (
    <>
      {activeTab === "dealerOverview" && (
        <DealerInfoDetails details={details} />
      )}
      {activeTab === "overview" && (
        <OverviewContent
          dealerId={id}
          onPrint={onPrint}
          onDateRangeChange={setPrintDateRange}
        />
      )}
      {activeTab === "purchase_sales" && (
        <DealerSalesContent
          dealerId={id}
          onPrint={onPrint}
          onDateRangeChange={setPrintDateRange}
        />
      )}
      {activeTab === "payment_receipts" && (
        <DealerPaymentContent
          dealerId={id}
          onPrint={onPrint}
          onDateRangeChange={setPrintDateRange}
        />
      )}
      {activeTab === "statement" && (
        <StatementContent
          dealerId={id}
          onPrint={onPrint}
          onDateRangeChange={setPrintDateRange}
        />
      )}
      {activeTab === "detail_transactions" && (
        <DetailTransactions
          dealerId={id}
          onPrint={onPrint}
          onDateRangeChange={setPrintDateRange}
        />
      )}
    </>
  );

  const dealerPrintSummary = (
    <>
      <style>{`
        @media print {
          html,
          body {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
          }
          .dealer-section-isolated-print,
          .dealer-section-isolated-print * { color: #000 !important; }
          .dealer-section-isolated-print [class*="overflow"] { overflow: visible !important; }
          .dealer-section-isolated-print [class*="h-[calc"] { height: auto !important; }
          .dealer-section-isolated-print button,
          .dealer-section-isolated-print input,
          .dealer-section-isolated-print [role="combobox"] { display: none !important; }
          .dealer-print-summary {
            margin-bottom: 8px !important;
            padding: 0 !important;
            border: 1px solid #94a3b8 !important;
          }
          .dealer-print-summary-title {
            margin: 0 !important;
            padding: 5px 8px !important;
            border-bottom: 1px solid #94a3b8;
            background: #e2e8f0 !important;
            font-size: 15px !important;
            line-height: 1.2 !important;
            letter-spacing: 0.05em;
            text-transform: uppercase;
          }
          .dealer-print-summary-title-date {
            font-size: 12px !important;
            font-weight: 600 !important;
            letter-spacing: 0 !important;
            text-align: left;
            text-transform: none;
          }
          .dealer-print-summary-grid {
            margin: 0 !important;
            padding: 6px 8px !important;
            gap: 4px 18px !important;
            font-size: 14px !important;
            line-height: 1.35 !important;
          }
          .dealer-print-summary-grid p { margin: 0 !important; }
          .overview-print-summary {
            margin: 0 0 10px !important;
            font-size: 12px !important;
          }
          .overview-print-summary p { padding: 6px 5px !important; }
          .dealer-overview-transactions { margin-top: 10px !important; }

          /* Keep the Dealer Info tab on one A4 portrait page. The compact
             summary above already contains the hero card's key information. */
          .dealer-info-hero { display: none !important; }
          .dealer-info-details {
            height: auto !important;
            min-height: 0 !important;
            break-after: avoid-page !important;
            page-break-after: avoid !important;
          }
          .dealer-info-panel {
            margin-top: 0 !important;
            border: 1px solid #cbd5e1 !important;
            box-shadow: none !important;
          }
          .dealer-info-title {
            display: none !important;
          }
          .dealer-info-rows {
            display: grid !important;
            grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
            gap: 0 !important;
            padding: 0 !important;
          }
          .dealer-info-row {
            display: contents !important;
          }
          .dealer-info-field {
            min-width: 0;
            gap: 4px !important;
            padding: 5px !important;
            min-height: 21mm;
            align-items: flex-start;
            font-size: 12px !important;
            line-height: 1.25 !important;
            border-bottom: 1px solid #e5e7eb;
            break-inside: avoid;
          }
          .dealer-info-field:nth-child(8n + 1),
          .dealer-info-field:nth-child(8n + 2),
          .dealer-info-field:nth-child(8n + 3),
          .dealer-info-field:nth-child(8n + 4) {
            background: #f8fafc !important;
          }
          .dealer-info-field svg {
            width: 12px !important;
            height: 12px !important;
            flex: none;
          }
          .dealer-info-field p {
            margin: 0 !important;
            overflow-wrap: anywhere;
          }
          .dealer-info-field p:first-child {
            margin-bottom: 4px !important;
            font-size: 9px !important;
            font-weight: 700 !important;
            letter-spacing: 0.02em;
          }
          .dealer-print-signatures { margin-top: 42px !important; }
        }
      `}</style>
      <div className="dealer-print-summary border-black text-black mb-3 border-y py-2">
        <h1 className="dealer-print-summary-title grid grid-cols-3 items-center text-base font-semibold">
          <span className="dealer-print-summary-title-date">
            {activeTab !== "dealerOverview" && printDateRange
              ? `Date: ${printDateRange.start_date || "—"} to ${printDateRange.end_date || "—"} [${printDateRange.filterType ? printDateRange.filterType.charAt(0).toUpperCase() + printDateRange.filterType.slice(1) : "All"}]`
              : ""}
          </span>
          <span className="text-center">
            Dealer Details — {activeCategory.label}
          </span>
          <span aria-hidden="true" />
        </h1>
        <div className="dealer-print-summary-grid mt-2 grid grid-cols-4 gap-x-6 gap-y-1 text-xs">
          <p>
            <strong>Name:</strong> {details?.tradeName || "—"}
          </p>
          <p>
            <strong>Code:</strong> {details?.dealerCode || "—"}
          </p>
          <p>
            <strong>Contact:</strong> {details?.contactPerson || "—"}
          </p>
          <p>
            <strong>Mobile:</strong> {details?.phone || "—"}
          </p>
          <p>
            <strong>Group:</strong> {details?.dealerGroup || "—"}
          </p>
          <p>
            <strong>Zone:</strong> {details?.zone?.zoneName || "—"}
          </p>
          <p className="col-span-2">
            <strong>Address:</strong> {details?.address || "—"}
          </p>
        </div>
      </div>
    </>
  );

  const dealerPrintSignatures = (
    <div className="dealer-print-signatures text-black mt-16 grid break-inside-avoid grid-cols-3 gap-12 px-4 text-center text-xs">
      <div>
        <div className="border-black border-t pt-2">Prepared By</div>
      </div>
      <div>
        <div className="border-black border-t pt-2">Checked By</div>
      </div>
      <div>
        <div className="border-black border-t pt-2">Authorized By</div>
      </div>
    </div>
  );

  return (
    <>
      <div className="flex justify-end px-4 py-2 md:px-0 md:pt-0">
        <Link to="/old-dealer-info/dealers">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md transition-all duration-300 ease-in-out hover:from-primary-600 hover:to-primary-700 dark:from-primary-600 dark:to-primary-700"
          />
        </Link>
      </div>
      <main className="flex flex-col bg-white dark:bg-gray-800 md:flex-row">
        <section className="mx-4 mt-4 h-full w-auto rounded border border-gray-400 bg-slate-200 p-3 dark:border dark:border-blue-700 dark:bg-transparent md:mx-0 md:ml-4 md:w-1/4">
          <div className="flex flex-col items-center gap-3 py-6">
            <div className="flex h-20 w-20 flex-none items-center justify-center rounded-full bg-black-500 p-2">
              <p className="text-3xl font-bold text-white">
                {getInitials(details?.tradeName) || "--"}
              </p>
            </div>
            <div className="space-y-1 text-center">
              <p className="text-lg font-semibold">
                {details?.tradeName || "—"}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {details?.dealerCode || "—"}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {details?.phone || "—"}
              </p>
            </div>
            <p className="text-center text-sm text-gray-600 dark:text-gray-300">
              {[
                details?.upazila?.name,
                details?.district?.name,
                details?.division?.name,
              ]
                .filter(Boolean)
                .join(", ") ||
                details?.address ||
                "—"}
            </p>
            <div className="mt-2 w-full space-y-2 text-sm">
              <div className="flex items-center justify-between rounded border border-gray-300 px-3 py-2 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">
                  Dealer Group
                </span>
                <span className="font-medium">
                  {details?.dealerGroup || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-gray-300 px-3 py-2 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">Zone</span>
                <span className="font-medium">
                  {details?.zone?.zoneName || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-gray-300 px-3 py-2 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">
                  Contact
                </span>
                <span className="font-medium">
                  {details?.contactPerson || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-gray-300 px-3 py-2 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">Status</span>
                <span
                  className={`rounded px-2 py-0.5 text-xs font-medium capitalize ${
                    details?.status === "active"
                      ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                      : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                  }`}
                >
                  {details?.status || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-gray-300 px-3 py-2 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">
                  Opening Balance
                </span>
                <span className="font-medium">
                  {details?.openingBalance ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-gray-300 px-3 py-2 dark:border-gray-600">
                <span className="text-gray-600 dark:text-gray-300">
                  Dueable
                </span>
                <span className="font-medium">
                  {details?.isDueable ? "Yes" : "No"}
                </span>
              </div>
            </div>
            <div className="mt-3 flex w-full flex-col gap-3">
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-gray-600 px-4 py-1.5">
                <div className="flex items-center gap-1">
                  <FaNewspaper size={16} className="flex-none" />
                  <p className="truncate">Journal Entry</p>
                  <FaRegArrowAltCircleRight className="flex-none" />
                </div>
                <p>1</p>
              </div>
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-gray-600 px-4 py-1.5">
                <div className="flex items-center gap-1">
                  <FaFileInvoiceDollar size={16} className="flex-none" />
                  <p className="truncate">Purchase Invoice</p>
                  <FaRegArrowAltCircleRight className="flex-none" />
                </div>
                <p>10</p>
              </div>
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-gray-600 px-4 py-1.5">
                <div className="flex items-center gap-1">
                  <FaFileInvoice size={16} className="flex-none" />
                  <p className="truncate">Sales Invoice</p>
                  <FaRegArrowAltCircleRight className="flex-none" />
                </div>
                <p>3</p>
              </div>
              <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-gray-600 px-4 py-1.5">
                <div className="flex items-center gap-1">
                  <FaFileInvoice size={16} className="flex-none" />
                  <p className="truncate">Sales Return</p>
                  <FaRegArrowAltCircleRight className="flex-none" />
                </div>
                <p>6</p>
              </div>
            </div>
          </div>
        </section>

        <section className="w-auto flex-1 md:w-3/4">
          <div className="w-full p-3 md:pl-6 md:pr-6">
            <div className="relative right-0">
              <ul
                className="no-scrollbar relative flex list-none gap-2 overflow-x-auto rounded-md bg-slate-200 px-1.5 py-1.5 dark:bg-gray-700 md:overflow-visible"
                role="list"
              >
                {categories.map((category) => (
                  <li
                    key={category.value}
                    className="flex-shrink-0 text-center md:flex-1"
                  >
                    <button
                      className={`mb-0 flex w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-md border-0 px-4 py-2.5 text-sm font-medium transition-all duration-300 ease-in-out ${
                        activeTab === category.value
                          ? "bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md dark:from-primary-600 dark:to-primary-700"
                          : "text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                      }`}
                      onClick={() => setActiveTab(category.value)}
                      role="tab"
                      aria-selected={activeTab === category.value}
                    >
                      <span>{category.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {/* Tab Content */}
            <div className="mt-3 overflow-x-auto">
              <SimpleViewPrint
                documentTitle={`${details?.dealerCode || "Dealer"} - ${activeCategory.label}`}
                poweredBy="Sales & Accounts"
                landscape={activeTab !== "dealerOverview"}
                iconClassName="mb-3 h-8 w-8 cursor-pointer text-blue-600 hover:text-green-600"
                view={(printSection) => (
                  <div className="dealer-section-isolated-print">
                    {renderActiveSection(printSection)}
                  </div>
                )}
                sharedView
                hidePrintButton={activeTab !== "dealerOverview"}
                printHeader={dealerPrintSummary}
                printFooter={dealerPrintSignatures}
              />
            </div>
          </div>
        </section>
      </main>
    </>
  );
};

export default DealerDetails;
