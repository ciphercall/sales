import LegacyBankListIndex from "./old/pages/bank-list/BankListIndex.jsx";
import LegacyBankTransferIndex from "./old/pages/bank-transfer/BankTransferIndex.jsx";
import LegacyPaymentReceiveIndex from "./old/pages/pay-receive-info/PaymentReceiveIndex.jsx";
import LegacyExpenedDesertIndex from "./old/pages/expened-desert/ExpenedDesertIndex.jsx";
import LegacyPaymentReceiveReport from "./old/pages/pr-report/PaymentReceiveReport.jsx";
import LegacyExpendDesertReport from "./old/pages/expend-desert-report/ExpendDesertReport.jsx";
import LegacyPaymentPayableIndex from "./old/pages/pay-payable-info/PaymentPayableIndex.jsx";
import LegacyJournalEntryIndex from "./old/pages/journal-entry/JournalEntryIndex.jsx";
import LegacyBankLedgerIndex from "./old/pages/bank-ledger/BankLedgerIndex.jsx";
import LegacyBankClosingBalance from "./old/pages/banks-closing-balance/BankClosingBalance.jsx";
import LegacyAllChartHeadLedgerIndex from "./old/pages/all-chart-ledger/AllChartHeadLedgerIndex.jsx";
import LegacyBalanceSheet from "./old/pages/Account-balance-sheet/index.jsx";
import LegacyAccountTrialBalance from "./old/pages/account-trial-balance/index.jsx";
import LegacyChartOfAccounts from "./old/pages/chart-of-accounts/index.jsx";
import { accountsRoutes } from "@/components/accounts/AccountsNavigation";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";

import ExpenedDesertIndex from "./pages/expened-desert/ExpenedDesertIndex";
import ExpenedDesertForm from "./pages/expened-desert/ExpenedDesertForm";
import LegacyExpenedDesertForm from "./old/pages/expened-desert/ExpenedDesertForm.jsx";
import ExpenedDesertUpdate from "./pages/expened-desert/ExpenedDesertUpdate";
import LegacyExpenedDesertUpdate from "./old/pages/expened-desert/ExpenedDesertUpdate.jsx";
import ExpenedDesertDetails from "./pages/expened-desert/ExpenedDesertDetails";
import LegacyExpenedDesertDetails from "./old/pages/expened-desert/ExpenedDesertDetails.jsx";
import PrintExpenedDesert from "./pages/expened-desert/PrintExpenedDesert";
import LegacyPrintExpenedDesert from "./old/pages/expened-desert/PrintExpenedDesert.jsx";
import PrintExpenedDesertDetails from "./pages/expened-desert/PrintExpenedDesertDetails";
import LegacyPrintExpenedDesertDetails from "./old/pages/expened-desert/PrintExpenedDesertDetails.jsx";
import ExpenedDesertAccess from "./pages/expened-desert/ExpenedDesertAccess";
import LegacyExpenedDesertAccess from "./old/pages/expened-desert/ExpenedDesertAccess.jsx";
import React, { lazy, Suspense, useEffect } from "react"; // Add useEffect here
const SuspenseIssueIndex = lazy(
  () => import("./pages/suspense-issues/SuspenseIssueIndex"),
);
const SuspenseIssueForm = lazy(
  () => import("./pages/suspense-issues/SuspenseIssueForm"),
);
const SuspenseIssueDetails = lazy(
  () => import("./pages/suspense-issues/SuspenseIssueDetails"),
);
const SettlementLayout = lazy(
  () => import("@/pages/suspense-expense-settlement/SettlementLayout.jsx"),
);
const SettlementIndex = lazy(
  () => import("@/pages/suspense-expense-settlement/SettlementIndex.jsx"),
);
const SettlementForm = lazy(
  () => import("@/pages/suspense-expense-settlement/SettlementForm.jsx"),
);
const SettlementView = lazy(
  () => import("@/pages/suspense-expense-settlement/SettlementView.jsx"),
);

// home pages  & dashboard
//import Dashboard from "./pages/dashboard";
const Dashboard = lazy(() => import("./pages/dashboard"));
const Ecommerce = lazy(() => import("./pages/dashboard/ecommerce"));
const CrmPage = lazy(() => import("./pages/dashboard/crm"));
const ProjectPage = lazy(() => import("./pages/dashboard/project"));
const BankingPage = lazy(() => import("./pages/dashboard/banking"));

const Login = lazy(() => import("./pages/auth/login"));
const Login2 = lazy(() => import("./pages/auth/login2"));
const Login3 = lazy(() => import("./pages/auth/login3"));
const Register = lazy(() => import("./pages/auth/register"));
const Register2 = lazy(() => import("./pages/auth/register2"));
const Register3 = lazy(() => import("./pages/auth/register3"));
const ForgotPass = lazy(() => import("./pages/auth/forgot-password"));
const ForgotPass2 = lazy(() => import("./pages/auth/forgot-password2"));
const ForgotPass3 = lazy(() => import("./pages/auth/forgot-password3"));
const LockScreen = lazy(() => import("./pages/auth/lock-screen"));
const LockScreen2 = lazy(() => import("./pages/auth/lock-screen2"));
const LockScreen3 = lazy(() => import("./pages/auth/lock-screen3"));
const Error = lazy(() => import("./pages/404"));

// Employees page
const EmployeesIndex = lazy(() => import("./pages/employees/EmployeesIndex"));

import Layout from "./layout/Layout";
import AuthLayout from "./layout/AuthLayout";

// components pages
const Button = lazy(() => import("./pages/components/button"));
const Dropdown = lazy(() => import("./pages/components/dropdown"));
const Badges = lazy(() => import("./pages/components/badges"));
const Colors = lazy(() => import("./pages/components/colors"));
const Typography = lazy(() => import("./pages/components/typography"));
const Alert = lazy(() => import("./pages/components/alert"));
const Progressbar = lazy(() => import("./pages/components/progress-bar"));
const Card = lazy(() => import("./pages/components/card"));
const Image = lazy(() => import("./pages/components/image"));
const Placeholder = lazy(() => import("./pages/components/placeholder"));
const Tooltip = lazy(() => import("./pages/components/tooltip-popover"));
const Modal = lazy(() => import("./pages/components/modal"));
const Carousel = lazy(() => import("./pages/components/carousel"));
const Pagination = lazy(() => import("./pages/components/pagination"));
const TabsAc = lazy(() => import("./pages/components/tab-accordion"));
const Video = lazy(() => import("./pages/components/video"));

// forms components
const InputPage = lazy(() => import("./pages/forms/input"));
const TextareaPage = lazy(() => import("./pages/forms/textarea"));
const CheckboxPage = lazy(() => import("./pages/forms/checkbox"));
const RadioPage = lazy(() => import("./pages/forms/radio-button"));
const SwitchPage = lazy(() => import("./pages/forms/switch"));
const InputGroupPage = lazy(() => import("./pages/forms/input-group"));
const InputlayoutPage = lazy(() => import("./pages/forms/input-layout"));
const InputMask = lazy(() => import("./pages/forms/input-mask"));
const FormValidation = lazy(() => import("./pages/forms/form-validation"));
const FileInput = lazy(() => import("./pages/forms/file-input"));
const FormRepeater = lazy(() => import("./pages/forms/form-repeater"));
const FormWizard = lazy(() => import("./pages/forms/form-wizard"));
const SelectPage = lazy(() => import("./pages/forms/select"));
const Flatpicker = lazy(() => import("./pages/forms/date-time-picker"));

// chart page
const AppexChartPage = lazy(() => import("./pages/chart/appex-chart"));
const ChartJs = lazy(() => import("./pages/chart/chartjs"));
const Recharts = lazy(() => import("./pages/chart/recharts"));

// map page
const MapPage = lazy(() => import("./pages/map"));

// table pages
const BasicTablePage = lazy(() => import("./pages/table/table-basic"));
const TanstackTable = lazy(() => import("./pages/table/react-table"));

// utility pages
const InvoicePage = lazy(() => import("./pages/utility/invoice"));
const InvoiceAddPage = lazy(() => import("./pages/utility/invoice-add"));
const InvoicePreviewPage = lazy(
  () => import("./pages/utility/invoice-preview"),
);
const InvoiceEditPage = lazy(() => import("./pages/utility/invoice-edit"));
const PricingPage = lazy(() => import("./pages/utility/pricing"));
const BlankPage = lazy(() => import("./pages/utility/blank-page"));
const ComingSoonPage = lazy(() => import("./pages/utility/coming-soon"));
const UnderConstructionPage = lazy(
  () => import("./pages/utility/under-construction"),
);
const BlogPage = lazy(() => import("./pages/utility/blog"));
const BlogDetailsPage = lazy(() => import("./pages/utility/blog/blog-details"));
const FaqPage = lazy(() => import("./pages/utility/faq"));
const Settings = lazy(() => import("./pages/utility/settings"));
const Profile = lazy(() => import("./pages/utility/profile"));
const IconPage = lazy(() => import("./pages/icons"));
const NotificationPage = lazy(() => import("./pages/utility/notifications"));
const ChangelogPage = lazy(() => import("./pages/changelog"));

// widget pages
const BasicWidget = lazy(() => import("./pages/widget/basic-widget"));
const StatisticWidget = lazy(() => import("./pages/widget/statistic-widget"));

// app page
const TodoPage = lazy(() => import("./pages/app/todo"));
const EmailPage = lazy(() => import("./pages/app/email"));
const ChatPage = lazy(() => import("./pages/app/chat"));
const ProjectPostPage = lazy(() => import("./pages/app/projects"));
const ProjectDetailsPage = lazy(
  () => import("./pages/app/projects/project-details"),
);

const KanbanPage = lazy(() => import("./pages/app/kanban"));
const CalenderPage = lazy(() => import("./pages/app/calendar"));

//Ecommerce-Pages

const EcommercePage = lazy(() => import("./pages/ecommerce"));

import Loading from "@/components/Loading";
import { ProductDetails } from "./pages/ecommerce/productDetails";
import Cart from "./pages/ecommerce/cart";
import Wishlist from "./pages/ecommerce/wish-list";
import Orders from "./pages/ecommerce/orders";
import OrderDetails from "./pages/ecommerce/orderDetails";
import Checkout from "./pages/ecommerce/checkout";
import EditProduct from "./pages/ecommerce/edit-product";
import Customers from "./pages/ecommerce/customers";
import Sellers from "./pages/ecommerce/sellers";
import AddProduct from "./pages/ecommerce/add-product";
import InvoiceEPage from "./pages/ecommerce/invoice-ecompage";
import CompanyIndex from "./pages/companies/CompanyIndex";
import SMSIndex from "./pages/sms/SMSIndex";
import SectorIndex from "./pages/sectors/SectorIndex";
import ShiftsIndex from "./pages/shifts/ShiftsIndex";
import DepartmentIndex from "./pages/departments/DepartmentIndex";
import DesignationIndex from "./pages/designation/DesignationIndex";
import QuantityTypeIndex from "./pages/quantity-type/QuantityTypeIndex";
import HrSettingIndex from "./pages/hrsetting/HrSettingIndex";
import PrintLayout from "./layout/PrintLayout";
import EmployeeForm from "./pages/employees/EmployeeForm";
import EmployeeUpdate from "./pages/employees/EmployeeUpdate";
import PrintEmployees from "./pages/employees/PrintEmployees";
import EmployeeDetails from "./pages/employees/EmployeeDetails";
import PrintEmpDetails from "./pages/employees/PrintEmpDetails";
import UsersIndex from "./pages/users/UsersIndex";
import UserDetails from "./pages/users/UserDetails";
import PermissionsIndex from "./pages/permissions/PermissionsIndex";
import SettlementPermission from "./pages/suspense-expense-settlement/SettlementPermission";
import settlementPermissions from "./constant/permissions";
import Roles from "./pages/roles/RolesIndex";
import RoleDetails from "./pages/roles/RoleDetails";
import RoleUpdate from "./pages/roles/RoleUpdate";
import CreateRole from "./pages/roles/CreateRole";
import CreateUser from "./pages/users/CreateUser";
import UpdateUser from "./pages/users/UpdateUser";
import PrintUser from "./pages/users/PrintUser";

import UserActivityIndex from "./pages/user-activity/UserActivityIndex";
import PrintUserActivity from "./pages/user-activity/PrintUserActivity";
import LogActivityIndex from "./pages/log-activity/LogActivityIndex";
import PrintLogActivity from "./pages/log-activity/PrintLogActivity";
import LegacyDealerIndex from "./old/pages/dealers/DealerIndex.jsx";
import LegacyDealerForm from "./old/pages/dealers/DealerForm.jsx";
import LegacyDealerUpdate from "./old/pages/dealers/DealerUpdate.jsx";
import LegacyDealerDetails from "./old/pages/dealers/DealerDetails.jsx";
import LegacyPrintDealers from "./old/pages/dealers/PrintDealers.jsx";
import LegacyPrintDealerDetails from "./old/pages/dealers/PrintDealerDetails.jsx";
import LegacyZoneIndex from "./old/pages/zone/ZoneIndex.jsx";
import LegacyPrintZone from "./old/pages/zone/PrintZone.jsx";
import DealerIndex from "./pages/dealers/DealerIndex";
import PrintDealers from "./pages/dealers/PrintDealers";
import DealerForm from "./pages/dealers/DealerForm";
import DealerUpdate from "./pages/dealers/DealerUpdate";
import DealerDetails from "./pages/dealers/DealerDetails";
import PrintDealerDetails from "./pages/dealers/PrintDealerDetails";

import ProductIndex from "./pages/products/ProductIndex";
import ProductForm from "./pages/products/ProductForm";
import ProductUpdate from "./pages/products/ProductUpdate";
import ProductDetail from "./pages/products/ProductDetail";
import PrintProducts from "./pages/products/PrintProducts";
// import PrintProductDetails from "./pages/products/PrintProductDetails";
import CategoryIndex from "./pages/categories/CategoryIndex";
import SubCategoryIndex from "./pages/sub-categories/SubCategoryIndex";
import ChildCategoryIndex from "./pages/child-categories/ChildCategoryIndex";
import UnitIndex from "./pages/units/UnitIndex";
import BankListIndex from "./pages/bank-list/BankListIndex";
import PrintBankList from "./pages/bank-list/PrintBankList";
import LegacyPrintBankList from "./old/pages/bank-list/PrintBankList.jsx";
import PaymentTypeIndex from "./pages/payment-type/PaymentTypeIndex";
import LegacyDailyPriceIndex from "./old/pages/daily-price/DailyPriceIndex.jsx";
import LegacyDailyPriceForm from "./old/pages/daily-price/DailyPriceForm.jsx";
import LegacyPrintDailyPrice from "./old/pages/daily-price/PrintDailyPrice.jsx";
import LegacyDailyPriceHistoryIndex from "./old/pages/daily-price-history/DailyPriceHistoryIndex.jsx";
import LegacyPrintDailyPriceHistory from "./old/pages/daily-price-history/PrintDailyPriceHistory.jsx";
import DailyPriceIndex from "./pages/daily-price/DailyPriceIndex";
import DailyPriceForm from "./pages/daily-price/DailyPriceForm";
import PrintDailyPrice from "./pages/daily-price/PrintDailyPrice";
// import PrintDailyPriceDetails from './pages/daily-price/PrintDailyPriceDetails';
import SalesOrderIndex from "./pages/sales-order/SalesOrderIndex";
import LegacySalesOrderIndex from "./old/pages/sales-order/SalesOrderIndex.jsx";
import PrintOrder from "./pages/sales-order/PrintOrder";
import LegacyPrintOrder from "./old/pages/sales-order/PrintOrder.jsx";
import SalesOrderForm from "./pages/sales-order/SalesOrderForm";
import LegacySalesOrderForm from "./old/pages/sales-order/SalesOrderForm.jsx";
import NewPOS from "./pages/sales-order/NewPOS";
import LegacyNewPOS from "./old/pages/sales-order/NewPOS.jsx";
import SalesOrderDelivery from "./pages/sales-order/SalesOrderDeliveryManagement";
import LegacySalesOrderDelivery from "./old/pages/sales-order/SalesOrderDeliveryManagement.jsx";
import SalesOrderDetails from "./pages/sales-order/SalesOrderDetails";
import LegacySalesOrderDetails from "./old/pages/sales-order/SalesOrderDetails.jsx";
import PrintOrderDetails from "./pages/sales-order/PrintOrderDetails";
import LegacyPrintOrderDetails from "./old/pages/sales-order/PrintOrderDetails.jsx";
import SalesOrderUpdate from "./pages/sales-order/SalesOrderUpdate";
import LegacySalesOrderUpdate from "./old/pages/sales-order/SalesOrderUpdate.jsx";
import SalesDraftIndex from "./pages/sales-draft/SalesDraftIndex";
import LegacySalesDraftIndex from "./old/pages/sales-draft/SalesDraftIndex.jsx";
import SalesBookingIndex from "./pages/sales-booking/SalesBookingIndex";
import LegacySalesBookingIndex from "./old/pages/sales-booking/SalesBookingIndex.jsx";
import SalesBookingForm from "./pages/sales-booking/SalesBookingForm";
import LegacySalesBookingForm from "./old/pages/sales-booking/SalesBookingForm.jsx";
import SalesBookingUpdate from "./pages/sales-booking/SalesBookingUpdate";
import LegacySalesBookingUpdate from "./old/pages/sales-booking/SalesBookingUpdate.jsx";
import SalesBookingDetails from "./pages/sales-booking/SalesBookingDetails";
import LegacySalesBookingDetails from "./old/pages/sales-booking/SalesBookingDetails.jsx";
import PrintBooking from "./pages/sales-booking/PrintBooking";
import LegacyPrintBooking from "./old/pages/sales-booking/PrintBooking.jsx";
import PrintBookingDetails from "./pages/sales-booking/PrintBookingDetails";
import LegacyPrintBookingDetails from "./old/pages/sales-booking/PrintBookingDetails.jsx";
import SalesReturnIndex from "./pages/sales-return/SalesReturnIndex";
import LegacySalesReturnIndex from "./old/pages/sales-return/SalesReturnIndex.jsx";
import SalesReturnForm from "./pages/sales-return/SalesReturnForm";
import LegacySalesReturnForm from "./old/pages/sales-return/SalesReturnForm.jsx";
import SalesReturnUpdate from "./pages/sales-return/SalesReturnUpdate";
import LegacySalesReturnUpdate from "./old/pages/sales-return/SalesReturnUpdate.jsx";
import SalesReturnDetails from "./pages/sales-return/SalesReturnDetails";
import LegacySalesReturnDetails from "./old/pages/sales-return/SalesReturnDetails.jsx";
import PrintSalesReturn from "./pages/sales-return/PrintSalesReturn";
import LegacyPrintSalesReturn from "./old/pages/sales-return/PrintSalesReturn.jsx";
import PrintSalesReturnDetails from "./pages/sales-return/PrintSalesReturnDetails";
import LegacyPrintSalesReturnDetails from "./old/pages/sales-return/PrintSalesReturnDetails.jsx";

import ZoneIndex from "./pages/zone/ZoneIndex";
import PrintZone from "./pages/zone/PrintZone";
import DiscountLedgerIndex from "./pages/discount-ledger/DiscountLedgerIndex";
import LegacyDiscountLedgerIndex from "./old/pages/discount-ledger/DiscountLedgerIndex.jsx";
import PrintDiscountLedger from "./pages/discount-ledger/PrintDiscountLedger";
import LegacyPrintDiscountLedger from "./old/pages/discount-ledger/PrintDiscountLedger.jsx";
import DailyPriceHistoryIndex from "./pages/daily-price-history/DailyPriceHistoryIndex";
import PrintDailyPriceHistory from "./pages/daily-price-history/PrintDailyPriceHistory";
import FarmEggProductionIndex from "./pages/farm-production/FarmEggProductionIndex";
import LegacyFarmEggProductionIndex from "./old/pages/farm-production/FarmEggProductionIndex.jsx";
import PrintFarmEggProduction from "./pages/farm-production/PrintFarmEggProduction";
import LegacyPrintFarmEggProduction from "./old/pages/farm-production/PrintFarmEggProduction.jsx";
import FarmEggProductionForm from "./pages/farm-production/FarmEggProductionForm";
import LegacyFarmEggProductionForm from "./old/pages/farm-production/FarmEggProductionForm.jsx";
import FarmEggProductionUpdate from "./pages/farm-production/FarmEggProductionUpdate";
import LegacyFarmEggProductionUpdate from "./old/pages/farm-production/FarmEggProductionUpdate.jsx";
import EpLedgerIndex from "./pages/ep-ledger/EpLedgerIndex";
import LegacyEpLedgerIndex from "./old/pages/ep-ledger/EpLedgerIndex.jsx";
import PrintEpLedger from "./pages/ep-ledger/PrintEpLedger";
import LegacyPrintEpLedger from "./old/pages/ep-ledger/PrintEpLedger.jsx";
import EggTransferIndex from "./pages/egg-transfer/EggTransferIndex";
import LegacyEggTransferIndex from "./old/pages/egg-transfer/EggTransferIndex.jsx";
import PrintEggTransfer from "./pages/egg-transfer/PrintEggTransfer";
import LegacyPrintEggTransfer from "./old/pages/egg-transfer/PrintEggTransfer.jsx";
import EggTransferForm from "./pages/egg-transfer/EggTransferForm";
import LegacyEggTransferForm from "./old/pages/egg-transfer/EggTransferForm.jsx";
import EggTransferUpdate from "./pages/egg-transfer/EggTransferUpdate";
import LegacyEggTransferUpdate from "./old/pages/egg-transfer/EggTransferUpdate.jsx";
import EggTransferDetails from "./pages/egg-transfer/EggTransferDetails";
import LegacyEggTransferDetails from "./old/pages/egg-transfer/EggTransferDetails.jsx";
import PrintEggTransferDetails from "./pages/egg-transfer/PrintEggTransferDetails";
import LegacyPrintEggTransferDetails from "./old/pages/egg-transfer/PrintEggTransferDetails.jsx";
import SalesOrderInvoice from "./pages/sales-order/SalesOrderInvoice";
import LegacySalesOrderInvoice from "./old/pages/sales-order/SalesOrderInvoice.jsx"; //change again
import EggReceiveIndex from "./pages/egg-receive/EggReceiveIndex";
import LegacyEggReceiveIndex from "./old/pages/egg-receive/EggReceiveIndex.jsx";
import PrintEggReceive from "./pages/egg-receive/PrintEggReceive";
import LegacyPrintEggReceive from "./old/pages/egg-receive/PrintEggReceive.jsx";
import EggReceiveForm from "./pages/egg-receive/EggReceiveForm";
import LegacyEggReceiveForm from "./old/pages/egg-receive/EggReceiveForm.jsx";
import EggReceiveUpdate from "./pages/egg-receive/EggReceiveUpdate";
import LegacyEggReceiveUpdate from "./old/pages/egg-receive/EggReceiveUpdate.jsx";
import EggReceiveDetails from "./pages/egg-receive/EggReceiveDetails";
import LegacyEggReceiveDetails from "./old/pages/egg-receive/EggReceiveDetails.jsx";
import PrintEggReceiveDetails from "./pages/egg-receive/PrintEggReceiveDetails";
import LegacyPrintEggReceiveDetails from "./old/pages/egg-receive/PrintEggReceiveDetails.jsx";
import AuthService from "./services/AuthService"; // Import AuthService
import StockAdjustmentForm from "./pages/stock-adjustment/StockAdjustmentForm";
import LegacyStockAdjustmentForm from "./old/pages/stock-adjustment/StockAdjustmentForm.jsx";
import StockAdjustmentIndex from "./pages/stock-adjustment/StockAdjustmentIndex";
import LegacyStockAdjustmentIndex from "./old/pages/stock-adjustment/StockAdjustmentIndex.jsx";
import PrintStockAdjustment from "./pages/stock-adjustment/PrintStockAdjustment";
import LegacyPrintStockAdjustment from "./old/pages/stock-adjustment/PrintStockAdjustment.jsx";
import StockAdjustmentDetails from "./pages/stock-adjustment/StockAdjustmentDetails";
import LegacyStockAdjustmentDetails from "./old/pages/stock-adjustment/StockAdjustmentDetails.jsx";
import PrintAdjustmentDetails from "./pages/stock-adjustment/PrintAdjustmentDetails";
import LegacyPrintAdjustmentDetails from "./old/pages/stock-adjustment/PrintAdjustmentDetails.jsx";
import StockAdjustmentUpdate from "./pages/stock-adjustment/StockAdjustmentUpdate";
import LegacyStockAdjustmentUpdate from "./old/pages/stock-adjustment/StockAdjustmentUpdate.jsx";
import EggStockIndex from "./pages/egg-stock/EggStockIndex";
import LegacyEggStockIndex from "./old/pages/egg-stock/EggStockIndex.jsx";
import PrintEggStock from "./pages/egg-stock/PrintEggStock";
import LegacyPrintEggStock from "./old/pages/egg-stock/PrintEggStock.jsx";

import EggTenderIndex from "./pages/egg-tenders/EggTenderIndex";
import EggTenderForm from "./pages/egg-tenders/EggTenderForm";
import EggTenderBids from "./pages/egg-tenders/EggTenderBids";
import PrintEggTenderBids from "./pages/egg-tenders/PrintEggTenderBids";
import EggBidIndex from "./pages/egg-bids/EggBidIndex";
import EggMessageIndex from "./pages/egg-messages/EggMessageIndex";
import EggSmsHistoryIndex from "./pages/egg-messages/EggSmsHistoryIndex";

import CompanyLedgerIndex from "./pages/com-ledger/CompanyLedgerIndex";
import LegacyCompanyLedgerIndex from "./old/pages/com-ledger/CompanyLedgerIndex.jsx";
import DealerLedgerIndex from "./pages/del-ledger/DealerLedgerIndex";
import LegacyDealerLedgerIndex from "./old/pages/del-ledger/DealerLedgerIndex.jsx";
import PrintCompanyLedger from "./pages/com-ledger/PrintCompanyLedger";
import LegacyPrintCompanyLedger from "./old/pages/com-ledger/PrintCompanyLedger.jsx";
import PrintDealerLedger from "./pages/del-ledger/PrintDealerLedger";
import LegacyPrintDealerLedger from "./old/pages/del-ledger/PrintDealerLedger.jsx";
import AllChartHeadLedgerIndex from "./pages/all-chart-ledger/AllChartHeadLedgerIndex";
import PrintChartHeadLedger from "./pages/all-chart-ledger/PrintChartHeadLedger";
import LegacyPrintChartHeadLedger from "./old/pages/all-chart-ledger/PrintChartHeadLedger.jsx";
import BankLedgerIndex from "./pages/bank-ledger/BankLedgerIndex";
import PrintBankLedger from "./pages/bank-ledger/PrintBankLedger";
import LegacyPrintBankLedger from "./old/pages/bank-ledger/PrintBankLedger.jsx";
import BankTransferIndex from "./pages/bank-transfer/BankTransferIndex";
import BankTransferForm from "./pages/bank-transfer/BankTransferForm";
import LegacyBankTransferForm from "./old/pages/bank-transfer/BankTransferForm.jsx";
import BankTransferUpdate from "./pages/bank-transfer/BankTransferUpdate";
import LegacyBankTransferUpdate from "./old/pages/bank-transfer/BankTransferUpdate.jsx";
import PrintBankTransfer from "./pages/bank-transfer/PrintBankTransfer";
import LegacyPrintBankTransfer from "./old/pages/bank-transfer/PrintBankTransfer.jsx";
import JournalEntryIndex from "./pages/journal-entry/JournalEntryIndex";
import PrintJournalEntry from "./pages/journal-entry/PrintJournalEntry";
import LegacyPrintJournalEntry from "./old/pages/journal-entry/PrintJournalEntry.jsx";
import JournalEntryForm from "./pages/journal-entry/JournalEntryForm";
import LegacyJournalEntryForm from "./old/pages/journal-entry/JournalEntryForm.jsx";
import JournalEntryUpdate from "./pages/journal-entry/JournalEntryUpdate";
import LegacyJournalEntryUpdate from "./old/pages/journal-entry/JournalEntryUpdate.jsx";
import JournalEntryDetails from "./pages/journal-entry/JournalEntryDetails";
import LegacyJournalEntryDetails from "./old/pages/journal-entry/JournalEntryDetails.jsx";
import PrintJournalEntryDetails from "./pages/journal-entry/PrintJournalEntryDetails";
import LegacyPrintJournalEntryDetails from "./old/pages/journal-entry/PrintJournalEntryDetails.jsx";

import PaymentReceiveIndex from "./pages/pay-receive-info/PaymentReceiveIndex";
import OldPaymentReceiveIndex from "./pages/old-pr-infos/OldPaymentReceiveIndex";
import PaymentReceiveUpdate from "./pages/pay-receive-info/PaymentReceiveUpdate";
import LegacyPaymentReceiveUpdate from "./old/pages/pay-receive-info/PaymentReceiveUpdate.jsx";
import PrintPaymentReceive from "./pages/pay-receive-info/PrintPaymentReceive";
import LegacyPrintPaymentReceive from "./old/pages/pay-receive-info/PrintPaymentReceive.jsx";
import PaymentReceiveForm from "./pages/pay-receive-info/PaymentReceiveForm";
import LegacyPaymentReceiveForm from "./old/pages/pay-receive-info/PaymentReceiveForm.jsx";
import PaymentReceiveDetails from "./pages/pay-receive-info/PaymentReceiveDetails";
import LegacyPaymentReceiveDetails from "./old/pages/pay-receive-info/PaymentReceiveDetails.jsx";
import PrintPaymentReceiveDetails from "./pages/pay-receive-info/PrintPaymentReceiveDetails";
import LegacyPrintPaymentReceiveDetails from "./old/pages/pay-receive-info/PrintPaymentReceiveDetails.jsx";
import AccountClassIndex from "./pages/acc-class/AccountClassIndex";
import AccountGroupIndex from "./pages/acc-group/AccountGroupIndex";
import AccountSubGroupIndex from "./pages/acc-sub-group/AccountSubGroupIndex";
import AccountLedgerNameIndex from "./pages/acc-ledger/AccountLedgerNameIndex";
import PrintAccountLedgerName from "./pages/acc-ledger/PrintAccountLedgerName";
import PaymentPayableIndex from "./pages/pay-payable-info/PaymentPayableIndex";
import PrintPayablePayment from "./pages/pay-payable-info/PrintPayablePayment";
import LegacyPrintPayablePayment from "./old/pages/pay-payable-info/PrintPayablePayment.jsx";
import PaymentPayableForm from "./pages/pay-payable-info/PaymentPayableForm";
import LegacyPaymentPayableForm from "./old/pages/pay-payable-info/PaymentPayableForm.jsx";
import PaymentPayableUpdate from "./pages/pay-payable-info/PaymentPayableUpdate";
import LegacyPaymentPayableUpdate from "./old/pages/pay-payable-info/PaymentPayableUpdate.jsx";
import PaymentPayableDetails from "./pages/pay-payable-info/PaymentPayableDetails";
import LegacyPaymentPayableDetails from "./old/pages/pay-payable-info/PaymentPayableDetails.jsx";
import PrintPaymentPayableDetails from "./pages/pay-payable-info/PrintPaymentPayableDetails";
import LegacyPrintPaymentPayableDetails from "./old/pages/pay-payable-info/PrintPaymentPayableDetails.jsx";

import FlockIndex from "./pages/flock/FlockIndex";
import EggTransferChallan from "./pages/egg-transfer/EggTransferChallan";
import LegacyEggTransferChallan from "./old/pages/egg-transfer/EggTransferChallan.jsx";

import DealerClosingBalance from "./pages/del-closing-balance/DealerClosingBalance";
import LegacyDealerClosingBalance from "./old/pages/del-closing-balance/DealerClosingBalance.jsx";
import PrintDealerClosingBalance from "./pages/del-closing-balance/PrintDealerClosingBalance";
import LegacyPrintDealerClosingBalance from "./old/pages/del-closing-balance/PrintDealerClosingBalance.jsx";
//Feed sales
import FeedProductionIndex from "./pages/feed-production/FeedProductionIndex";
import FeedProductionForm from "./pages/feed-production/FeedProductionForm";
import FeedProductionUpdate from "./pages/feed-production/FeedProductionUpdate";
import PrintFeedProduction from "./pages/feed-production/PrintFeedProduction";
import FeedTransferIndex from "./pages/feed-transfer/FeedTransferIndex";
import FeedTransferForm from "./pages/feed-transfer/FeedTransferForm";
import FeedTransferDetails from "./pages/feed-transfer/FeedTransferDetails";
import FeedTransferUpdate from "./pages/feed-transfer/FeedTransferUpdate";
import PrintFeedTransfer from "./pages/feed-transfer/PrintFeedTransfer";
import PrintFeedTransferDetails from "./pages/feed-transfer/PrintFeedTransferDetails";
import FeedTransferChallan from "./pages/feed-transfer/FeedTransferChallan";
import FeedReceiveIndex from "./pages/feed-receive/FeedReceiveIndex";
import PrintFeedReceive from "./pages/feed-receive/PrintFeedReceive";
import FeedReceiveForm from "./pages/feed-receive/FeedReceiveForm";
import FeedReceiveUpdate from "./pages/feed-receive/FeedReceiveUpdate";
import FeedReceiveDetails from "./pages/feed-receive/FeedReceiveDetails";
import PrintFeedReceiveDetails from "./pages/feed-receive/PrintFeedReceiveDetails";
import FeedStockIndex from "./pages/feed-stock/FeedStockIndex";
import PrintFeedStock from "./pages/feed-stock/PrintFeedStock";
import FpLedgerIndex from "./pages/feed-production-ledger/FpLedgerIndex";
import PrintFpLedger from "./pages/feed-production-ledger/PrintFpLedger";
import FeedStockAdjustmentIndex from "./pages/feed-stock-adjustment/FeedStockAdjustmentIndex";
import PrintFeedStockAdjustment from "./pages/feed-stock-adjustment/PrintFeedStockAdjustment";
import FeedStockAdjustmentForm from "./pages/feed-stock-adjustment/FeedStockAdjustmentForm";
import FeedStockAdjustmentUpdate from "./pages/feed-stock-adjustment/FeedStockAdjustmentUpdate";
import FeedStockAdjustmentDetails from "./pages/feed-stock-adjustment/FeedStockAdjustmentDetails";
import PrintFeedAdjustmentDetails from "./pages/feed-stock-adjustment/PrintFeedAdjustmentDetails";
import FeedCommissionIndex from "./pages/feed-commission/FeedCommissionIndex";
import LegacyFeedCommissionIndex from "./old/pages/feed-commission/FeedCommissionIndex.jsx";
import PrintFeedCommission from "./pages/feed-commission/PrintFeedCommission";
import LegacyPrintFeedCommission from "./old/pages/feed-commission/PrintFeedCommission.jsx";
import FeedCommissionForm from "./pages/feed-commission/FeedCommissionForm";
import LegacyFeedCommissionForm from "./old/pages/feed-commission/FeedCommissionForm.jsx";
import FeedCommissionDetails from "./pages/feed-commission/FeedCommissionDetails";
import LegacyFeedCommissionDetails from "./old/pages/feed-commission/FeedCommissionDetails.jsx";
import PrintFeedCommissionDetails from "./pages/feed-commission/PrintFeedCommissionDetails";
import LegacyPrintFeedCommissionDetails from "./old/pages/feed-commission/PrintFeedCommissionDetails.jsx";
import FeedSalesReturnIndex from "./pages/feed-sales-return/FeedSalesReturnIndex";
import LegacyFeedSalesReturnIndex from "./old/pages/feed-sales-return/FeedSalesReturnIndex.jsx";
import PrintFeedSalesReturn from "./pages/feed-sales-return/PrintFeedSalesReturn";
import LegacyPrintFeedSalesReturn from "./old/pages/feed-sales-return/PrintFeedSalesReturn.jsx";
import FeedSalesReturnForm from "./pages/feed-sales-return/FeedSalesReturnForm";
import LegacyFeedSalesReturnForm from "./old/pages/feed-sales-return/FeedSalesReturnForm.jsx";
import FeedSalesReturnUpdate from "./pages/feed-sales-return/FeedSalesReturnUpdate";
import LegacyFeedSalesReturnUpdate from "./old/pages/feed-sales-return/FeedSalesReturnUpdate.jsx";
import FeedSalesReturnDetails from "./pages/feed-sales-return/FeedSalesReturnDetails";
import LegacyFeedSalesReturnDetails from "./old/pages/feed-sales-return/FeedSalesReturnDetails.jsx";
import PrintFeedSalesReturnDetails from "./pages/feed-sales-return/PrintFeedSalesReturnDetails";
import LegacyPrintFeedSalesReturnDetails from "./old/pages/feed-sales-return/PrintFeedSalesReturnDetails.jsx";
import FeedBookingIndex from "./pages/feed-booking/FeedBookingIndex";
import LegacyFeedBookingIndex from "./old/pages/feed-booking/FeedBookingIndex.jsx";
import PrintFeedBooking from "./pages/feed-booking/PrintFeedBooking";
import LegacyPrintFeedBooking from "./old/pages/feed-booking/PrintFeedBooking.jsx";
import FeedBookingForm from "./pages/feed-booking/FeedBookingForm";
import LegacyFeedBookingForm from "./old/pages/feed-booking/FeedBookingForm.jsx";
import FeedBookingUpdate from "./pages/feed-booking/FeedBookingUpdate";
import LegacyFeedBookingUpdate from "./old/pages/feed-booking/FeedBookingUpdate.jsx";
import FeedBookingDetails from "./pages/feed-booking/FeedBookingDetails";
import LegacyFeedBookingDetails from "./old/pages/feed-booking/FeedBookingDetails.jsx";
import PrintFeedBookingDetails from "./pages/feed-booking/PrintFeedBookingDetails";
import LegacyPrintFeedBookingDetails from "./old/pages/feed-booking/PrintFeedBookingDetails.jsx";
import FeedCommissionUpdate from "./pages/feed-commission/FeedCommissionUpdate";
import LegacyFeedCommissionUpdate from "./old/pages/feed-commission/FeedCommissionUpdate.jsx";
import FeedDraftIndex from "./pages/feed-draft/FeedDraftIndex";
import LegacyFeedDraftIndex from "./old/pages/feed-draft/FeedDraftIndex.jsx";
import FeedOrderIndex from "./pages/feed-order/FeedOrderIndex";
import LegacyFeedOrderIndex from "./old/pages/feed-order/FeedOrderIndex.jsx";
import FeedOrderForm from "./pages/feed-order/FeedOrderForm";
import LegacyFeedOrderForm from "./old/pages/feed-order/FeedOrderForm.jsx";
import FeedOrderUpdate from "./pages/feed-order/FeedOrderUpdate";
import LegacyFeedOrderUpdate from "./old/pages/feed-order/FeedOrderUpdate.jsx";
import FeedOrderDetails from "./pages/feed-order/FeedOrderDetails";
import LegacyFeedOrderDetails from "./old/pages/feed-order/FeedOrderDetails.jsx";
import PrintFeedOrder from "./pages/feed-order/PrintFeedOrder";
import LegacyPrintFeedOrder from "./old/pages/feed-order/PrintFeedOrder.jsx";
import PrintFeedOrderDetails from "./pages/feed-order/PrintFeedOrderDetails";
import LegacyPrintFeedOrderDetails from "./old/pages/feed-order/PrintFeedOrderDetails.jsx";
import FeedOrderInvoice from "./pages/feed-order/FeedOrderInvoice"; //change again
import LegacyFeedOrderInvoice from "./old/pages/feed-order/FeedOrderInvoice.jsx";
import FeedDeliveryIndex from "./pages/feed-delivery/FeedDeliveryIndex";
import FeedDealerClosingBalance from "./pages/feed-del-closing-balance/FeedDealerClosingBalance";
import PrintFeedDealerClosingBalance from "./pages/feed-del-closing-balance/PrintFeedDealerClosingBalance";
import FeedDealerLedgerIndex from "./pages/feed-del-ledger/FeedDealerLedgerIndex";
import PrintFeedDealerLedger from "./pages/feed-del-ledger/PrintFeedDealerLedger";
import FeedCompanyLedgerIndex from "./pages/feed-com-ledger/FeedCompanyLedgerIndex";
import PrintFeedCompanyLedger from "./pages/feed-com-ledger/PrintFeedCompanyLedger";
import LabourInfoIndex from "./pages/labour-info/LabourInfoIndex";
import PrintLabourInfo from "./pages/labour-info/PrintLabourInfo";
import LabourInfoForm from "./pages/labour-info/LabourInfoForm";
import LabourInfoUpdate from "./pages/labour-info/LabourInfoUpdate";
import LabourDetailIndex from "./pages/labour-detail/LabourDetailIndex";
import PrintLabourDetail from "./pages/labour-detail/PrintLabourDetail";
import LabourPaymentIndex from "./pages/labour-payment/LabourPaymentIndex";
import PrintLabourPayment from "./pages/labour-payment/PrintLabourPayment";
import LabourPaymentForm from "./pages/labour-payment/LabourPaymentForm";
import LabourPaymentUpdate from "./pages/labour-payment/LabourPaymentUpdate";
import DealerFeedReport from "./pages/del-feed-report/DealerFeedReport";
import PrintFeedDealerReport from "./pages/del-feed-report/PrintFeedDealerReport";
import PaymentReceiveReport from "./pages/pr-report/PaymentReceiveReport";
import PrintPaymentReceiveReport from "./pages/pr-report/PrintPaymentReceiveReport";
import LegacyPrintPaymentReceiveReport from "./old/pages/pr-report/PrintPaymentReceiveReport.jsx";
import ExpendDesertReport from "./pages/expend-desert-report/ExpendDesertReport";
import PrintExpendDesertReport from "./pages/expend-desert-report/PrintExpendDesertReport";
import LegacyPrintExpendDesertReport from "./old/pages/expend-desert-report/PrintExpendDesertReport.jsx";
import PrintLabourPaymentGenerate from "./pages/labour-payment/PrintLabourPaymentGenerate";
import FeedSaleReport from "./pages/feed-sale-report/FeedSaleReport";
import PrintFeedSaleTotalReport from "./pages/feed-sale-report/PrintFeedSaleTotalReport";
import EmpSalesGroupIndex from "./pages/emp-sales-group/EmpSalesGroupIndex";
//chicks
import ChicksProductionIndex from "./pages/chicks-production/ChicksProductionIndex";
import PrintChicksProduction from "./pages/chicks-production/PrintChicksProduction";
import ChicksProductionForm from "./pages/chicks-production/ChicksProductionForm";
import ChicksProductionUpdate from "./pages/chicks-production/ChicksProductionUpdate";
import ChicksProductionDetails from "./pages/chicks-production/ChicksProductionDetails";
import PrintChicksProductionDetails from "./pages/chicks-production/PrintChicksProductionDetails";
import CpLedgerIndex from "./pages/chicks-production-ledger/CpLedgerIndex";
import PrintCpLedger from "./pages/chicks-production-ledger/PrintCpLedger";
import ChicksStockIndex from "./pages/chicks-stock/ChicksStockIndex";
import PrintChickStock from "./pages/chicks-stock/PrintChickStock";
import ChicksStockAdjustmentIndex from "./pages/chicks-stock-adjustment/ChicksStockAdjustmentIndex";
import PrintChicksStockAdjustment from "./pages/chicks-stock-adjustment/PrintChicksStockAdjustment";
import ChicksStockAdjustmentForm from "./pages/chicks-stock-adjustment/ChicksStockAdjustmentForm";
import ChicksPriceUpdate from "./pages/chicks-price/ChicksPriceUpdate";
import ChicksStockAdjustmentUpdate from "./pages/chicks-stock-adjustment/ChicksStockAdjustmentUpdate";
import ChicksStockAdjustmentDetails from "./pages/chicks-stock-adjustment/ChicksStockAdjustmentDetails";
import PrintChicksAdjustmentDetails from "./pages/chicks-stock-adjustment/PrintChicksAdjustmentDetails";
import ChicksPriceIndex from "./pages/chicks-price/ChicksPriceIndex";
import PrintChicksPrice from "./pages/chicks-price/PrintChicksPrice";
import ChicksPriceDetails from "./pages/chicks-price/ChicksPriceDetails";
import PrintChicksPriceDetails from "./pages/chicks-price/PrintChicksPriceDetails";

import ChicksDailyPriceIndex from "./pages/chicks-daily-price/ChicksDailyPriceIndex";
import ChicksDailyPriceForm from "./pages/chicks-daily-price/ChicksDailyPriceForm";
import PrintChicksDailyPrice from "./pages/chicks-daily-price/PrintChicksDailyPrice";
import ChicksDailyPriceHistoryIndex from "./pages/chicks-daily-price-history/ChicksDailyPriceHistoryIndex";
import PrintChicksDailyPriceHistory from "./pages/chicks-daily-price-history/PrintChicksDailyPriceHistory";
import ChicksZoneIndex from "./pages/chicks-zone/ChicksZoneIndex";
import PrintChicksZone from "./pages/chicks-zone/PrintChicksZone";

import ChicksBookingIndex from "./pages/chicks-booking/ChicksBookingIndex";
import PrintChicksBooking from "./pages/chicks-booking/PrintChicksBooking";
import ChicksBookingForm from "./pages/chicks-booking/ChicksBookingForm";
import ChicksBookingUpdate from "./pages/chicks-booking/ChicksBookingUpdate";
import ChicksBookingDetails from "./pages/chicks-booking/ChicksBookingDetails";
import PrintChicksBookingDetails from "./pages/chicks-booking/PrintChicksBookingDetails";

// Chick Sales
import ChicksSaleIndex from "./pages/chicks-sales/ChicksSaleIndex";
import ChickSalesPage from "./pages/chicks-sales/Chicks-Sales";
import PrintChicksSale from "./pages/chicks-sales/PrintChicksSale";
import ChicksOrderInvoice from "./pages/chicks-sales/ChicksOrderInvoice";

// Chick Sales return
import ChicksSalesReturnIndex from "./pages/chicks-sales-return/ChicksSalesReturnIndex";
import PrintChicksSaleReturn from "./pages/chicks-sales-return/PrintChicksSaleReturn";
import ChicksSalesReturnForm from "./pages/chicks-sales-return/ChicksSalesReturnForm";
import ChicksSalesReturnUpdate from "./pages/chicks-sales-return/ChicksSalesReturnUpdate";
import ChicksSalesReturnDetails from "./pages/chicks-sales-return/ChicksSalesReturnDetails";
import PrintChicksSalesReturnDetails from "./pages/chicks-sales-return/PrintChicksSalesReturnDetails";

//chicks Distribution Vehicle,Driver,Route
import VehicleIndex from "./pages/vehicle/VehicleIndex";
import DriverIndex from "./pages/driver/DriverIndex";
import RouteIndex from "./pages/road/RouteIndex";

//chicks Distribution
import ChicksDeliveryIndex from "./pages/distributions/ChicksDeliveryIndex";
import DistributionPage from "./pages/distributions/DistributionPage";
import DriverInfoCreate from "./pages/distributions/DriverInfoCreate";
import PrintDeliveryDistribution from "./pages/distributions/PrintDeliveryDistribution";
import PrintHatcheryDistribution from "./pages/distributions/PrintHatcheryDistribution";
import ChicksDeliveryChallan from "./pages/distributions/ChicksDeliveryChallan";
import ChicksDeliveryInvoice from "./pages/distributions/ChicksDeliveryInvoice";
import BreedIndex from "./pages/breed/BreedIndex";
//chicks Report
import ChicksCompanyLedgerIndex from "./pages/chicks-com-ledger/ChicksCompanyLedgerIndex";
import PrintChicksCompanyLedger from "./pages/chicks-com-ledger/PrintChicksCompanyLedger";
import ChicksDealerLedgerIndex from "./pages/chicks-del-ledger/ChicksDealerLedgerIndex";
import PrintChicksDealerLedger from "./pages/chicks-del-ledger/PrintChicksDealerLedger";
import ChicksDealerClosingBalance from "./pages/chicks-del-closing-balance/ChicksDealerClosingBalance";
import PrintChicksDealerClosingBalance from "./pages/chicks-del-closing-balance/PrintChicksDealerClosingBalance";
import DealerChicksReport from "./pages/del-chicks-report/DealerChicksReport";
import PrintChicksDealerReport from "./pages/del-chicks-report/PrintChicksDealerReport";
import ChicksSaleReport from "./pages/chicks-sale-report/ChicksSaleReport";
import PrintChicksSaleTotalReport from "./pages/chicks-sale-report/PrintChicksSaleTotalReport";
import ChicksHatchReport from "./pages/chicks-hatch-report/ChicksHatchReport";
import PrintChicksHatchTotalReport from "./pages/chicks-hatch-report/PrintChicksHatchTotalReport";
import PrintChicksHatchDetailReport from "./pages/chicks-hatch-report/PrintChicksHatchDetailReport";
import ChicksHatchSummeryReport from "./pages/chicks-hatch-delivery-summery/ChicksHatchSummeryReport";
import PrintChicksHatchTotalSummery from "./pages/chicks-hatch-delivery-summery/PrintChicksHatchTotalSummery";
//

import FeedDepotReport from "./pages/feed-depot-report/FeedDepotReport";
import PrintFeedDepotTotalReport from "./pages/feed-depot-report/PrintFeedDepotTotalReport";
import PrintFeedDepotDetailReport from "./pages/feed-depot-report/PrintFeedDepotDetailReport";

import BankClosingBalance from "./pages/banks-closing-balance/BankClosingBalance";
import PrintBankClosingBalance from "./pages/banks-closing-balance/PrintBankClosingBalance";
import LegacyPrintBankClosingBalance from "./old/pages/banks-closing-balance/PrintBankClosingBalance.jsx";

//Live Bird
import LiveBirdProductionIndex from "./pages/live-bird-production/LiveBirdProductionIndex";
import LiveBirdProductionForm from "./pages/live-bird-production/LiveBirdProductionForm";
import LiveBirdProductionUpdate from "./pages/live-bird-production/LiveBirdProductionUpdate";
import PrintLiveBirdProduction from "./pages/live-bird-production/PrintLiveBirdProduction";
import LiveBirdStockIndex from "./pages/live-bird-stock/LiveBirdStockIndex";
import PrintLiveBirdStock from "./pages/live-bird-stock/PrintLiveBirdStock";
import LiveBirdOrderIndex from "./pages/live-bird-order/LiveBirdOrderIndex";
import LiveBirdOrderForm from "./pages/live-bird-order/LiveBirdOrderForm";
import LiveBirdUpdate from "./pages/live-bird-order/LiveBirdUpdate";
import PrintLiveBirdOrder from "./pages/live-bird-order/PrintLiveBirdOrder";
import LiveBirdOrderInvoice from "./pages/live-bird-order/LiveBirdOrderInvoice";
import LbLedgerIndex from "./pages/lb-production-ledger/LbLedgerIndex";
import PrintLbLedger from "./pages/lb-production-ledger/PrintLbLedger";
import LbSalesReturnIndex from "./pages/lb-sales-return/LbSalesReturnIndex";
import PrintLbSalesReturn from "./pages/lb-sales-return/PrintLbSalesReturn";
import PrintLbSalesReturnDetails from "./pages/lb-sales-return/PrintLbSalesReturnDetails";
import LbSalesReturnForm from "./pages/lb-sales-return/LbSalesReturnForm";
import LbSalesReturnUpdate from "./pages/lb-sales-return/LbSalesReturnUpdate";
import LbSalesReturnDetails from "./pages/lb-sales-return/LbSalesReturnDetails";
//lb report
import LbDealerLedgerIndex from "./pages/lb-del-ledger/LbDealerLedgerIndex";
import PrintLbDealerLedger from "./pages/lb-del-ledger/PrintLbDealerLedger";
import LbDealerClosingBalance from "./pages/lb-del-closing-balance/LbDealerClosingBalance";
import PrintLbDealerClosingBalance from "./pages/lb-del-closing-balance/PrintLbDealerClosingBalance";
import LbSaleReport from "./pages/lb-sale-report/LbSaleReport";
import PrintLbSaleTotalReport from "./pages/lb-sale-report/PrintLbSaleTotalReport";
import LbDepotReport from "./pages/lb-depot-report/LbDepotReport";
import PrintLbDepotTotalReport from "./pages/lb-depot-report/PrintLbDepotTotalReport";
import PrintLbDepotDetailReport from "./pages/lb-depot-report/PrintLbDepotDetailReport";

//fertilizer
import FertilizerProductionIndex from "./pages/fertilizer-production/FertilizerProductionIndex";
import FertilizerProductionForm from "./pages/fertilizer-production/FertilizerProductionForm";
import FertilizerProductionUpdate from "./pages/fertilizer-production/FertilizerProductionUpdate";
import PrintFertilizerProduction from "./pages/fertilizer-production/PrintFertilizerProduction";
import FertilizerStockIndex from "./pages/fertilizer-stock/FertilizerStockIndex";
import PrintFertilizerStock from "./pages/fertilizer-stock/PrintFertilizerStock";
import FzTransferIndex from "./pages/fertilizer-transfer/FzTransferIndex";
import FzTransferForm from "./pages/fertilizer-transfer/FzTransferForm";
import FzTransferUpdate from "./pages/fertilizer-transfer/FzTransferUpdate";
import FzTransferChallan from "./pages/fertilizer-transfer/FzTransferChallan";
import PrintFzTransfer from "./pages/fertilizer-transfer/PrintFzTransfer";
import FzReceiveIndex from "./pages/fertilizer-receive/FzReceiveIndex";
import FzReceiveForm from "./pages/fertilizer-receive/FzReceiveForm";
import FzReceiveUpdate from "./pages/fertilizer-receive/FzReceiveUpdate";
import FzReceiveDetails from "./pages/fertilizer-receive/FzReceiveDetails";
import PrintFzReceive from "./pages/fertilizer-receive/PrintFzReceive";
import PrintFzReceiveDetails from "./pages/fertilizer-receive/PrintFzReceiveDetails";
import FertilizerOrderIndex from "./pages/fertilizer-order/FertilizerOrderIndex";
import FertilizerOrderForm from "./pages/fertilizer-order/FertilizerOrderForm";
import FertilizerUpdate from "./pages/fertilizer-order/FertilizerUpdate";
import PrintFertilizerOrder from "./pages/fertilizer-order/PrintFertilizerOrder";
import FertilizerOrderInvoice from "./pages/fertilizer-order/FertilizerOrderInvoice";
import FzSalesReturnIndex from "./pages/fertilizer-sales-return/FzSalesReturnIndex";
import FzSalesReturnForm from "./pages/fertilizer-sales-return/FzSalesReturnForm";
import FzSalesReturnUpdate from "./pages/fertilizer-sales-return/FzSalesReturnUpdate";
import FzSalesReturnDetails from "./pages/fertilizer-sales-return/FzSalesReturnDetails";
import PrintFzSalesReturn from "./pages/fertilizer-sales-return/PrintFzSalesReturn";
import PrintFzSalesReturnDetails from "./pages/fertilizer-sales-return/PrintFzSalesReturnDetails";
//fz report
import FzDealerLedgerIndex from "./pages/fertilizer-del-ledger/FzDealerLedgerIndex";
import PrintFzDealerLedger from "./pages/fertilizer-del-ledger/PrintFzDealerLedger";
import FzDealerClosingBalance from "./pages/fertilizer-del-closing-balance/FzDealerClosingBalance";
import PrintFzDealerClosingBalance from "./pages/fertilizer-del-closing-balance/PrintFzDealerClosingBalance";
import DealerFzReport from "./pages/del-fertilizer-report/DealerFzReport";
import PrintFzDealerReport from "./pages/del-fertilizer-report/PrintFzDealerReport";
import FzSaleReport from "./pages/fertilizer-sale-report/FzSaleReport";
import PrintFzSaleTotalReport from "./pages/fertilizer-sale-report/PrintFzSaleTotalReport";
import FzDepotReport from "./pages/fertilizer-depot-report/FzDepotReport";
import PrintFzDepotTotalReport from "./pages/fertilizer-depot-report/PrintFzDepotTotalReport";
import PrintFzDepotDetailReport from "./pages/fertilizer-depot-report/PrintFzDepotDetailReport";

//Wastage
import WastageProductionIndex from "./pages/wastage-production/WastageProductionIndex";
import WastageProductionForm from "./pages/wastage-production/WastageProductionForm";
import WastageProductionUpdate from "./pages/wastage-production/WastageProductionUpdate";
import PrintWastageProduction from "./pages/wastage-production/PrintWastageProduction";
import WastageStockIndex from "./pages/wastage-stock/WastageStockIndex";
import PrintWastageStock from "./pages/wastage-stock/PrintWastageStock";
import WastageOrderIndex from "./pages/wastage-order/WastageOrderIndex";
import WastageOrderForm from "./pages/wastage-order/WastageOrderForm";
import WastageUpdate from "./pages/wastage-order/WastageUpdate";
import PrintWastageOrder from "./pages/wastage-order/PrintWastageOrder";
import WastageOrderInvoice from "./pages/wastage-order/WastageOrderInvoice";
import WsLedgerIndex from "./pages/ws-production-ledger/WsLedgerIndex";
import PrintWsLedger from "./pages/ws-production-ledger/PrintWsLedger";
//ws report
import WsDealerLedgerIndex from "./pages/ws-del-ledger/WsDealerLedgerIndex";
import PrintWsDealerLedger from "./pages/ws-del-ledger/PrintWsDealerLedger";
import WsDealerClosingBalance from "./pages/ws-del-closing-balance/WsDealerClosingBalance";
import PrintWsDealerClosingBalance from "./pages/ws-del-closing-balance/PrintWsDealerClosingBalance";
import WsSaleReport from "./pages/ws-sale-report/WsSaleReport";
import PrintWsSaleTotalReport from "./pages/ws-sale-report/PrintWsSaleTotalReport";
import WsDepotReport from "./pages/ws-depot-report/WsDepotReport";
import PrintWsDepotTotalReport from "./pages/ws-depot-report/PrintWsDepotTotalReport";
import PrintWsDepotDetailReport from "./pages/ws-depot-report/PrintWsDepotDetailReport";
import EmployeeSalesDashboard from "./pages/employee-sales-reports/EmployeeSalesDashboard";
import LegacyEmployeeSalesDashboard from "./old/pages/employee-sales-reports/EmployeeSalesDashboard.jsx";
import ChicksReport from "@/pages/reports/ChicksReport.jsx";
import EggReport from "@/pages/reports/EggReport.jsx";
import FeedReport from "@/pages/reports/FeedReport.jsx";
import FertilizerReport from "@/pages/reports/FertilizerReport.jsx";
import LiveBirdReport from "@/pages/reports/LiveBirdReport.jsx";
import WastageReport from "@/pages/reports/WastageReport.jsx";
// import TotalSaleReport from "./pages/all-total-sale-report/TotalSaleReport";
import SalesPerformanceReportPage from "./pages/reports/sales-performance/SalesPerformanceReportPage";
import LegacySalesPerformanceReportPage from "./old/pages/reports/sales-performance/SalesPerformanceReportPage.jsx";
import DealerSaleCommissionReport from "./pages/reports/dealer-sales-commission/DealerSaleCommissionReport";
import LegacyDealerSaleCommissionReport from "./old/pages/reports/dealer-sales-commission/DealerSaleCommissionReport.jsx";
import DealerSaleCommissionPrint from "./pages/reports/dealer-sales-commission/DealerSaleCommissionPrint";
import LegacyDealerSaleCommissionPrint from "./old/pages/reports/dealer-sales-commission/DealerSaleCommissionPrint.jsx";

// Egg Dealer Sales Report
import EggDealerSaleReport from "./pages/egg-dealer-sales-report/EggDealerSaleReport";
import LegacyEggDealerSaleReport from "./old/pages/egg-dealer-sales-report/EggDealerSaleReport.jsx";
import EggDealerSaleReportPrint from "./pages/egg-dealer-sales-report/EggDealerSaleReportPrint";
import LegacyEggDealerSaleReportPrint from "./old/pages/egg-dealer-sales-report/EggDealerSaleReportPrint.jsx";

// chicks Dealer Sales Report
import ChicksDealerSaleReport from "./pages/chicks-dealer-sale-report/ChicksDealerSaleReport";
import LegacyChicksDealerSaleReport from "./old/pages/chicks-dealer-sale-report/ChicksDealerSaleReport.jsx";
import ChicksDealerSaleReportPrint from "./pages/chicks-dealer-sale-report/ChicksDealerSaleReportPrint";
import LegacyChicksDealerSaleReportPrint from "./old/pages/chicks-dealer-sale-report/ChicksDealerSaleReportPrint.jsx";

// fertilizer Dealer Sales Report
import FzDealerSaleReport from "./pages/fz-dealer-sale-report/FzDealerSaleReport";
import LegacyFzDealerSaleReport from "./old/pages/fz-dealer-sale-report/FzDealerSaleReport.jsx";
import FzDealerSaleReportPrint from "./pages/fz-dealer-sale-report/FzDealerSaleReportPrint";
import LegacyFzDealerSaleReportPrint from "./old/pages/fz-dealer-sale-report/FzDealerSaleReportPrint.jsx";
import LbDealerSaleReport from "./pages/lb-dealer-sale-report/LbDealerSaleReport";
import LegacyLbDealerSaleReport from "./old/pages/lb-dealer-sale-report/LbDealerSaleReport.jsx";
import LbDealerSaleReportPrint from "./pages/lb-dealer-sale-report/LbDealerSaleReportPrint";
import LegacyLbDealerSaleReportPrint from "./old/pages/lb-dealer-sale-report/LbDealerSaleReportPrint.jsx";
import CullBirdDealerSaleReport from "./pages/cull-bird-dealer-sale-report/CullBirdDealerSaleReport";
import LegacyCullBirdDealerSaleReport from "./old/pages/cull-bird-dealer-sale-report/CullBirdDealerSaleReport.jsx";
import CullBirdDealerSaleReportPrint from "./pages/cull-bird-dealer-sale-report/CullBirdDealerSaleReportPrint";
import LegacyCullBirdDealerSaleReportPrint from "./old/pages/cull-bird-dealer-sale-report/CullBirdDealerSaleReportPrint.jsx";
import BalanceSheet from "@/pages/Account-balance-sheet/index.jsx";
import AccountTrialBalance from "@/pages/account-trial-balance/index.jsx";
import ChartOfAccounts from "@/pages/chart-of-accounts/index.jsx";
import EggTotalSaleReport from "./pages/egg-total-sale-report/EggTotalSaleReport";
import LegacyEggTotalSaleReport from "./old/pages/egg-total-sale-report/EggTotalSaleReport.jsx";
import PrintEggSaleTotalReport from "./pages/egg-total-sale-report/PrintEggSaleTotalReport";
import LegacyPrintEggSaleTotalReport from "./old/pages/egg-total-sale-report/PrintEggSaleTotalReport.jsx";
import PrintEggSaleDetailReport from "./pages/egg-total-sale-report/PrintEggSaleDetailReport";
import LegacyPrintEggSaleDetailReport from "./old/pages/egg-total-sale-report/PrintEggSaleDetailReport.jsx";

import EggPeriodSaleReport from "./pages/egg-total-sale-report/EggPeriodSaleReport";
import LegacyEggPeriodSaleReport from "./old/pages/egg-total-sale-report/EggPeriodSaleReport.jsx";
import EggPeriodSaleSummaryPrint from "./pages/egg-total-sale-report/EggPeriodSaleSummaryPrint";
import LegacyEggPeriodSaleSummaryPrint from "./old/pages/egg-total-sale-report/EggPeriodSaleSummaryPrint.jsx";
import EggPeriodSaleDetailsPrint from "./pages/egg-total-sale-report/EggPeriodSaleDetailsPrint";
import LegacyEggPeriodSaleDetailsPrint from "./old/pages/egg-total-sale-report/EggPeriodSaleDetailsPrint.jsx";

import SalesEmployeeFlatPage from "./pages/employees/SalesEmployeeFlatPage";
import SalesEmployeeFlatPrint from "./pages/employees/SalesEmployeeFlatPrint";
import SalesTargetPlanPage from "./pages/sales-target/SalesTargetPlanPage";
import LegacySalesTargetPlanPage from "./old/pages/sales-target/SalesTargetPlanPage.jsx";
import SalesTargetPlanReportPage from "./pages/sales-target/SalesTargetPlanReportPage";
import LegacySalesTargetPlanReportPage from "./old/pages/sales-target/SalesTargetPlanReportPage.jsx";
//lb transfer
import LbTransferIndex from "./pages/lb-transfer/LbTransferIndex";
import LbTransferForm from "./pages/lb-transfer/LbTransferForm";
import PrintLbTransfer from "./pages/lb-transfer/PrintLbTransfer";
import LbTransferChallan from "./pages/lb-transfer/LbTransferChallan";
import LbTransferUpdate from "./pages/lb-transfer/LbTransferUpdate";

// lb receive
import LbReceiveIndex from "./pages/lb-receive/LbReceiveIndex";
import LbReceiveForm from "./pages/lb-receive/LbReceiveForm";
import LbReceiveUpdate from "./pages/lb-receive/LbReceiveUpdate";
import LbReceiveDetails from "./pages/lb-receive/LbReceiveDetails";
import PrintLbReceive from "./pages/lb-receive/PrintLbReceive";
import PrintLbReceiveDetails from "./pages/lb-receive/PrintLbReceiveDetails";
import SalesTargetPlanPrintPage from "./pages/sales-target/SalesTargetPlanPrintPage";
import LegacySalesTargetPlanPrintPage from "./old/pages/sales-target/SalesTargetPlanPrintPage.jsx";
import SalesTargetAchievementPrintPage from "./pages/sales-target/SalesTargetAchievementPrintPage";
import LegacySalesTargetAchievementPrintPage from "./old/pages/sales-target/SalesTargetAchievementPrintPage.jsx";
// vendor
import VendorLedgerIndex from "./pages/vendor-ledger/VendorLedgerIndex";
import PrintVendorLedger from "./pages/vendor-ledger/PrintVendorLedger";
import LegacyVendorLedgerIndex from "./old/pages/vendor-ledger/VendorLedgerIndex.jsx";
import LegacyPrintVendorLedger from "./old/pages/vendor-ledger/PrintVendorLedger.jsx";
import LegacyVendorClosingBalance from "./old/pages/vendor-closing-balance/VendorClosingBalance.jsx";
import LegacyPrintVendorClosingBalance from "./old/pages/vendor-closing-balance/PrintVendorClosingBalance.jsx";
import VendorClosingBalance from "./pages/vendor-closing-balance/VendorClosingBalance";
import PrintVendorClosingBalance from "./pages/vendor-closing-balance/PrintVendorClosingBalance";

//weight transactions
import WeightTransactionIndex from "./pages/weight-transaction/WeightTransactionIndex";
import WeightTransactionCreate from "./pages/weight-transaction/WeightTransactionCreate";
import WeightTransactionView from "./pages/weight-transaction/WeightTransactionView";
import WeightTransactionEdit from "./pages/weight-transaction/WeightTransactionEdit";
import WeightTransactionPrint from "./pages/weight-transaction/WeightTransactionPrint";

import TransactionImageIndex from "./pages/transaction-image/TransactionImageIndex";
import TransactionImageCreate from "./pages/transaction-image/TransactionImageCreate";
import TransactionImageEdit from "./pages/transaction-image/TransactionImageEdit";
import TransactionImageView from "./pages/transaction-image/TransactionImageView";
import TransactionImagePrint from "./pages/transaction-image/TransactionImagePrint";
import FeedZoneWiseReport from "./pages/feed-zone-wise-report/FeedZoneWiseReport";
import FeedZoneWisePrint from "./pages/feed-zone-wise-report/FeedZoneWisePrint";
import OfficerWiseFeedSalesReport from "./pages/emp-feed-zone-report/OfficerWiseFeedSalesReport";
import OfficerWiseFeedSalesPrint from "./pages/emp-feed-zone-report/OfficerWiseFeedSalesPrint";

import LbStockAdjustmentIndex from "./pages/lb-stock-adjustment/LbStockAdjustmentIndex";
import PrintLbStockAdjustment from "./pages/lb-stock-adjustment/PrintLbStockAdjustment";
import LbStockAdjustmentForm from "./pages/lb-stock-adjustment/LbStockAdjustmentForm";
import LbStockAdjustmentUpdate from "./pages/lb-stock-adjustment/LbStockAdjustmentUpdate";
import LbStockAdjustmentDetails from "./pages/lb-stock-adjustment/LbStockAdjustmentDetails";
import PrintLbAdjustmentDetails from "./pages/lb-stock-adjustment/PrintLbAdjustmentDetails";

import ChicksOrderDetails from "@/pages/chicks-sales/ChicksOrderDetails.jsx";
import DistributionReport from "@/pages/distribution-report/DistributionReport.jsx";
// Multi Dashboard
const GpsDashboard = lazy(() => import("./pages/gps-dashboard"));
const AccountDashboard = lazy(() => import("./pages/account-dashboard"));
const EggDashboard = lazy(() => import("./pages/egg-dashboard"));
const FeedDashboard = lazy(() => import("./pages/feed-dashboard"));
const ChicksDashboard = lazy(
  () => import("./pages/chicks-dashboard/index.jsx"),
);
const LiveBirdDashboard = lazy(() => import("./pages/live-bird-dashbard"));

function App() {
  const navigate = useNavigate();
  const authService = new AuthService();

  // Token expiration check on app load and every minute
  useEffect(() => {
    const checkTokenValidity = () => {
      const { valid, reason } = authService.validateToken();
      if (!valid) {
        // Explain the sign-out instead of silently redirecting; "missing" is a
        // normal first visit and needs no message.
        if (reason && reason !== "missing") {
          sessionStorage.setItem("signOutReason", AuthService.signOutMessage(reason));
        }
        navigate("/");
      }
    };

    // Run the check immediately on app load
    checkTokenValidity();

    // Set up an interval to check token validity every minute
    const interval = setInterval(() => {
      checkTokenValidity();
    }, 15 * 1000); // Check every 15 seconds

    // Cleanup the interval when the component unmounts
    return () => clearInterval(interval);
  }, [navigate]);

  return (
    <main className="App hide-for-print relative">
      <Routes>
        <Route path="/" element={<AuthLayout />}>
          <Route path="/" element={<Login />} />
          <Route path="/login2" element={<Login2 />} />
          <Route path="/login3" element={<Login3 />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register2" element={<Register2 />} />
          <Route path="/register3" element={<Register3 />} />
          <Route path="/forgot-password" element={<ForgotPass />} />
          <Route path="/forgot-password2" element={<ForgotPass2 />} />
          <Route path="/forgot-password3" element={<ForgotPass3 />} />
          <Route path="/lock-screen" element={<LockScreen />} />
          <Route path="/lock-screen2" element={<LockScreen2 />} />
          <Route path="/lock-screen3" element={<LockScreen3 />} />
        </Route>
        <Route path="/_print/*" element={<PrintLayout />}>
          <Route path="employees" element={<PrintEmployees />} />
          <Route path="empd/:id" element={<PrintEmpDetails />} />
          <Route
            path="old-dealer-info/dealers-print"
            element={<LegacyPrintDealers />}
          />
          <Route path="dealers-print" element={<PrintDealers />} />
          <Route
            path="old-dealer-info/dealer-d-print/:id"
            element={<LegacyPrintDealerDetails />}
          />
          <Route path="dealer-d-print/:id" element={<PrintDealerDetails />} />
          <Route path="products-print" element={<PrintProducts />} />
          {accountsRoutes("banklp", <PrintBankList />, <LegacyPrintBankList />)}
          <Route
            path="old-price-management/daily-price-print"
            element={<LegacyPrintDailyPrice />}
          />
          <Route path="daily-price-print" element={<PrintDailyPrice />} />
          <Route
            path="old-egg-sales/discount-ledger-print"
            element={<LegacyPrintDiscountLedger />}
          />
          <Route
            path="discount-ledger-print"
            element={<PrintDiscountLedger />}
          />
          <Route
            path="old-price-management/daily-p-h-print"
            element={<LegacyPrintDailyPriceHistory />}
          />
          <Route path="daily-p-h-print" element={<PrintDailyPriceHistory />} />

          {/* <Route
            path='daily-price-d-print/:id'
            element={<PrintDailyPriceDetails />}
          /> */}
          <Route
            path="old-egg-sales/booking-print"
            element={<LegacyPrintBooking />}
          />
          <Route path="booking-print" element={<PrintBooking />} />
          <Route
            path="old-egg-sales/booking-details-print/:id"
            element={<LegacyPrintBookingDetails />}
          />
          <Route
            path="booking-details-print/:id"
            element={<PrintBookingDetails />}
          />
          <Route
            path="old-egg-sales/order-print"
            element={<LegacyPrintOrder />}
          />
          <Route path="order-print" element={<PrintOrder />} />
          <Route
            path="old-egg-sales/order-d-print/:id"
            element={<LegacyPrintOrderDetails />}
          />
          <Route path="order-d-print/:id" element={<PrintOrderDetails />} />
          <Route
            path="old-egg-sales/sales-return-print"
            element={<LegacyPrintSalesReturn />}
          />
          <Route path="sales-return-print" element={<PrintSalesReturn />} />
          <Route
            path="old-egg-sales/return-d-print/:id"
            element={<LegacyPrintSalesReturnDetails />}
          />
          <Route
            path="return-d-print/:id"
            element={<PrintSalesReturnDetails />}
          />
          <Route
            path="old-egg-inventory/egg-transfer-print"
            element={<LegacyPrintEggTransfer />}
          />
          <Route path="egg-transfer-print" element={<PrintEggTransfer />} />
          <Route
            path="old-egg-inventory/transfer-d-print/:id"
            element={<LegacyPrintEggTransferDetails />}
          />
          <Route
            path="transfer-d-print/:id"
            element={<PrintEggTransferDetails />}
          />
          <Route
            path="old-egg-inventory/egg-receive-print"
            element={<LegacyPrintEggReceive />}
          />
          <Route path="egg-receive-print" element={<PrintEggReceive />} />
          <Route
            path="old-egg-inventory/receive-d-print/:id"
            element={<LegacyPrintEggReceiveDetails />}
          />
          <Route
            path="receive-d-print/:id"
            element={<PrintEggReceiveDetails />}
          />
          <Route
            path="old-dealer-info/zone-print"
            element={<LegacyPrintZone />}
          />
          <Route path="zone-print" element={<PrintZone />} />
          <Route path="userprint" element={<PrintUser />} />

          <Route
            path="old-egg-inventory/farm-production-print"
            element={<LegacyPrintFarmEggProduction />}
          />
          <Route
            path="farm-production-print"
            element={<PrintFarmEggProduction />}
          />
          <Route
            path="old-egg-inventory/ep-ledger-print"
            element={<LegacyPrintEpLedger />}
          />
          <Route path="ep-ledger-print" element={<PrintEpLedger />} />

          <Route
            path="old-egg-inventory/stock-adj-print"
            element={<LegacyPrintStockAdjustment />}
          />
          <Route path="stock-adj-print" element={<PrintStockAdjustment />} />
          <Route
            path="old-egg-inventory/stock-adj-d-print/:id"
            element={<LegacyPrintAdjustmentDetails />}
          />
          <Route
            path="stock-adj-d-print/:id"
            element={<PrintAdjustmentDetails />}
          />
          <Route
            path="old-egg-inventory/egg-stock-print"
            element={<LegacyPrintEggStock />}
          />
          <Route path="egg-stock-print" element={<PrintEggStock />} />
          <Route
            path="egg-tender-bids-print/:id"
            element={<PrintEggTenderBids />}
          />
          <Route
            path="old-egg-sales-reports/com-ledger-print"
            element={<LegacyPrintCompanyLedger />}
          />
          <Route path="com-ledger-print" element={<PrintCompanyLedger />} />
          <Route
            path="old-egg-sales-reports/del-ledger-print"
            element={<LegacyPrintDealerLedger />}
          />
          <Route path="del-ledger-print" element={<PrintDealerLedger />} />
          {accountsRoutes(
            "chart-ledger-print",
            <PrintChartHeadLedger />,
            <LegacyPrintChartHeadLedger />,
          )}
          {accountsRoutes(
            "bank-ledger-print",
            <PrintBankLedger />,
            <LegacyPrintBankLedger />,
          )}
          {accountsRoutes(
            "bank-transfer-print",
            <PrintBankTransfer />,
            <LegacyPrintBankTransfer />,
          )}
          {accountsRoutes(
            "j-entry-print",
            <PrintJournalEntry />,
            <LegacyPrintJournalEntry />,
          )}
          <Route
            path="old-accounts/expened-desert-print"
            element={
              <LegacyExpenedDesertAccess action="print">
                <LegacyPrintExpenedDesert />
              </LegacyExpenedDesertAccess>
            }
          />
          <Route
            path="expened-desert-print"
            element={
              <ExpenedDesertAccess action="print">
                <PrintExpenedDesert />
              </ExpenedDesertAccess>
            }
          />
          <Route
            path="old-accounts/expened-desert-d-print/:id"
            element={
              <LegacyExpenedDesertAccess action="print">
                <LegacyPrintExpenedDesertDetails />
              </LegacyExpenedDesertAccess>
            }
          />
          <Route
            path="expened-desert-d-print/:id"
            element={
              <ExpenedDesertAccess action="print">
                <PrintExpenedDesertDetails />
              </ExpenedDesertAccess>
            }
          />
          {accountsRoutes(
            "pr-info-print",
            <PrintPaymentReceive />,
            <LegacyPrintPaymentReceive />,
            true,
          )}
          {accountsRoutes(
            "pp-info-print",
            <PrintPayablePayment />,
            <LegacyPrintPayablePayment />,
          )}
          <Route path="acc-ledger-print" element={<PrintAccountLedgerName />} />
          <Route path="useraprint" element={<PrintUserActivity />} />
          <Route path="logaprint" element={<PrintLogActivity />} />
          {accountsRoutes(
            "pay-rec-d-print/:id",
            <PrintPaymentReceiveDetails />,
            <LegacyPrintPaymentReceiveDetails />,
            true,
          )}
          {accountsRoutes(
            "pay-payable-d-print/:id",
            <PrintPaymentPayableDetails />,
            <LegacyPrintPaymentPayableDetails />,
          )}
          {accountsRoutes(
            "j-entry-d-print/:id",
            <PrintJournalEntryDetails />,
            <LegacyPrintJournalEntryDetails />,
          )}
          <Route
            path="old-egg-sales-reports/del-c-balance-print"
            element={<LegacyPrintDealerClosingBalance />}
          />
          <Route
            path="del-c-balance-print"
            element={<PrintDealerClosingBalance />}
          />
          {accountsRoutes(
            "pr-report-print",
            <PrintPaymentReceiveReport />,
            <LegacyPrintPaymentReceiveReport />,
          )}
          {accountsRoutes(
            "expend-desert-report-print",
            <PrintExpendDesertReport />,
            <LegacyPrintExpendDesertReport />,
          )}
          {accountsRoutes(
            "bank-c-balance-print",
            <PrintBankClosingBalance />,
            <LegacyPrintBankClosingBalance />,
          )}
          {/* Feed print */}
          <Route
            path="feed-production-print"
            element={<PrintFeedProduction />}
          />
          <Route path="feed-transfer-print" element={<PrintFeedTransfer />} />
          <Route
            path="feed-transfer-d-print/:id"
            element={<PrintFeedTransferDetails />}
          />
          <Route path="feed-receive-print" element={<PrintFeedReceive />} />
          <Route
            path="feed-receive-d-print/:id"
            element={<PrintFeedReceiveDetails />}
          />
          <Route path="feed-stock-print" element={<PrintFeedStock />} />
          <Route path="fp-ledger-print" element={<PrintFpLedger />} />
          <Route
            path="old-feed-sales/feed-sales-return-print"
            element={<LegacyPrintFeedSalesReturn />}
          />
          <Route
            path="feed-sales-return-print"
            element={<PrintFeedSalesReturn />}
          />
          <Route
            path="old-feed-sales/return-fd-print/:id"
            element={<LegacyPrintFeedSalesReturnDetails />}
          />
          <Route
            path="return-fd-print/:id"
            element={<PrintFeedSalesReturnDetails />}
          />
          <Route
            path="feed-stock-adj-print"
            element={<PrintFeedStockAdjustment />}
          />
          <Route
            path="feed-stock-adj-d-print/:id"
            element={<PrintFeedAdjustmentDetails />}
          />
          <Route
            path="old-feed-sales/feed-commission-print"
            element={<LegacyPrintFeedCommission />}
          />
          <Route
            path="feed-commission-print"
            element={<PrintFeedCommission />}
          />
          <Route
            path="old-feed-sales/feed-booking-print"
            element={<LegacyPrintFeedBooking />}
          />
          <Route path="feed-booking-print" element={<PrintFeedBooking />} />
          <Route
            path="old-feed-sales/feed-booking-details-print/:id"
            element={<LegacyPrintFeedBookingDetails />}
          />
          <Route
            path="feed-booking-details-print/:id"
            element={<PrintFeedBookingDetails />}
          />
          <Route
            path="old-feed-sales/feed-order-print"
            element={<LegacyPrintFeedOrder />}
          />
          <Route path="feed-order-print" element={<PrintFeedOrder />} />
          <Route
            path="old-feed-sales/f-order-d-print/:id"
            element={<LegacyPrintFeedOrderDetails />}
          />
          <Route
            path="f-order-d-print/:id"
            element={<PrintFeedOrderDetails />}
          />
          <Route
            path="old-feed-sales/commission-d-print/:id"
            element={<LegacyPrintFeedCommissionDetails />}
          />
          <Route
            path="commission-d-print/:id"
            element={<PrintFeedCommissionDetails />}
          />

          <Route
            path="f-del-c-balance-print"
            element={<PrintFeedDealerClosingBalance />}
          />
          <Route
            path="f-del-ledger-print"
            element={<PrintFeedDealerLedger />}
          />
          <Route
            path="f-com-ledger-print"
            element={<PrintFeedCompanyLedger />}
          />
          <Route
            path="del-feed-report-print"
            element={<PrintFeedDealerReport />}
          />
          <Route
            path="feed-sale-total-report-print"
            element={<PrintFeedSaleTotalReport />}
          />

          <Route path="lab-detail-print" element={<PrintLabourDetail />} />
          <Route path="lab-info-print" element={<PrintLabourInfo />} />
          <Route path="lab-payment-print" element={<PrintLabourPayment />} />
          <Route
            path="lab-pay-gen-print"
            element={<PrintLabourPaymentGenerate />}
          />
          <Route
            path="feed-depot-total-report-print"
            element={<PrintFeedDepotTotalReport />}
          />
          <Route
            path="feed-depot-detail-report"
            element={<PrintFeedDepotDetailReport />}
          />
          {/* chicks print */}
          <Route
            path="chicks-production-print"
            element={<PrintChicksProduction />}
          />
          <Route
            path="chicks-pro-d-print/:id"
            element={<PrintChicksProductionDetails />}
          />
          <Route path="cp-ledger-print" element={<PrintCpLedger />} />
          <Route path="chicks-stock-print" element={<PrintChickStock />} />
          <Route
            path="chicks-stock-adj-print"
            element={<PrintChicksStockAdjustment />}
          />
          <Route
            path="chicks-stock-adj-d-print/:id"
            element={<PrintChicksAdjustmentDetails />}
          />
          <Route path="chicks-price-print" element={<PrintChicksPrice />} />
          <Route
            path="chicks-price-d-print/:id"
            element={<PrintChicksPriceDetails />}
          />

          <Route path="chicks-dp-print" element={<PrintChicksDailyPrice />} />
          <Route
            path="chicks-dp-h-print"
            element={<PrintChicksDailyPriceHistory />}
          />

          <Route path="c-zone-print" element={<PrintChicksZone />} />
          <Route path="chicks-booking-print" element={<PrintChicksBooking />} />
          <Route
            path="chicks-booking-details-print/:id"
            element={<PrintChicksBookingDetails />}
          />
          <Route path="chicks-sale-print" element={<PrintChicksSale />} />
          <Route path="cs-return-print" element={<PrintChicksSaleReturn />} />
          <Route
            path="return-cd-print/:id"
            element={<PrintChicksSalesReturnDetails />}
          />
          <Route
            path="c-delivery-print"
            element={<PrintDeliveryDistribution />}
          />
          <Route
            path="c-hatchery-print"
            element={<PrintHatcheryDistribution />}
          />
          {/* chicks report print */}
          <Route
            path="ch-com-ledger-print"
            element={<PrintChicksCompanyLedger />}
          />
          <Route
            path="ch-del-ledger-print"
            element={<PrintChicksDealerLedger />}
          />
          <Route
            path="ch-del-c-balance-print"
            element={<PrintChicksDealerClosingBalance />}
          />
          <Route
            path="del-chicks-report-print"
            element={<PrintChicksDealerReport />}
          />
          <Route
            path="chicks-sale-total-report-print"
            element={<PrintChicksSaleTotalReport />}
          />
          <Route
            path="chicks-hatch-total-report-print"
            element={<PrintChicksHatchTotalReport />}
          />
          <Route
            path="chicks-hatch-detail-report"
            element={<PrintChicksHatchDetailReport />}
          />
          <Route
            path="chicks-hatch-summery-report-print"
            element={<PrintChicksHatchTotalSummery />}
          />

          <Route
            path="old-egg-sales-reports/egg-sale-total-report-print"
            element={<LegacyPrintEggSaleTotalReport />}
          />
          <Route
            path="egg-sale-total-report-print"
            element={<PrintEggSaleTotalReport />}
          />
          <Route
            path="old-egg-sales-reports/egg-sale-detail-report"
            element={<LegacyPrintEggSaleDetailReport />}
          />
          <Route
            path="egg-sale-detail-report"
            element={<PrintEggSaleDetailReport />}
          />

          <Route
            path="old-egg-sales-reports/egg-period-sale-summary"
            element={<LegacyEggPeriodSaleSummaryPrint />}
          />
          <Route
            path="egg-period-sale-summary"
            element={<EggPeriodSaleSummaryPrint />}
          />
          <Route
            path="old-egg-sales-reports/egg-period-sale-details"
            element={<LegacyEggPeriodSaleDetailsPrint />}
          />
          <Route
            path="egg-period-sale-details"
            element={<EggPeriodSaleDetailsPrint />}
          />
          {/* liveBird & fertilizer & wastage start */}
          {/* lb */}
          <Route
            path="lb-production-print"
            element={<PrintLiveBirdProduction />}
          />
          <Route path="lb-stock-print" element={<PrintLiveBirdStock />} />
          <Route path="lb-order-print" element={<PrintLiveBirdOrder />} />
          <Route
            path="lb-sales-return-print"
            element={<PrintLbSalesReturn />}
          />
          <Route
            path="return-lbd-print/:id"
            element={<PrintLbSalesReturnDetails />}
          />
          <Route path="lb-ledger-print" element={<PrintLbLedger />} />
          <Route path="lb-transfer-print" element={<PrintLbTransfer />} />
          <Route path="lb-receive-print" element={<PrintLbReceive />} />
          <Route
            path="lb-receive-d-print/:id"
            element={<PrintLbReceiveDetails />}
          />
           <Route
            path="lb-stock-adj-print"
            element={<PrintLbStockAdjustment />}
          />
          <Route
            path="lb-stock-adj-d-print/:id"
            element={<PrintLbAdjustmentDetails />}
          />
          {/* lb */}
          {/* lb report */}
          <Route path="lb-del-ledger-print" element={<PrintLbDealerLedger />} />
          <Route
            path="lb-del-c-balance-print"
            element={<PrintLbDealerClosingBalance />}
          />
          {/* <Route path="del-lb-report-print" element={<PrintLbDealerReport />} /> */}
          <Route
            path="lb-sale-total-report-print"
            element={<PrintLbSaleTotalReport />}
          />
          <Route
            path="lb-depot-total-report-print"
            element={<PrintLbDepotTotalReport />}
          />
          <Route
            path="lb-depot-detail-report"
            element={<PrintLbDepotDetailReport />}
          />
          {/* lb report */}
          {/* fz */}
          <Route
            path="fz-production-print"
            element={<PrintFertilizerProduction />}
          />
          <Route path="fz-stock-print" element={<PrintFertilizerStock />} />
          <Route path="fz-transfer-print" element={<PrintFzTransfer />} />
          <Route path="fz-receive-print" element={<PrintFzReceive />} />
          <Route
            path="fz-receive-d-print/:id"
            element={<PrintFzReceiveDetails />}
          />
          <Route path="fz-order-print" element={<PrintFertilizerOrder />} />
          <Route
            path="fz-sales-return-print"
            element={<PrintFzSalesReturn />}
          />
          <Route
            path="return-fzd-print/:id"
            element={<PrintFzSalesReturnDetails />}
          />
          {/* fz */}
          {/* fz report */}
          <Route path="fz-del-ledger-print" element={<PrintFzDealerLedger />} />
          <Route
            path="fz-del-c-balance-print"
            element={<PrintFzDealerClosingBalance />}
          />
          <Route path="del-fz-report-print" element={<PrintFzDealerReport />} />
          <Route
            path="fz-sale-total-report-print"
            element={<PrintFzSaleTotalReport />}
          />
          <Route
            path="fz-depot-total-report-print"
            element={<PrintFzDepotTotalReport />}
          />
          <Route
            path="fz-depot-detail-report"
            element={<PrintFzDepotDetailReport />}
          />
          {/* fz report */}
          {/* ws */}
          <Route
            path="ws-production-print"
            element={<PrintWastageProduction />}
          />
          <Route path="ws-stock-print" element={<PrintWastageStock />} />
          <Route path="ws-order-print" element={<PrintWastageOrder />} />
          <Route path="ws-ledger-print" element={<PrintWsLedger />} />
          {/* ws */}
          {/* ws report */}
          <Route path="ws-del-ledger-print" element={<PrintWsDealerLedger />} />
          <Route
            path="ws-del-c-balance-print"
            element={<PrintWsDealerClosingBalance />}
          />
          {/* <Route path="del-ws-report-print" element={<PrintWsDealerReport />} /> */}
          <Route
            path="ws-sale-total-report-print"
            element={<PrintWsSaleTotalReport />}
          />
          <Route
            path="ws-depot-total-report-print"
            element={<PrintWsDepotTotalReport />}
          />
          <Route
            path="ws-depot-detail-report"
            element={<PrintWsDepotDetailReport />}
          />
          {/* ws report */}

          {/* liveBird & fertilizer & wastage end */}

          <Route
            path="old-all-sales-reports/dealer-sale-commission-print"
            element={<LegacyDealerSaleCommissionPrint />}
          />
          <Route
            path="dealer-sale-commission-print"
            element={<DealerSaleCommissionPrint />}
          />
          <Route
            path="old-all-sales-reports/egg-dealer-sale-report-print"
            element={<LegacyEggDealerSaleReportPrint />}
          />
          <Route
            path="egg-dealer-sale-report-print"
            element={<EggDealerSaleReportPrint />}
          />
          <Route
            path="old-all-sales-reports/chicks-dealer-sale-report-print"
            element={<LegacyChicksDealerSaleReportPrint />}
          />
          <Route
            path="chicks-dealer-sale-report-print"
            element={<ChicksDealerSaleReportPrint />}
          />

          <Route
            path="old-all-sales-reports/fz-dealer-sale-report-print"
            element={<LegacyFzDealerSaleReportPrint />}
          />
          <Route
            path="fz-dealer-sale-report-print"
            element={<FzDealerSaleReportPrint />}
          />
          <Route
            path="old-all-sales-reports/lb-dealer-sale-report-print"
            element={<LegacyLbDealerSaleReportPrint />}
          />
          <Route
            path="lb-dealer-sale-report-print"
            element={<LbDealerSaleReportPrint />}
          />
          <Route
            path="old-all-sales-reports/cull-bird-dealer-sale-report-print"
            element={<LegacyCullBirdDealerSaleReportPrint />}
          />
          <Route
            path="cull-bird-dealer-sale-report-print"
            element={<CullBirdDealerSaleReportPrint />}
          />
          {/*  */}
          <Route
            path="sales-employees-flat-print"
            element={<SalesEmployeeFlatPrint />}
          />
          <Route
            path="old-employee-target-plan/sales-target-plan-print"
            element={<LegacySalesTargetPlanPrintPage />}
          />
          <Route
            path="sales-target-plan-print"
            element={<SalesTargetPlanPrintPage />}
          />
          <Route
            path="old-employee-target-plan/sales-target-achievement-print"
            element={<LegacySalesTargetAchievementPrintPage />}
          />
          <Route
            path="sales-target-achievement-print"
            element={<SalesTargetAchievementPrintPage />}
          />
          <Route
            path="reports-feed-zone-wise-print"
            element={<FeedZoneWisePrint />}
          />

          <Route
            path="officer-wise-feed-sales"
            element={<OfficerWiseFeedSalesPrint />}
          />

          {/* vendor */}
          <Route
            path="old-vendor-reports/vendor-ledger-print"
            element={<LegacyPrintVendorLedger />}
          />
          <Route
            path="old-vendor-reports/vendor-c-balance-print"
            element={<LegacyPrintVendorClosingBalance />}
          />
          <Route path="vendor-ledger-print" element={<PrintVendorLedger />} />
          <Route
            path="vendor-c-balance-print"
            element={<PrintVendorClosingBalance />}
          />
          <Route
            path="weight-transactions-print"
            element={<WeightTransactionPrint />}
          />
          <Route
            path="transaction-images"
            element={<TransactionImagePrint />}
          />
        </Route>

        <Route path="/*" element={<Layout />}>
          <Route path="suspense-issues" element={<SuspenseIssueIndex />} />
          <Route path="create-suspense-issue" element={<SuspenseIssueForm />} />
          <Route
            path="update-suspense-issue/:id"
            element={<SuspenseIssueForm />}
          />
          <Route
            path="suspense-issue-details/:id"
            element={<SuspenseIssueDetails />}
          />
          <Route element={<SettlementLayout />}>
            <Route
              path="expense-settles-index"
              element={
                <SettlementPermission
                  permission={settlementPermissions.exSettle.read}
                >
                  <SettlementIndex />
                </SettlementPermission>
              }
            />
            <Route
              path="expense-settles"
              element={
                <SettlementPermission
                  permission={settlementPermissions.exSettle.create}
                >
                  <SettlementForm />
                </SettlementPermission>
              }
            />
            <Route
              path="update-expense-settle/:id"
              element={
                <SettlementPermission
                  permission={settlementPermissions.exSettle.create}
                >
                  <SettlementForm />
                </SettlementPermission>
              }
            />
            <Route
              path="expense-settles-index/:id"
              element={
                <SettlementPermission
                  permission={settlementPermissions.exSettle.read}
                >
                  <SettlementView />
                </SettlementPermission>
              }
            />
          </Route>
          <Route path="dashboard" element={<Dashboard />} />
          {/* Multi Dashbord  */}
          <Route path="gps-dashboard" element={<GpsDashboard />} />
          <Route path="account-dashboard" element={<AccountDashboard />} />
          <Route path="egg-dashboard" element={<EggDashboard />} />
          <Route path="feed-dashboard" element={<FeedDashboard />} />
          <Route path="chicks-dashboard" element={<ChicksDashboard />} />
          <Route path="live-bird-dashboard" element={<LiveBirdDashboard />} />
          {/* Multi Dashbord */}
          <Route path="ecommerce" element={<Ecommerce />} />
          <Route path="crm" element={<CrmPage />} />
          <Route path="project" element={<ProjectPage />} />
          <Route path="banking" element={<BankingPage />} />
          {/* App pages */}
          <Route path="todo" element={<TodoPage />} />
          <Route path="email" element={<EmailPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="projects" element={<ProjectPostPage />} />
          <Route path={"projects/:id"} element={<ProjectDetailsPage />} />
          <Route path="project-details" element={<ProjectDetailsPage />} />
          <Route path="kanban" element={<KanbanPage />} />
          <Route path="calender" element={<CalenderPage />} />
          {/* Components pages */}
          <Route path="button" element={<Button />} />
          <Route path="dropdown" element={<Dropdown />} />
          <Route path="badges" element={<Badges />} />
          <Route path="colors" element={<Colors />} />
          <Route path="typography" element={<Typography />} />
          <Route path="alert" element={<Alert />} />
          <Route path="progress-bar" element={<Progressbar />} />
          <Route path="card" element={<Card />} />
          <Route path="image" element={<Image />} />
          <Route path="Placeholder" element={<Placeholder />} />
          <Route path="tooltip-popover" element={<Tooltip />} />
          <Route path="modal" element={<Modal />} />
          <Route path="carousel" element={<Carousel />} />
          <Route path="Paginations" element={<Pagination />} />
          <Route path="tab-accordion" element={<TabsAc />} />
          <Route path="video" element={<Video />} />
          <Route path="input" element={<InputPage />} />
          <Route path="textarea" element={<TextareaPage />} />
          <Route path="checkbox" element={<CheckboxPage />} />
          <Route path="radio-button" element={<RadioPage />} />
          <Route path="switch" element={<SwitchPage />} />
          <Route path="input-group" element={<InputGroupPage />} />
          <Route path="input-layout" element={<InputlayoutPage />} />
          <Route path="input-mask" element={<InputMask />} />
          <Route path="form-validation" element={<FormValidation />} />
          <Route path="file-input" element={<FileInput />} />
          <Route path="form-repeater" element={<FormRepeater />} />
          <Route path="form-wizard" element={<FormWizard />} />
          <Route path="select" element={<SelectPage />} />
          <Route path="date-time-picker" element={<Flatpicker />} />
          <Route path="appex-chart" element={<AppexChartPage />} />
          <Route path="chartjs" element={<ChartJs />} />
          <Route path="recharts" element={<Recharts />} />
          <Route path="map" element={<MapPage />} />
          <Route path="table-basic" element={<BasicTablePage />} />
          <Route path="react-table" element={<TanstackTable />} />
          <Route path="invoice" element={<InvoicePage />} />
          <Route path="invoice-add" element={<InvoiceAddPage />} />
          <Route path="invoice-preview" element={<InvoicePreviewPage />} />
          <Route path="invoice-edit" element={<InvoiceEditPage />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="blank-page" element={<BlankPage />} />
          <Route path="blog" element={<BlogPage />} />
          <Route path="blog-details" element={<BlogDetailsPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="settings" element={<Settings />} />
          <Route path="profile" element={<Profile />} />
          <Route path="basic" element={<BasicWidget />} />
          <Route path="statistic" element={<StatisticWidget />} />
          <Route path="icons" element={<IconPage />} />
          <Route path="notifications" element={<NotificationPage />} />
          <Route path="changelog" element={<ChangelogPage />} />
          <Route path="products" element={<EcommercePage />} />
          <Route path="products/:id" element={<ProductDetails />} />
          <Route path="cart" element={<Cart />} />
          <Route path="wishlist" element={<Wishlist />} />
          <Route path="orders" element={<Orders />} />
          <Route path="order-details" element={<OrderDetails />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="add-product" element={<AddProduct />} />
          <Route path="edit-product" element={<EditProduct />} />
          <Route path="customers" element={<Customers />} />
          <Route path="sellers" element={<Sellers />} />
          <Route path="invoice-ecommerce" element={<InvoiceEPage />} />
          {/* Sales & Accounts pages */}
          <Route path="companies" element={<CompanyIndex />} />
          <Route path="sms" element={<SMSIndex />} />
          <Route path="sectors" element={<SectorIndex />} />
          <Route path="shifts" element={<ShiftsIndex />} />
          <Route path="departments" element={<DepartmentIndex />} />
          <Route path="designations" element={<DesignationIndex />} />
          <Route path="q-types" element={<QuantityTypeIndex />} />
          <Route path="employees" element={<EmployeesIndex />} />
          <Route path="employee-create" element={<EmployeeForm />} />
          <Route path="update-employee/:id" element={<EmployeeUpdate />} />
          <Route path="employee-details/:id" element={<EmployeeDetails />} />
          <Route
            path="sales-employees-flat"
            element={<SalesEmployeeFlatPage />}
          />

          <Route
            path="old-dealer-info/dealers"
            element={<LegacyDealerIndex />}
          />
          <Route path="dealers" element={<DealerIndex />} />
          <Route
            path="old-dealer-info/dealer-create"
            element={<LegacyDealerForm />}
          />
          <Route path="dealer-create" element={<DealerForm />} />
          <Route
            path="old-dealer-info/update-dealer/:id"
            element={<LegacyDealerUpdate />}
          />
          <Route path="update-dealer/:id" element={<DealerUpdate />} />
          <Route
            path="old-dealer-info/dealer-details/:id"
            element={<LegacyDealerDetails />}
          />
          <Route path="dealer-details/:id" element={<DealerDetails />} />
          <Route path="products-index" element={<ProductIndex />} />
          <Route path="product-create-form" element={<ProductForm />} />
          <Route path="update-product/:id" element={<ProductUpdate />} />
          <Route path="product-details/:id" element={<ProductDetail />} />
          <Route path="categories" element={<CategoryIndex />} />
          <Route path="sub-categories" element={<SubCategoryIndex />} />
          <Route path="child-categories" element={<ChildCategoryIndex />} />
          <Route path="units" element={<UnitIndex />} />
          <Route path="permissions" element={<PermissionsIndex />} />
          <Route path="roles" element={<Roles />} />
          <Route path="roles/:id" element={<RoleDetails />} />
          <Route path="update-role/:id" element={<RoleUpdate />} />
          <Route path="create-role" element={<CreateRole />} />
          <Route path="users" element={<UsersIndex />} />
          <Route path="user-details/:id" element={<UserDetails />} />
          <Route path="create-user" element={<CreateUser />} />
          <Route path="update-user/:id" element={<UpdateUser />} />
          <Route path="user-activity" element={<UserActivityIndex />} />
          <Route path="log-activity" element={<LogActivityIndex />} />
          <Route
            path="old-accounts/bank-lists"
            element={<LegacyBankListIndex />}
          />
          <Route
            path="old-accounts/bt-infos"
            element={<LegacyBankTransferIndex />}
          />
          <Route
            path="old-accounts/pr-infos"
            element={<LegacyPaymentReceiveIndex />}
          />
          <Route
            path="old-accounts/expenditure-vouchers"
            element={<LegacyExpenedDesertIndex />}
          />
          <Route
            path="old-accounts/payment-receive-reports"
            element={<LegacyPaymentReceiveReport />}
          />
          <Route
            path="old-accounts/expend-desert-reports"
            element={<LegacyExpendDesertReport />}
          />
          <Route
            path="old-accounts/pp-infos"
            element={<LegacyPaymentPayableIndex />}
          />
          <Route
            path="old-accounts/j-entries"
            element={<LegacyJournalEntryIndex />}
          />
          <Route
            path="old-accounts/b-ledgers"
            element={<LegacyBankLedgerIndex />}
          />
          <Route
            path="old-accounts/bank-c-balances"
            element={<LegacyBankClosingBalance />}
          />
          <Route
            path="old-accounts/all-chart-ledgers"
            element={<LegacyAllChartHeadLedgerIndex />}
          />
          <Route
            path="old-accounts/balance-sheets"
            element={<LegacyBalanceSheet />}
          />
          <Route
            path="old-accounts/trial-balances"
            element={<LegacyAccountTrialBalance />}
          />
          <Route
            path="old-accounts/chart-of-accounts"
            element={<LegacyChartOfAccounts />}
          />
          <Route path="bank-lists" element={<BankListIndex />} />
          <Route path="p-types" element={<PaymentTypeIndex />} />
          <Route
            path="old-egg-sales/sales-orders"
            element={<LegacySalesOrderIndex />}
          />
          <Route path="sales-orders" element={<SalesOrderIndex />} />
          <Route
            path="old-egg-sales/sales-order-create"
            element={<LegacySalesOrderForm />}
          />
          <Route path="sales-order-create" element={<SalesOrderForm />} />
          <Route
            path="old-egg-sales/sales-order-invoice"
            element={<LegacySalesOrderInvoice />}
          />
          <Route path="sales-order-invoice" element={<SalesOrderInvoice />} />
          <Route
            path="old-egg-sales/new-pos"
            element={<LegacyNewPOS />}
          />
          <Route path="new-pos" element={<NewPOS />} />
          <Route
            path="old-feed-sales/sales-order-delivery"
            element={<LegacySalesOrderDelivery />}
          />
          <Route path="sales-order-delivery" element={<SalesOrderDelivery />} />
          <Route
            path="old-egg-sales/update-sales-order/:id"
            element={<LegacySalesOrderUpdate />}
          />
          <Route path="update-sales-order/:id" element={<SalesOrderUpdate />} />
          <Route
            path="old-egg-sales/sales-order-details/:id"
            element={<LegacySalesOrderDetails />}
          />
          <Route
            path="sales-order-details/:id"
            element={<SalesOrderDetails />}
          />
          <Route
            path="old-egg-sales/sales-returns"
            element={<LegacySalesReturnIndex />}
          />
          <Route path="sales-returns" element={<SalesReturnIndex />} />
          <Route
            path="old-egg-sales/sales-return-create"
            element={<LegacySalesReturnForm />}
          />
          <Route path="sales-return-create" element={<SalesReturnForm />} />
          <Route
            path="old-egg-sales/update-sales-return/:id"
            element={<LegacySalesReturnUpdate />}
          />
          <Route
            path="update-sales-return/:id"
            element={<SalesReturnUpdate />}
          />
          <Route
            path="old-egg-sales/sales-return-details/:id"
            element={<LegacySalesReturnDetails />}
          />
          <Route
            path="sales-return-details/:id"
            element={<SalesReturnDetails />}
          />
          <Route
            path="old-egg-sales/sales-drafts"
            element={<LegacySalesDraftIndex />}
          />
          <Route path="sales-drafts" element={<SalesDraftIndex />} />
          <Route
            path="old-egg-sales/sales-bookings"
            element={<LegacySalesBookingIndex />}
          />
          <Route path="sales-bookings" element={<SalesBookingIndex />} />
          <Route
            path="old-egg-sales/sales-booking-create"
            element={<LegacySalesBookingForm />}
          />
          <Route path="sales-booking-create" element={<SalesBookingForm />} />
          <Route
            path="old-egg-sales/update-sales-booking/:id"
            element={<LegacySalesBookingUpdate />}
          />
          <Route
            path="update-sales-booking/:id"
            element={<SalesBookingUpdate />}
          />
          <Route
            path="old-egg-sales/sales-booking-details/:id"
            element={<LegacySalesBookingDetails />}
          />
          <Route
            path="sales-booking-details/:id"
            element={<SalesBookingDetails />}
          />
          <Route
            path="old-egg-inventory/farm-productions"
            element={<LegacyFarmEggProductionIndex />}
          />
          <Route path="farm-productions" element={<FarmEggProductionIndex />} />

          {/* feed route start here  */}
          {/* feed productions  */}
          <Route path="feed-productions" element={<FeedProductionIndex />} />
          <Route
            path="feed-production-create"
            element={<FeedProductionForm />}
          />
          <Route
            path="update-feed-production/:id"
            element={<FeedProductionUpdate />}
          />
          {/* feed transfers  */}

          <Route path="feed-transfers" element={<FeedTransferIndex />} />
          <Route path="feed-trans-create" element={<FeedTransferForm />} />
          <Route
            path="feed-transfer-details/:id"
            element={<FeedTransferDetails />}
          />
          <Route
            path="update-feed-transfer/:id"
            element={<FeedTransferUpdate />}
          />
          <Route
            path="feed-transfer-chalan"
            element={<FeedTransferChallan />}
          />

          {/* feed receives  */}
          <Route path="feed-receives" element={<FeedReceiveIndex />} />
          <Route path="feed-receive-create" element={<FeedReceiveForm />} />
          <Route
            path="update-feed-receive/:id"
            element={<FeedReceiveUpdate />}
          />
          <Route
            path="feed-receive-details/:id"
            element={<FeedReceiveDetails />}
          />
          {/* feed stock */}
          <Route path="feed-stocks" element={<FeedStockIndex />} />

          {/* feed production ledger */}
          <Route path="fp-ledgers" element={<FpLedgerIndex />} />

          {/* feed stock adjustments */}
          <Route
            path="feed-stock-adj-index"
            element={<FeedStockAdjustmentIndex />}
          />
          <Route
            path="create-feed-stock-adj"
            element={<FeedStockAdjustmentForm />}
          />
          <Route
            path="update-feed-stock-adj/:id"
            element={<FeedStockAdjustmentUpdate />}
          />
          <Route
            path="feed-stock-adj-details/:id"
            element={<FeedStockAdjustmentDetails />}
          />

          {/* feed commission route  */}
          <Route
            path="old-feed-sales/feed-commission-index"
            element={<LegacyFeedCommissionIndex />}
          />
          <Route
            path="feed-commission-index"
            element={<FeedCommissionIndex />}
          />
          <Route
            path="old-feed-sales/create-feed-commission"
            element={<LegacyFeedCommissionForm />}
          />
          <Route
            path="create-feed-commission"
            element={<FeedCommissionForm />}
          />
          <Route
            path="old-feed-sales/update-commission/:id"
            element={<LegacyFeedCommissionUpdate />}
          />
          <Route
            path="update-commission/:id"
            element={<FeedCommissionUpdate />}
          />
          <Route
            path="old-feed-sales/commission-details/:id"
            element={<LegacyFeedCommissionDetails />}
          />
          <Route
            path="commission-details/:id"
            element={<FeedCommissionDetails />}
          />

          {/* feed sales return route  */}
          <Route
            path="old-feed-sales/feed-sales-returns"
            element={<LegacyFeedSalesReturnIndex />}
          />
          <Route path="feed-sales-returns" element={<FeedSalesReturnIndex />} />
          <Route
            path="old-feed-sales/feed-sales-return-create"
            element={<LegacyFeedSalesReturnForm />}
          />
          <Route
            path="feed-sales-return-create"
            element={<FeedSalesReturnForm />}
          />
          <Route
            path="old-feed-sales/update-feed-sales-return/:id"
            element={<LegacyFeedSalesReturnUpdate />}
          />
          <Route
            path="update-feed-sales-return/:id"
            element={<FeedSalesReturnUpdate />}
          />
          <Route
            path="old-feed-sales/feed-sales-return-details/:id"
            element={<LegacyFeedSalesReturnDetails />}
          />
          <Route
            path="feed-sales-return-details/:id"
            element={<FeedSalesReturnDetails />}
          />
          {/*  feed booking route  */}
          <Route
            path="old-feed-sales/feed-bookings"
            element={<LegacyFeedBookingIndex />}
          />
          <Route path="feed-bookings" element={<FeedBookingIndex />} />
          <Route
            path="old-feed-sales/feed-booking-create"
            element={<LegacyFeedBookingForm />}
          />
          <Route path="feed-booking-create" element={<FeedBookingForm />} />
          <Route
            path="old-feed-sales/update-feed-booking/:id"
            element={<LegacyFeedBookingUpdate />}
          />
          <Route
            path="update-feed-booking/:id"
            element={<FeedBookingUpdate />}
          />
          <Route
            path="old-feed-sales/feed-booking-details/:id"
            element={<LegacyFeedBookingDetails />}
          />
          <Route
            path="feed-booking-details/:id"
            element={<FeedBookingDetails />}
          />

          {/* feed draft route  */}
          <Route
            path="old-feed-sales/feed-drafts"
            element={<LegacyFeedDraftIndex />}
          />
          <Route path="feed-drafts" element={<FeedDraftIndex />} />

          {/* feed order route  */}
          <Route
            path="old-feed-sales/feed-orders"
            element={<LegacyFeedOrderIndex />}
          />
          <Route path="feed-orders" element={<FeedOrderIndex />} />
          <Route
            path="old-feed-sales/feed-order-create"
            element={<LegacyFeedOrderForm />}
          />
          <Route path="feed-order-create" element={<FeedOrderForm />} />
          <Route
            path="old-feed-sales/update-feed-order/:id"
            element={<LegacyFeedOrderUpdate />}
          />
          <Route path="update-feed-order/:id" element={<FeedOrderUpdate />} />
          <Route
            path="old-feed-sales/feed-order-details/:id"
            element={<LegacyFeedOrderDetails />}
          />
          <Route path="feed-order-details/:id" element={<FeedOrderDetails />} />
          <Route
            path="old-feed-sales/feed-order-invoice"
            element={<LegacyFeedOrderInvoice />}
          />
          <Route path="feed-order-invoice" element={<FeedOrderInvoice />} />

          {/* feed delivery route  */}
          <Route path="feed-deliveries" element={<FeedDeliveryIndex />} />
          {/* feed sales report route  */}
          <Route
            path="f-del-c-balances"
            element={<FeedDealerClosingBalance />}
          />
          <Route path="f-del-ledgers" element={<FeedDealerLedgerIndex />} />
          <Route path="f-com-ledgers" element={<FeedCompanyLedgerIndex />} />
          <Route path="all-dealers-target" element={<DealerFeedReport />} />
          <Route path="feed-sale-total-report" element={<FeedSaleReport />} />
          <Route path="feed-depot-total-report" element={<FeedDepotReport />} />

          {/* labourInfo route  */}
          <Route path="lab-infos" element={<LabourInfoIndex />} />
          <Route path="lab-info-create" element={<LabourInfoForm />} />
          <Route path="update-lab-info/:id" element={<LabourInfoUpdate />} />

          {/* labourDetail route  */}
          <Route path="lab-details" element={<LabourDetailIndex />} />

          {/* labourPayment route  */}
          <Route path="lab-payments" element={<LabourPaymentIndex />} />
          <Route path="lab-payment-create" element={<LabourPaymentForm />} />
          <Route
            path="update-lab-payment/:id"
            element={<LabourPaymentUpdate />}
          />
          <Route
            path="payment-receive-reports"
            element={<PaymentReceiveReport />}
          />
          <Route
            path="expend-desert-reports"
            element={<ExpendDesertReport />}
          />

          {/* chicks route start here  */}
          {/* chicks productions  */}
          <Route
            path="chicks-productions"
            element={<ChicksProductionIndex />}
          />
          <Route
            path="chicks-production-create"
            element={<ChicksProductionForm />}
          />
          <Route
            path="update-chicks-production/:id"
            element={<ChicksProductionUpdate />}
          />
          <Route
            path="details-ch-pro/:id"
            element={<ChicksProductionDetails />}
          />
          {/* chicks production ledger */}
          <Route path="cp-ledgers" element={<CpLedgerIndex />} />

          {/* Chicks stock */}
          <Route path="chicks-stocks" element={<ChicksStockIndex />} />

          {/* chicks stock adjustments */}
          <Route
            path="chicks-stock-adj-index"
            element={<ChicksStockAdjustmentIndex />}
          />
          <Route
            path="create-chicks-stock-adj"
            element={<ChicksStockAdjustmentForm />}
          />
          <Route
            path="update-chicks-stock-adj/:id"
            element={<ChicksStockAdjustmentUpdate />}
          />
          <Route
            path="chicks-stock-adj-details/:id"
            element={<ChicksStockAdjustmentDetails />}
          />

          {/* chicks prices */}
          <Route path="chicks-price" element={<ChicksPriceIndex />} />
          <Route
            path="update-chicks-price/:id"
            element={<ChicksPriceUpdate />}
          />
          <Route
            path="chicks-price-details/:id"
            element={<ChicksPriceDetails />}
          />
          {/* chicks daily prices */}
          <Route
            path="chicks-daily-prices"
            element={<ChicksDailyPriceIndex />}
          />
          <Route path="chicks-dp-create" element={<ChicksDailyPriceForm />} />
          <Route
            path="chicks-dp-histories"
            element={<ChicksDailyPriceHistoryIndex />}
          />
          {/* chicks zones */}
          <Route path="c-zones" element={<ChicksZoneIndex />} />

          {/* chicks breeds */}
          <Route path="breeds" element={<BreedIndex />} />

          {/*  chicks booking route  */}

          <Route path="chicks-bookings" element={<ChicksBookingIndex />} />
          <Route path="chicks-booking-create" element={<ChicksBookingForm />} />
          <Route
            path="update-chicks-booking/:id"
            element={<ChicksBookingUpdate />}
          />
          <Route
            path="chicks-booking-details/:id"
            element={<ChicksBookingDetails />}
          />
          {/*  chicks sale route  */}
          <Route path="chicks-orders" element={<ChicksSaleIndex />} />
          <Route
  path="chicks-orders/:id"
  element={<ChicksOrderDetails />}
/>
          <Route path="chicks-sale-create" element={<ChickSalesPage />} />
          <Route path="chicks-order-invoice" element={<ChicksOrderInvoice />} />

          {/* chicks sales report route  */}
          <Route
            path="ch-del-c-balances"
            element={<ChicksDealerClosingBalance />}
          />
          <Route path="ch-del-ledgers" element={<ChicksDealerLedgerIndex />} />
          <Route path="ch-com-ledgers" element={<ChicksCompanyLedgerIndex />} />
          <Route
            path="ch-all-dealers-target"
            element={<DealerChicksReport />}
          />
          <Route
            path="chicks-sale-total-report"
            element={<ChicksSaleReport />}
          />
          <Route
            path="chicks-hatch-total-report"
            element={<ChicksHatchReport />}
          />
          <Route
            path="chicks-hatch-summery-report"
            element={<ChicksHatchSummeryReport />}
          />

          <Route
            path="old-egg-sales-reports/egg-sale-total-report"
            element={<LegacyEggTotalSaleReport />}
          />
          <Route
            path="egg-sale-total-report"
            element={<EggTotalSaleReport />}
          />

          <Route
            path="old-egg-sales-reports/egg-sale-period-report"
            element={<LegacyEggPeriodSaleReport />}
          />
          <Route
            path="egg-sale-period-report"
            element={<EggPeriodSaleReport />}
          />

          {/*  Vehicle,Driver,Route route  */}
          <Route path="vehicles" element={<VehicleIndex />} />
          <Route path="drivers" element={<DriverIndex />} />
          <Route path="routes" element={<RouteIndex />} />

          {/* chicks Distribution  */}
          <Route path="c-deliveries" element={<ChicksDeliveryIndex />} />
          <Route
  path="chicks-distribution-report"
  element={<DistributionReport />}
/>
          <Route path="cd-info" element={<DriverInfoCreate />} />
          <Route path="chicks-distribution" element={<DistributionPage />} />
          <Route
            path="c-delivery-challan"
            element={<ChicksDeliveryChallan />}
          />
          <Route
            path="c-delivery-invoice"
            element={<ChicksDeliveryInvoice />}
          />
          {/* chicks sales return route  */}
          <Route
            path="chicks-sales-returns"
            element={<ChicksSalesReturnIndex />}
          />

          <Route path="cs-return-create" element={<ChicksSalesReturnForm />} />
          <Route
            path="update-cs-return/:id"
            element={<ChicksSalesReturnUpdate />}
          />
          <Route
            path="cs-return-details/:id"
            element={<ChicksSalesReturnDetails />}
          />

          {/* chicks route end here  */}

          {/* liveBird & fertilizer & wastage order route  */}

          {/* liveBird */}
          {/* lb productions  */}
          <Route path="lb-productions" element={<LiveBirdProductionIndex />} />
          <Route
            path="lb-production-create"
            element={<LiveBirdProductionForm />}
          />
          <Route
            path="update-lb-production/:id"
            element={<LiveBirdProductionUpdate />}
          />
          {/* lb productions  */}
          {/* lb stock */}
          <Route path="lb-stocks" element={<LiveBirdStockIndex />} />
          {/* lb stock */}
          {/* lb order  */}
          <Route path="lb-orders" element={<LiveBirdOrderIndex />} />
          <Route path="lb-order-create" element={<LiveBirdOrderForm />} />
          <Route path="update-lb-order/:id" element={<LiveBirdUpdate />} />
          <Route path="lb-order-invoice" element={<LiveBirdOrderInvoice />} />
          {/* lb order  */}
          {/* lb production ledger */}
          <Route path="lb-ledgers" element={<LbLedgerIndex />} />
          {/* lb production ledger */}
          {/* lb sales return route  */}
          <Route path="lb-sales-returns" element={<LbSalesReturnIndex />} />
          <Route
            path="lb-sales-return-create"
            element={<LbSalesReturnForm />}
          />
          <Route
            path="update-lb-sales-return/:id"
            element={<LbSalesReturnUpdate />}
          />
          <Route
            path="lb-sales-return-details/:id"
            element={<LbSalesReturnDetails />}
          />

          {/* lb stock adjustments */}
          <Route
            path="lb-stock-adj-index"
            element={<LbStockAdjustmentIndex />}
          />
          <Route
            path="create-lb-stock-adj"
            element={<LbStockAdjustmentForm />}
          />
          <Route
            path="update-lb-stock-adj/:id"
            element={<LbStockAdjustmentUpdate />}
          />
          <Route
            path="lb-stock-adj-details/:id"
            element={<LbStockAdjustmentDetails />}
          />

          {/* lb sales return route  */}
          {/* lb report */}
          <Route path="lb-del-ledgers" element={<LbDealerLedgerIndex />} />
          <Route
            path="lb-del-c-balances"
            element={<LbDealerClosingBalance />}
          />
          {/* <Route path="all-lb-dealers-target" element={<DealerLbReport />} /> */}
          <Route path="lb-sale-total-report" element={<LbSaleReport />} />
          <Route path="lb-depot-total-report" element={<LbDepotReport />} />

          {/* lb report */}
          {/* fertilizer */}
          {/* fz productions  */}
          <Route
            path="fz-productions"
            element={<FertilizerProductionIndex />}
          />
          <Route
            path="fz-production-create"
            element={<FertilizerProductionForm />}
          />
          <Route
            path="update-fz-production/:id"
            element={<FertilizerProductionUpdate />}
          />
          {/* fz productions  */}
          {/* fz stock */}
          <Route path="fz-stocks" element={<FertilizerStockIndex />} />
          {/* fz stock */}
          {/* fz transfers  */}

          <Route path="fz-transfers" element={<FzTransferIndex />} />
          <Route path="fz-trans-create" element={<FzTransferForm />} />

          <Route path="update-fz-transfer/:id" element={<FzTransferUpdate />} />
          <Route path="fz-transfer-chalan" element={<FzTransferChallan />} />
          {/* fz transfers  */}
          {/* fz receives  */}
          <Route path="fz-receives" element={<FzReceiveIndex />} />
          <Route path="fz-receive-create" element={<FzReceiveForm />} />
          <Route path="update-fz-receive/:id" element={<FzReceiveUpdate />} />
          <Route path="fz-receive-details/:id" element={<FzReceiveDetails />} />
          {/* fz receives */}
          {/* fz order  */}
          <Route path="fz-orders" element={<FertilizerOrderIndex />} />
          <Route path="fz-order-create" element={<FertilizerOrderForm />} />
          <Route path="update-fz-order/:id" element={<FertilizerUpdate />} />
          <Route path="fz-order-invoice" element={<FertilizerOrderInvoice />} />
          {/* fz order  */}
          {/* fz  returns  */}
          <Route path="fz-sales-returns" element={<FzSalesReturnIndex />} />
          <Route
            path="fz-sales-return-create"
            element={<FzSalesReturnForm />}
          />
          <Route
            path="update-fz-sales-return/:id"
            element={<FzSalesReturnUpdate />}
          />
          <Route
            path="fz-sales-return-details/:id"
            element={<FzSalesReturnDetails />}
          />
          {/* fz  returns  */}
          {/* fz report */}
          <Route path="fz-del-ledgers" element={<FzDealerLedgerIndex />} />
          <Route
            path="fz-del-c-balances"
            element={<FzDealerClosingBalance />}
          />
          <Route path="all-fz-dealers-target" element={<DealerFzReport />} />
          <Route path="fz-sale-total-report" element={<FzSaleReport />} />
          <Route path="fz-depot-total-report" element={<FzDepotReport />} />

          {/* fz report */}

          {/* wastage */}
          {/* ws productions  */}
          <Route path="ws-productions" element={<WastageProductionIndex />} />
          <Route
            path="ws-production-create"
            element={<WastageProductionForm />}
          />
          <Route
            path="update-ws-production/:id"
            element={<WastageProductionUpdate />}
          />
          {/* ws productions  */}
          {/* ws stock */}
          <Route path="ws-stocks" element={<WastageStockIndex />} />
          {/* ws stock */}
          {/* ws production ledger */}
          <Route path="ws-ledgers" element={<WsLedgerIndex />} />
          {/* ws production ledger */}
          {/* ws order  */}
          <Route path="ws-orders" element={<WastageOrderIndex />} />
          <Route path="ws-order-create" element={<WastageOrderForm />} />
          <Route path="update-ws-order/:id" element={<WastageUpdate />} />
          <Route path="ws-order-invoice" element={<WastageOrderInvoice />} />
          {/* ws order  */}
          {/* ws report */}
          <Route path="ws-del-ledgers" element={<WsDealerLedgerIndex />} />
          <Route
            path="ws-del-c-balances"
            element={<WsDealerClosingBalance />}
          />
          {/* <Route path="all-ws-dealers-target" element={<DealerWsReport />} /> */}
          <Route path="ws-sale-total-report" element={<WsSaleReport />} />
          <Route path="ws-depot-total-report" element={<WsDepotReport />} />

          {/* ws report */}
          {/* liveBird & fertilizer & wastage route end here  */}
          <Route
            path="old-egg-inventory/farm-production-create"
            element={<LegacyFarmEggProductionForm />}
          />
          <Route
            path="farm-production-create"
            element={<FarmEggProductionForm />}
          />
          <Route
            path="old-egg-inventory/update-egg-production/:id"
            element={<LegacyFarmEggProductionUpdate />}
          />
          <Route
            path="update-egg-production/:id"
            element={<FarmEggProductionUpdate />}
          />
          <Route
            path="old-egg-inventory/ep-ledgers"
            element={<LegacyEpLedgerIndex />}
          />
          <Route path="ep-ledgers" element={<EpLedgerIndex />} />
          <Route
            path="old-egg-inventory/egg-transfers"
            element={<LegacyEggTransferIndex />}
          />
          <Route path="egg-transfers" element={<EggTransferIndex />} />
          <Route
            path="old-egg-inventory/egg-transfer-chalan"
            element={<LegacyEggTransferChallan />}
          />
          <Route path="egg-transfer-chalan" element={<EggTransferChallan />} />
          <Route
            path="old-egg-inventory/egg-trans-create"
            element={<LegacyEggTransferForm />}
          />
          <Route path="egg-trans-create" element={<EggTransferForm />} />
          <Route
            path="old-egg-inventory/update-egg-transfer/:id"
            element={<LegacyEggTransferUpdate />}
          />
          <Route
            path="update-egg-transfer/:id"
            element={<EggTransferUpdate />}
          />
          <Route
            path="old-egg-inventory/egg-transfer-details/:id"
            element={<LegacyEggTransferDetails />}
          />
          <Route
            path="egg-transfer-details/:id"
            element={<EggTransferDetails />}
          />
          <Route
            path="old-egg-inventory/egg-receives"
            element={<LegacyEggReceiveIndex />}
          />
          <Route path="egg-receives" element={<EggReceiveIndex />} />
          <Route
            path="old-egg-inventory/egg-receive-create"
            element={<LegacyEggReceiveForm />}
          />
          <Route path="egg-receive-create" element={<EggReceiveForm />} />
          <Route
            path="old-egg-inventory/update-egg-receive/:id"
            element={<LegacyEggReceiveUpdate />}
          />
          <Route path="update-egg-receive/:id" element={<EggReceiveUpdate />} />
          <Route
            path="old-egg-inventory/egg-receive-details/:id"
            element={<LegacyEggReceiveDetails />}
          />
          <Route
            path="egg-receive-details/:id"
            element={<EggReceiveDetails />}
          />
          <Route
            path="old-price-management/daily-prices"
            element={<LegacyDailyPriceIndex />}
          />
          <Route path="daily-prices" element={<DailyPriceIndex />} />
          <Route
            path="old-price-management/daily-price-create"
            element={<LegacyDailyPriceForm />}
          />
          <Route path="daily-price-create" element={<DailyPriceForm />} />
          <Route
            path="old-dealer-info/zones"
            element={<LegacyZoneIndex />}
          />
          <Route path="zones" element={<ZoneIndex />} />
          <Route
            path="old-egg-sales/discount-ledgers"
            element={<LegacyDiscountLedgerIndex />}
          />
          <Route path="discount-ledgers" element={<DiscountLedgerIndex />} />
          <Route
            path="old-price-management/daily-p-histories"
            element={<LegacyDailyPriceHistoryIndex />}
          />
          <Route
            path="daily-p-histories"
            element={<DailyPriceHistoryIndex />}
          />
          <Route
            path="old-egg-inventory/stock-adj"
            element={<LegacyStockAdjustmentForm />}
          />
          <Route path="stock-adj" element={<StockAdjustmentForm />} />
          <Route
            path="old-egg-inventory/stock-adj-index"
            element={<LegacyStockAdjustmentIndex />}
          />
          <Route path="stock-adj-index" element={<StockAdjustmentIndex />} />
          <Route
            path="old-egg-inventory/update-stock-adj/:id"
            element={<LegacyStockAdjustmentUpdate />}
          />
          <Route
            path="update-stock-adj/:id"
            element={<StockAdjustmentUpdate />}
          />
          <Route
            path="old-egg-inventory/stock-adj-details/:id"
            element={<LegacyStockAdjustmentDetails />}
          />
          <Route
            path="stock-adj-details/:id"
            element={<StockAdjustmentDetails />}
          />
          {/* <Route
            path='stock-adj-details/:adjId'
            element={<StockAdjustmentDetails />}
          /> */}
          <Route
            path="old-egg-inventory/egg-stocks"
            element={<LegacyEggStockIndex />}
          />
          <Route path="egg-stocks" element={<EggStockIndex />} />
          <Route path="egg-tenders" element={<EggTenderIndex />} />
          <Route path="egg-tender-create" element={<EggTenderForm />} />
          <Route path="update-egg-tender/:id" element={<EggTenderForm />} />
          <Route path="egg-tenders/:id/bids" element={<EggTenderBids />} />
          <Route path="egg-bids" element={<EggBidIndex mode="all" />} />
          <Route path="egg-sale-bids" element={<EggBidIndex mode="sale" />} />
          <Route path="egg-messages" element={<EggMessageIndex />} />
          <Route path="egg-sms-history" element={<EggSmsHistoryIndex />} />
          <Route
            path="old-egg-sales-reports/com-ledgers"
            element={<LegacyCompanyLedgerIndex />}
          />
          <Route path="com-ledgers" element={<CompanyLedgerIndex />} />
          <Route
            path="old-egg-sales-reports/del-ledgers"
            element={<LegacyDealerLedgerIndex />}
          />
          <Route path="del-ledgers" element={<DealerLedgerIndex />} />
          <Route
            path="all-chart-ledgers"
            element={<AllChartHeadLedgerIndex />}
          />
          <Route path="balance-sheets" element={<BalanceSheet />} />
          <Route path="trial-balances" element={<AccountTrialBalance />} />
          <Route path="chart-of-accounts" element={<ChartOfAccounts />} />
          <Route
            path="old-egg-sales-reports/del-c-balances"
            element={<LegacyDealerClosingBalance />}
          />
          <Route path="del-c-balances" element={<DealerClosingBalance />} />
          <Route path="b-ledgers" element={<BankLedgerIndex />} />
          <Route path="bt-infos" element={<BankTransferIndex />} />
          {accountsRoutes(
            "bt-info-create",
            <BankTransferForm />,
            <LegacyBankTransferForm />,
          )}
          {accountsRoutes(
            "update-bt-info/:id",
            <BankTransferUpdate />,
            <LegacyBankTransferUpdate />,
          )}

          <Route path="j-entries" element={<JournalEntryIndex />} />
          {accountsRoutes(
            "j-entries-create",
            <JournalEntryForm />,
            <LegacyJournalEntryForm />,
          )}
          {accountsRoutes(
            "update-jr-entries/:id",
            <JournalEntryUpdate />,
            <LegacyJournalEntryUpdate />,
          )}
          {accountsRoutes(
            "details-jr-entries/:id",
            <JournalEntryDetails />,
            <LegacyJournalEntryDetails />,
          )}

          {/* <Route
            path="expened-deserts"
            element={
              <ExpenedDesertAccess action="read">
                <ExpenedDesertIndex />
              </ExpenedDesertAccess>
            }
          />
          <Route
            path="expened-desert-create"
            element={
              <ExpenedDesertAccess action="create">
                <ExpenedDesertForm />
              </ExpenedDesertAccess>
            }
          />
          <Route
            path="update-expened-desert/:id"
            element={
              <ExpenedDesertAccess action="update">
                <ExpenedDesertUpdate />
              </ExpenedDesertAccess>
            }
          />
          <Route
            path="details-expened-desert/:id"
            element={
              <ExpenedDesertAccess action="read">
                <ExpenedDesertDetails />
              </ExpenedDesertAccess>
            }
          /> */}

          <Route path="expenditure-vouchers" element={<ExpenedDesertIndex />} />

          {accountsRoutes(
            "expenditure-vouchers/new",
            <ExpenedDesertForm />,
            <LegacyExpenedDesertForm />,
          )}

          {accountsRoutes(
            "expenditure-vouchers/:id/edit",
            <ExpenedDesertUpdate />,
            <LegacyExpenedDesertUpdate />,
          )}

          {accountsRoutes(
            "expenditure-vouchers/:id",
            <ExpenedDesertDetails />,
            <LegacyExpenedDesertDetails />,
          )}

          <Route path="pr-infos" element={<PaymentReceiveIndex />} />
          <Route path="old-pr-infos" element={<OldPaymentReceiveIndex />} />
          {accountsRoutes(
            "pr-info-create",
            <PaymentReceiveForm />,
            <LegacyPaymentReceiveForm />,
            true,
          )}
          {accountsRoutes(
            "update-pr-info/:id",
            <PaymentReceiveUpdate />,
            <LegacyPaymentReceiveUpdate />,
            true,
          )}
          {accountsRoutes(
            "details-pr-info/:id",
            <PaymentReceiveDetails />,
            <LegacyPaymentReceiveDetails />,
            true,
          )}

          <Route path="pp-infos" element={<PaymentPayableIndex />} />
          {accountsRoutes(
            "pp-info-create",
            <PaymentPayableForm />,
            <LegacyPaymentPayableForm />,
          )}
          {accountsRoutes(
            "update-pp-info/:id",
            <PaymentPayableUpdate />,
            <LegacyPaymentPayableUpdate />,
          )}
          {accountsRoutes(
            "details-pp-info/:id",
            <PaymentPayableDetails />,
            <LegacyPaymentPayableDetails />,
          )}
          <Route path="acc-class" element={<AccountClassIndex />} />
          <Route path="acc-groups" element={<AccountGroupIndex />} />
          <Route path="acc-sub-groups" element={<AccountSubGroupIndex />} />
          <Route path="acc-ledger-names" element={<AccountLedgerNameIndex />} />
          <Route path="flocks" element={<FlockIndex />} />
          <Route path="emp-sales-groups" element={<EmpSalesGroupIndex />} />
          <Route path="bank-c-balances" element={<BankClosingBalance />} />

          {/* Reports */}
          <Route
            path="old-all-sales-reports/emp-sales-reports"
            element={<LegacyEmployeeSalesDashboard />}
          />
          <Route
            path="emp-sales-reports"
            element={<EmployeeSalesDashboard />}
          />
          <Route path="chicks-reports" element={<ChicksReport />} />
          <Route path="egg-reports" element={<EggReport />} />
          <Route path="feed-reports" element={<FeedReport />} />
          <Route path="fertilizer-reports" element={<FertilizerReport />} />
          <Route path="live-bird-reports" element={<LiveBirdReport />} />
          <Route path="wastage-reports" element={<WastageReport />} />
          {/* <Route path="all-total-sales-reports" element={<TotalSaleReport />} /> */}
          <Route
            path="old-all-sales-reports/sales-performance-reports"
            element={<LegacySalesPerformanceReportPage />}
          />
          <Route
            path="sales-performance-reports"
            element={<SalesPerformanceReportPage />}
          />
          <Route
            path="old-all-sales-reports/dealer-sale-commission"
            element={<LegacyDealerSaleCommissionReport />}
          />
          <Route
            path="dealer-sale-commission"
            element={<DealerSaleCommissionReport />}
          />
          {/* Egg */}
          <Route
            path="old-all-sales-reports/egg-dealer-sale-report"
            element={<LegacyEggDealerSaleReport />}
          />
          <Route
            path="egg-dealer-sale-report"
            element={<EggDealerSaleReport />}
          />
          {/* Chicks */}
          <Route
            path="old-all-sales-reports/chicks-dealer-sale-report"
            element={<LegacyChicksDealerSaleReport />}
          />
          <Route
            path="chicks-dealer-sale-report"
            element={<ChicksDealerSaleReport />}
          />
          {/* Fertilizer */}
          <Route
            path="old-all-sales-reports/fz-dealer-sale-report"
            element={<LegacyFzDealerSaleReport />}
          />
          <Route
            path="fz-dealer-sale-report"
            element={<FzDealerSaleReport />}
          />
          {/* LiveBird */}
          <Route
            path="old-all-sales-reports/lb-dealer-sale-report"
            element={<LegacyLbDealerSaleReport />}
          />
          <Route
            path="lb-dealer-sale-report"
            element={<LbDealerSaleReport />}
          />
          {/* CullBird */}
          <Route
            path="old-all-sales-reports/cull-bird-dealer-sale-report"
            element={<LegacyCullBirdDealerSaleReport />}
          />
          <Route
            path="cull-bird-dealer-sale-report"
            element={<CullBirdDealerSaleReport />}
          />
          <Route
            path="reports-feed-zone-wise"
            element={<FeedZoneWiseReport />}
          />
          {/* lb transfers  */}
          <Route path="lb-transfers" element={<LbTransferIndex />} />
          <Route path="lb-trans-create" element={<LbTransferForm />} />
          <Route path="update-lb-transfer/:id" element={<LbTransferUpdate />} />
          <Route path="lb-transfer-chalan" element={<LbTransferChallan />} />

          {/* lb receives  */}
          <Route path="lb-receives" element={<LbReceiveIndex />} />
          <Route path="lb-receive-create" element={<LbReceiveForm />} />
          <Route path="update-lb-receive/:id" element={<LbReceiveUpdate />} />
          <Route path="lb-receive-details/:id" element={<LbReceiveDetails />} />

          {/* Sales Target Plan */}
          <Route
            path="old-employee-target-plan/sales-target-plans"
            element={<LegacySalesTargetPlanPage />}
          />
          <Route path="sales-target-plans" element={<SalesTargetPlanPage />} />
          <Route
            path="old-employee-target-plan/sales-target-plans/new"
            element={<LegacySalesTargetPlanPage />}
          />
          <Route
            path="sales-target-plans/new"
            element={<SalesTargetPlanPage />}
          />

          <Route
            path="old-employee-target-plan/sales-target-plans/:id/edit"
            element={<LegacySalesTargetPlanPage />}
          />
          <Route
            path="sales-target-plans/:id/edit"
            element={<SalesTargetPlanPage />}
          />
          <Route
            path="old-employee-target-plan/sales-target-plan-report"
            element={<LegacySalesTargetPlanReportPage />}
          />
          <Route
            path="sales-target-plan-report"
            element={<SalesTargetPlanReportPage />}
          />
          {/* vendor */}
          <Route
            path="old-vendor-reports/vendor-ledgers"
            element={<LegacyVendorLedgerIndex />}
          />
          <Route
            path="old-vendor-reports/vendor-c-balances"
            element={<LegacyVendorClosingBalance />}
          />
          <Route path="vendor-c-balances" element={<VendorClosingBalance />} />
          <Route path="vendor-ledgers" element={<VendorLedgerIndex />} />
          <Route
            path="weight-transactions"
            element={<WeightTransactionIndex />}
          />
          <Route
            path="weight-transactions-create"
            element={<WeightTransactionCreate />}
          />

          <Route
            path="weight-transactions/:id"
            element={<WeightTransactionView />}
          />
          <Route
            path="weight-transaction-edit/:id"
            element={<WeightTransactionEdit />}
          />
          <Route
            path="transaction-images"
            element={<TransactionImageIndex />}
          />

          <Route
            path="transaction-images-create"
            element={<TransactionImageCreate />}
          />

          <Route
            path="transaction-images/:id"
            element={<TransactionImageView />}
          />

          <Route
            path="transaction-images-edit/:id"
            element={<TransactionImageEdit />}
          />
          <Route
            path="officer-wise-feed-sales"
            element={<OfficerWiseFeedSalesReport />}
          />
          <Route path="hrsetting" element={<HrSettingIndex />} />
          <Route path="*" element={<Navigate to="/404" />} />
        </Route>
        <Route
          path="/404"
          element={
            <Suspense fallback={<Loading />}>
              <Error />
            </Suspense>
          }
        />
        <Route
          path="/coming-soon"
          element={
            <Suspense fallback={<Loading />}>
              <ComingSoonPage />
            </Suspense>
          }
        />
        <Route
          path="/under-construction"
          element={
            <Suspense fallback={<Loading />}>
              <UnderConstructionPage />
            </Suspense>
          }
        />
      </Routes>
    </main>
  );
}

export default App;
