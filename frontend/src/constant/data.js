import permissions from "./permissions";

export const menuItems = [
  {
    isHeadr: true,
    title: "menu",
  },
  {
    title: "Transactions",
    icon: "heroicons-outline:truck",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Suspense Issues",
        childlink: "suspense-issues",
        permission: permissions.suspenseIssue.read,
      },
      {
        childtitle: "Settlements & Expenses",
        childlink: "expense-settles-index",
        permission: permissions.exSettle.read,
      },
    ],
  },
  // {
  //   title: "DashBoard",
  //   icon: "heroicons-outline:home-modern",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "GPS Dashboard",
  //       childlink: "gps-dashboard",
  //       permission: permissions.gpsDashboard.read,
  //     },
  //     {
  //       childtitle: "Account Dashboard",
  //       childlink: "account-dashboard",
  //       permission: permissions.accDashboard.read,
  //     },
  //     {
  //       childtitle: "Chicks Sales",
  //       childlink: "chicks-dashboard",
  //       permission: permissions.chicksDashboard.read,
  //     },
  //     {
  //       childtitle: "Egg Sales Dashboard",
  //       childlink: "egg-dashboard",
  //       permission: permissions.eggDashboard.read,
  //     },
  //     {
  //       childtitle: "Feed & Fertilizer Sales",
  //       childlink: "feed-dashboard",
  //       permission: permissions.feedDashboard.read,
  //     },
  //     {
  //       childtitle: "Live & Cull Birds",
  //       childlink: "live-bird-dashboard",
  //       permission: permissions.liveBirdDashboard.read,
  //     },
  //   ],
  // },

  // {
  //   title: "DashBoard",
  //   icon: "heroicons-outline:home-modern",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "Account Dashboard",
  //       childlink: "account-dashboard",
  //       permission: permissions.accDashboard.read,
  //     },
  //     {
  //       childtitle: "Chicks Sales",
  //       childlink: "chicks-dashboard",
  //       permission: permissions.chicksDashboard.read,
  //     },
  //     {
  //       childtitle: "Egg Sales Dashboard",
  //       childlink: "egg-dashboard",
  //       permission: permissions.eggDashboard.read,
  //     },
  //     {
  //       childtitle: "Feed & Fertilizer Sales",
  //       childlink: "feed-dashboard",
  //       permission: permissions.feedDashboard.read,
  //     },
  //     {
  //       childtitle: "Live & Cull Birds",
  //       childlink: "live-bird-dashboard",
  //       permission: permissions.liveBirdDashboard.read,
  //     },
  //   ],
  // },
  {
    title: "Accounts",
    icon: "heroicons-outline:banknotes",
    // icon: 'heroicons-outline:user-plus',
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      // {
      //   childtitle: 'Employees',
      //   childlink: 'employees',
      //   permission: permissions.employee.read,
      // },
      {
        childtitle: "BankList",
        childlink: "old-accounts/bank-lists",
        permission: permissions.bankList.read,
      },
      {
        childtitle: "Bank Transfer",
        childlink: "old-accounts/bt-infos",
        permission: permissions.btInfo.read,
      },
      {
        childtitle: "Payment Received",
        childlink: "old-accounts/pr-infos",
        permission: permissions.prInfo.read,
      },
      {
        childtitle: "Expenditure Voucher",
        //childlink: "expened-deserts",
        childlink: "old-accounts/expenditure-vouchers",
        permission: permissions.expenedDesert.read,
        // Keep the entry discoverable until the backend permission is seeded.
        // public: true,
      },
      {
        childtitle: "Payment Received Report",
        childlink: "old-accounts/payment-receive-reports",
        permission: permissions.prReport.read,
      },
      {
        childtitle: "Expenditure Reports",
        childlink: "old-accounts/expend-desert-reports",
        permission: permissions.expendDesertReport.read,
        // public: true,
      },
      {
        childtitle: "Payment Payable",
        childlink: "old-accounts/pp-infos",
        permission: permissions.ppInfo.read,
      },
      {
        childtitle: "Journal Entry",
        childlink: "old-accounts/j-entries",
        permission: permissions.jEntry.read,
      },
      {
        childtitle: "Bank Ledger Report",
        childlink: "old-accounts/b-ledgers",
        permission: permissions.bankLedger.read,
      },
      {
        childtitle: "Bank Closing Report",
        childlink: "old-accounts/bank-c-balances",
        permission: permissions.bankClosing.read,
      },
      {
        childtitle: "ChartOfHead Ledger",
        childlink: "old-accounts/all-chart-ledgers",
        permission: permissions.chartLedger.read,
      },
      {
        childtitle: "Balance Sheet",
        childlink: "old-accounts/balance-sheets",
        permission: permissions.balanceSheet.read,
      },
      {
        childtitle: "Trial Balance",
        childlink: "old-accounts/trial-balances",
        permission: permissions.trialBalance.read,
      },
      {
        childtitle: "Chart of Accounts",
        childlink: "old-accounts/chart-of-accounts",
        permission: permissions.chartOfAccounts.read,
      },
    ],
  },
  // {
  //   title: "New Accounts",
  //   icon: "heroicons-outline:banknotes",
  //   // icon: 'heroicons-outline:user-plus',
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     // {
  //     //   childtitle: 'Employees',
  //     //   childlink: 'employees',
  //     //   permission: permissions.employee.read,
  //     // },
  //     {
  //       childtitle: "BankList",
  //       childlink: "bank-lists",
  //       permission: permissions.bankList.read,
  //     },
  //     {
  //       childtitle: "Bank Transfer",
  //       childlink: "bt-infos",
  //       permission: permissions.btInfo.read,
  //     },
  //     {
  //       childtitle: "Payment Received",
  //       childlink: "old-pr-infos",
  //       permission: permissions.prInfo.read,
  //     },
  //     {
  //       childtitle: "New Payment Received",
  //       childlink: "pr-infos",
  //       permission: permissions.prInfo.read,
  //     },
  //     {
  //       childtitle: "Expenditure Voucher",
  //       //childlink: "expened-deserts",
  //       childlink: "expenditure-vouchers",
  //       permission: permissions.expenedDesert.read,
  //       // Keep the entry discoverable until the backend permission is seeded.
  //       // public: true,
  //     },
  //     {
  //       childtitle: "Payment Received Report",
  //       childlink: "payment-receive-reports",
  //       permission: permissions.prReport.read,
  //     },
  //     {
  //       childtitle: "Expenditure Reports",
  //       childlink: "expend-desert-reports",
  //       permission: permissions.expendDesertReport.read,
  //       // public: true,
  //     },
  //     {
  //       childtitle: "Payment Payable",
  //       childlink: "pp-infos",
  //       permission: permissions.ppInfo.read,
  //     },
  //     {
  //       childtitle: "Journal Entry",
  //       childlink: "j-entries",
  //       permission: permissions.jEntry.read,
  //     },
  //     {
  //       childtitle: "Bank Ledger Report",
  //       childlink: "b-ledgers",
  //       permission: permissions.bankLedger.read,
  //     },
  //     {
  //       childtitle: "Bank Closing Report",
  //       childlink: "bank-c-balances",
  //       permission: permissions.bankClosing.read,
  //     },
  //     {
  //       childtitle: "ChartOfHead Ledger",
  //       childlink: "all-chart-ledgers",
  //       permission: permissions.chartLedger.read,
  //     },
  //     {
  //       childtitle: "Balance Sheet",
  //       childlink: "balance-sheets",
  //       permission: permissions.balanceSheet.read,
  //     },
  //     {
  //       childtitle: "Trial Balance",
  //       childlink: "trial-balances",
  //       permission: permissions.trialBalance.read,
  //     },
  //     {
  //       childtitle: "Chart of Accounts",
  //       childlink: "chart-of-accounts",
  //       permission: permissions.chartOfAccounts.read,
  //     },
  //   ],
  // },
  {
    title: "Vendor Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Vendor Ledger",
        childlink: "old-vendor-reports/vendor-ledgers",
        permission: permissions.vendorLedger.read,
      },
      {
        childtitle: "Vendor Closing Balance",
        childlink: "old-vendor-reports/vendor-c-balances",
        permission: permissions.vendorClosingBalance.read,
      },
    ],
  },
  // {
  //   title: "New Vendor Report",
  //   icon: "heroicons-outline:rectangle-stack",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "Vendor Ledger",
  //       childlink: "vendor-ledgers",
  //       permission: permissions.vendorLedger.read,
  //     },
  //     {
  //       childtitle: "Vendor Closing Balance",
  //       childlink: "vendor-c-balances",
  //       permission: permissions.vendorClosingBalance.read,
  //     },
  //   ],
  // },
  {
    title: "Dealer Info",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Zone",
        childlink: "old-dealer-info/zones",
        permission: permissions.zone.read,
      },
      {
        childtitle: "Dealer",
        childlink: "old-dealer-info/dealers",
        permission: permissions.dealer.read,
      },
       {
        childtitle: "Employee Sales Flat",
        childlink: "sales-employees-flat",
        permission: permissions.empSalesFlat.read,
      },
    ],
  },
  // {
  //   title: "New Dealer Info",
  //   icon: "heroicons-outline:rectangle-stack",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "Zone",
  //       childlink: "zones",
  //       permission: permissions.zone.read,
  //     },
  //     {
  //       childtitle: "Dealer",
  //       childlink: "dealers",
  //       permission: permissions.dealer.read,
  //     },
  //   ],
  // },
  {
    title: "Price Management",
    icon: "heroicons-outline:currency-dollar",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Daily Price",
        childlink: "old-price-management/daily-prices",
        permission: permissions.dailyPrice.read,
      },
      {
        childtitle: "Daily Price History",
        childlink: "old-price-management/daily-p-histories",
        permission: permissions.dailyPriceHistory.read,
      },
    ],
  },
  // {
  //   title: "New Price Management",
  //   icon: "heroicons-outline:currency-dollar",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "Daily Price",
  //       childlink: "daily-prices",
  //       permission: permissions.dailyPrice.read,
  //     },
  //     {
  //       childtitle: "Daily Price History",
  //       childlink: "daily-p-histories",
  //       permission: permissions.dailyPriceHistory.read,
  //     },
  //   ],
  // },
  {
    title: "Employee Target Plan",
    icon: "heroicons-outline:users",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Target Plan",
        childlink: "old-employee-target-plan/sales-target-plans",
        permission: permissions.salesTargetPlans.read,
      },
      {
        childtitle: "Target Plan Report",
        childlink: "old-employee-target-plan/sales-target-plan-report",
        permission: permissions.salesTargetPlanReport.read,
      },
    ],
  },
  // {
  //   title: "New Employee Target Plan",
  //   icon: "heroicons-outline:users",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "Target Plan",
  //       childlink: "sales-target-plans",
  //       permission: permissions.salesTargetPlans.read,
  //     },
  //     {
  //       childtitle: "Target Plan Report",
  //       childlink: "sales-target-plan-report",
  //       permission: permissions.salesTargetPlanReport.read,
  //     },
  //   ],
  // },
  {
    title: "All Sales Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Sales Person Report",
        childlink: "old-all-sales-reports/emp-sales-reports",
        permission: permissions.empSalesReport.read,
      },
      // {
      //   childtitle: "Employee Target Plan",
      //   childlink: "sales-target-plans",
      //   permission: permissions.salesTargetPlans.read,
      // },
      // {
      //   childtitle: "Target Plan Report",
      //   childlink: "sales-target-plan-report",
      //   permission: permissions.salesTargetPlanReport.read,
      // },
      {
        childtitle: "Total Sales Report",
        childlink: "old-all-sales-reports/sales-performance-reports",
        permission: permissions.empSalesReport.read,
      },
      {
        childtitle: "Egg Dealer Sales Report",
        childlink: "old-all-sales-reports/egg-dealer-sale-report",
        permission: permissions.allEggDelSalesReport.read,
      },
      {
        childtitle: "Feed Dealer Sales Report",
        childlink: "old-all-sales-reports/dealer-sale-commission",
        permission: permissions.allDelSalesReport.read,
      },

      {
        childtitle: "Chicks Dealer S Report",
        childlink: "old-all-sales-reports/chicks-dealer-sale-report",
        permission: permissions.allChicksDelSalesReport.read,
      },

      {
        childtitle: "Fertilizer Dealer S Report",
        childlink: "old-all-sales-reports/fz-dealer-sale-report",
        permission: permissions.allFzDelSalesReport.read,
      },

      {
        childtitle: "LiveBird Dealer S Report",
        childlink: "old-all-sales-reports/lb-dealer-sale-report",
        permission: permissions.allLbDelSalesReport.read,
      },

      {
        childtitle: "CullBird Dealer S Report",
        childlink: "old-all-sales-reports/cull-bird-dealer-sale-report",
        permission: permissions.allCbDelSalesReport.read,
      },

      // {
      //   childtitle: "Chick Report",
      //   childlink: "chicks-reports",
      //   permission: permissions.chickReport.read,
      // },
      // {
      //   childtitle: "Egg Report",
      //   childlink: "egg-reports",
      //   permission: permissions.eggReport.read,
      // },
      // {
      //   childtitle: "Feed Report",
      //   childlink: "feed-reports",
      //   permission: permissions.feedReport.read,
      // },
      // {
      //   childtitle: "Live Bird Report",
      //   childlink: "fertilizer-reports",
      //   permission: permissions.liveBirdReport.read,
      // },
      // {
      //   childtitle: "Fertilizer Report",
      //   childlink: "live-bird-reports",
      //   permission: permissions.fertilizerReport.read,
      // },
      // {
      //   childtitle: "Wastage Report",
      //   childlink: "wastage-reports",
      //   permission: permissions.wastageReport.read,
      // },
    ],
  },
  // {
  //   title: "New All Sales Report",
  //   icon: "heroicons-outline:rectangle-stack",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: "Sales Person Report",
  //       childlink: "emp-sales-reports",
  //       permission: permissions.empSalesReport.read,
  //     },
  //     // {
  //     //   childtitle: "Employee Target Plan",
  //     //   childlink: "sales-target-plans",
  //     //   permission: permissions.salesTargetPlans.read,
  //     // },
  //     // {
  //     //   childtitle: "Target Plan Report",
  //     //   childlink: "sales-target-plan-report",
  //     //   permission: permissions.salesTargetPlanReport.read,
  //     // },
  //     {
  //       childtitle: "Total Sales Report",
  //       childlink: "sales-performance-reports",
  //       permission: permissions.empSalesReport.read,
  //     },
  //     {
  //       childtitle: "Egg Dealer Sales Report",
  //       childlink: "egg-dealer-sale-report",
  //       permission: permissions.allEggDelSalesReport.read,
  //     },
  //     {
  //       childtitle: "Feed Dealer Sales Report",
  //       childlink: "dealer-sale-commission",
  //       permission: permissions.allDelSalesReport.read,
  //     },
  //
  //     {
  //       childtitle: "Chicks Dealer S Report",
  //       childlink: "chicks-dealer-sale-report",
  //       permission: permissions.allChicksDelSalesReport.read,
  //     },
  //
  //     {
  //       childtitle: "Fertilizer Dealer S Report",
  //       childlink: "fz-dealer-sale-report",
  //       permission: permissions.allFzDelSalesReport.read,
  //     },
  //
  //     {
  //       childtitle: "LiveBird Dealer S Report",
  //       childlink: "lb-dealer-sale-report",
  //       permission: permissions.allLbDelSalesReport.read,
  //     },
  //
  //     {
  //       childtitle: "CullBird Dealer S Report",
  //       childlink: "cull-bird-dealer-sale-report",
  //       permission: permissions.allCbDelSalesReport.read,
  //     },
  //
  //     // {
  //     //   childtitle: "Chick Report",
  //     //   childlink: "chicks-reports",
  //     //   permission: permissions.chickReport.read,
  //     // },
  //     // {
  //     //   childtitle: "Egg Report",
  //     //   childlink: "egg-reports",
  //     //   permission: permissions.eggReport.read,
  //     // },
  //     // {
  //     //   childtitle: "Feed Report",
  //     //   childlink: "feed-reports",
  //     //   permission: permissions.feedReport.read,
  //     // },
  //     // {
  //     //   childtitle: "Live Bird Report",
  //     //   childlink: "fertilizer-reports",
  //     //   permission: permissions.liveBirdReport.read,
  //     // },
  //     // {
  //     //   childtitle: "Fertilizer Report",
  //     //   childlink: "live-bird-reports",
  //     //   permission: permissions.fertilizerReport.read,
  //     // },
  //     // {
  //     //   childtitle: "Wastage Report",
  //     //   childlink: "wastage-reports",
  //     //   permission: permissions.wastageReport.read,
  //     // },
  //   ],
  // },

  // Group 1: Egg Sales, Egg Sales Report, Egg Inventory (light red theme)
  {
    title: "Egg Sales",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 1:
    bgColor: "rgba(239,68,68,0.1)", // a very light red background
    fontColor: "rgb(239,68,68)", // a deep red for text
    selectionColor: "rgba(239,68,68,0.2)", // slightly darker transparent red for selection
    child: [
      {
        childtitle: "Sales Booking",
        childlink: "old-egg-sales/sales-bookings",
        permission: permissions.salesBooking.read,
      },
      {
        childtitle: "Sales Order",
        childlink: "old-egg-sales/sales-orders",
        permission: permissions.salesOrder.read,
      },
      {
        childtitle: "Sales Return",
        childlink: "old-egg-sales/sales-returns",
        permission: permissions.salesReturn.read,
      },
      {
        childtitle: "Sales Draft",
        childlink: "old-egg-sales/sales-drafts",
        permission: permissions.salesDraft.read,
      },

      // {
      //   childtitle: "Farm Egg Stocks",
      //   childlink: "farm-stocks",
      //   permission: permissions.farmEggStock.read,
      // },
      // {
      //   childtitle: "Sp Egg Stock",
      //   childlink: "sp-stocks",
      //   permission: permissions.SpEggStock.read,
      // },
      {
        childtitle: "New POS",
        childlink: "old-egg-sales/new-pos",
        permission: permissions.newPos.read,
      },
      // {
      //   childtitle: 'Sales Order Delivery',
      //   childlink: 'sales-order-delivery',
      //   permission: permissions.salesOrderDelivery.read,
      // },
      {
        childtitle: "Discount Ledger",
        childlink: "old-egg-sales/discount-ledgers",
        permission: permissions.discountLedger.read,
      },
    ],
  },
  // {
  //   title: "New Egg Sales",
  //   //icon: 'heroicons-outline:sparkles',
  //   icon: "heroicons-outline:scale",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   // New style properties for group 1:
  //   bgColor: "rgba(239,68,68,0.1)", // a very light red background
  //   fontColor: "rgb(239,68,68)", // a deep red for text
  //   selectionColor: "rgba(239,68,68,0.2)", // slightly darker transparent red for selection
  //   child: [
  //     {
  //       childtitle: "Sales Booking",
  //       childlink: "sales-bookings",
  //       permission: permissions.salesBooking.read,
  //     },
  //     {
  //       childtitle: "Sales Order",
  //       childlink: "sales-orders",
  //       permission: permissions.salesOrder.read,
  //     },
  //     {
  //       childtitle: "Sales Return",
  //       childlink: "sales-returns",
  //       permission: permissions.salesReturn.read,
  //     },
  //     {
  //       childtitle: "Sales Draft",
  //       childlink: "sales-drafts",
  //       permission: permissions.salesDraft.read,
  //     },
  //
  //     // {
  //     //   childtitle: "Farm Egg Stocks",
  //     //   childlink: "farm-stocks",
  //     //   permission: permissions.farmEggStock.read,
  //     // },
  //     // {
  //     //   childtitle: "Sp Egg Stock",
  //     //   childlink: "sp-stocks",
  //     //   permission: permissions.SpEggStock.read,
  //     // },
  //     {
  //       childtitle: "New POS",
  //       childlink: "new-pos",
  //       permission: permissions.newPos.read,
  //     },
  //     // {
  //     //   childtitle: 'Sales Order Delivery',
  //     //   childlink: 'sales-order-delivery',
  //     //   permission: permissions.salesOrderDelivery.read,
  //     // },
  //     {
  //       childtitle: "Discount Ledger",
  //       childlink: "discount-ledgers",
  //       permission: permissions.discountLedger.read,
  //     },
  //   ],
  // },
  {
    title: "Egg Sales Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // Same style properties as Egg Sales (group 1)
    bgColor: "rgba(239,68,68,0.1)",
    fontColor: "rgb(239,68,68)",
    selectionColor: "rgba(239,68,68,0.2)",
    child: [
      {
        childtitle: "Company Ledger",
        childlink: "old-egg-sales-reports/com-ledgers",
        permission: permissions.comLedger.read,
      },
      {
        childtitle: "Dealer Ledger",
        childlink: "old-egg-sales-reports/del-ledgers",
        permission: permissions.delLedger.read,
      },
      {
        childtitle: "Dealer Closing Balance",
        childlink: "old-egg-sales-reports/del-c-balances",
        permission: permissions.delClosingBalance.read,
      },
      {
        childtitle: "Period Sale Report",
        childlink: "old-egg-sales-reports/egg-sale-period-report",
        permission: permissions.eggSalePeriodReport.read,
      },
      {
        childtitle: "Total Sale Report",
        childlink: "old-egg-sales-reports/egg-sale-total-report",
        permission: permissions.eggSaleTotalReport.read,
      },
    ],
  },
  // {
  //   title: "New Egg Sales Report",
  //   icon: "heroicons-outline:rectangle-stack",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   // Same style properties as Egg Sales (group 1)
  //   bgColor: "rgba(239,68,68,0.1)",
  //   fontColor: "rgb(239,68,68)",
  //   selectionColor: "rgba(239,68,68,0.2)",
  //   child: [
  //     {
  //       childtitle: "Company Ledger",
  //       childlink: "com-ledgers",
  //       permission: permissions.comLedger.read,
  //     },
  //     {
  //       childtitle: "Dealer Ledger",
  //       childlink: "del-ledgers",
  //       permission: permissions.delLedger.read,
  //     },
  //     {
  //       childtitle: "Dealer Closing Balance",
  //       childlink: "del-c-balances",
  //       permission: permissions.delClosingBalance.read,
  //     },
  //     {
  //       childtitle: "Period Sale Report",
  //       childlink: "egg-sale-period-report",
  //       permission: permissions.eggSalePeriodReport.read,
  //     },
  //     {
  //       childtitle: "Total Sale Report",
  //       childlink: "egg-sale-total-report",
  //       permission: permissions.eggSaleTotalReport.read,
  //     },
  //   ],
  // },
  {
    title: "Egg Inventory",
    icon: "heroicons-outline:rectangle-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // Same style properties as group 1
    bgColor: "rgba(239,68,68,0.1)",
    fontColor: "rgb(239,68,68)",
    selectionColor: "rgba(239,68,68,0.2)",
    child: [
      {
        childtitle: "Farm Egg Production",
        childlink: "old-egg-inventory/farm-productions",
        permission: permissions.farmEggProduction.read,
      },
      {
        childtitle: "Egg Production Ledger",
        childlink: "old-egg-inventory/ep-ledgers",
        permission: permissions.epLedger.read,
      },
      {
        childtitle: "Egg Transfer",
        childlink: "old-egg-inventory/egg-transfers",
        permission: permissions.eggTransfer.read,
      },
      {
        childtitle: "Egg Receive",
        childlink: "old-egg-inventory/egg-receives",
        permission: permissions.eggReceive.read,
      },
      {
        childtitle: "Egg Stock",
        childlink: "old-egg-inventory/egg-stocks",
        permission: permissions.eggStock.read,
      },
      {
        childtitle: "Egg Stock Adjustments",
        childlink: "old-egg-inventory/stock-adj-index",
        permission: permissions.stockAdjustment.read,
      },
    ],
  },
  // {
  //   title: "New Egg Inventory",
  //   icon: "heroicons-outline:rectangle-group",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   // Same style properties as group 1
  //   bgColor: "rgba(239,68,68,0.1)",
  //   fontColor: "rgb(239,68,68)",
  //   selectionColor: "rgba(239,68,68,0.2)",
  //   child: [
  //     {
  //       childtitle: "Farm Egg Production",
  //       childlink: "farm-productions",
  //       permission: permissions.farmEggProduction.read,
  //     },
  //     {
  //       childtitle: "Egg Production Ledger",
  //       childlink: "ep-ledgers",
  //       permission: permissions.epLedger.read,
  //     },
  //     {
  //       childtitle: "Egg Transfer",
  //       childlink: "egg-transfers",
  //       permission: permissions.eggTransfer.read,
  //     },
  //     {
  //       childtitle: "Egg Receive",
  //       childlink: "egg-receives",
  //       permission: permissions.eggReceive.read,
  //     },
  //     {
  //       childtitle: "Egg Stock",
  //       childlink: "egg-stocks",
  //       permission: permissions.eggStock.read,
  //     },
  //     {
  //       childtitle: "Egg Stock Adjustments",
  //       childlink: "stock-adj-index",
  //       permission: permissions.stockAdjustment.read,
  //     },
  //   ],
  // },
  // Egg tenders / bids / messages (same orange theme as the egg sales groups)
  {
    title: "Egg Tenders",
    icon: "heroicons-outline:document-text",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(239,68,68,0.1)",
    fontColor: "rgb(239,68,68)",
    selectionColor: "rgba(239,68,68,0.2)",
    child: [
      {
        childtitle: "Tenders",
        childlink: "egg-tenders",
        permission: permissions.eggTender.read,
      },
      {
        childtitle: "Add Tender",
        childlink: "egg-tender-create",
        permission: permissions.eggTender.create,
      },
    ],
  },
  {
    title: "Egg Bids",
    icon: "heroicons-outline:currency-dollar",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(239,68,68,0.1)",
    fontColor: "rgb(239,68,68)",
    selectionColor: "rgba(239,68,68,0.2)",
    child: [
      {
        childtitle: "All Bids",
        childlink: "egg-bids",
        permission: permissions.eggBid.read,
      },
      {
        childtitle: "Sale Bids",
        childlink: "egg-sale-bids",
        permission: permissions.eggBid.read,
      },
    ],
  },
  {
    title: "Egg Messages",
    icon: "heroicons-outline:chat-alt-2",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(239,68,68,0.1)",
    fontColor: "rgb(239,68,68)",
    selectionColor: "rgba(239,68,68,0.2)",
    child: [
      {
        childtitle: "Message List",
        childlink: "egg-messages",
        permission: permissions.eggMessage.read,
      },
      {
        childtitle: "SMS History",
        childlink: "egg-sms-history",
        permission: permissions.eggMessage.read,
      },
    ],
  },
  // Group 2: Feed Sales, Feed Inventory (light blue theme)
  {
    title: "Feed Sales",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:
    bgColor: "rgba(59,130,246,0.1)", // a light blue background
    fontColor: "rgb(59,130,246)", // deep blue text
    selectionColor: "rgba(59,130,246,0.2)", // darker transparent blue for selection
    child: [
      {
        childtitle: "Feed Booking",
        childlink: "old-feed-sales/feed-bookings",
        permission: permissions.feedBooking.read,
      },
      {
        childtitle: "Feed Order",
        childlink: "old-feed-sales/feed-orders",
        permission: permissions.feedOrder.read,
      },
      {
        childtitle: "Feed Sales Return",
        childlink: "old-feed-sales/feed-sales-returns",
        permission: permissions.feedSalesReturn.read,
      },
      {
        childtitle: "Feed Commission",
        childlink: "old-feed-sales/feed-commission-index",
        permission: permissions.feedCommission.read,
      },
      {
        childtitle: "Feed Draft",
        childlink: "old-feed-sales/feed-drafts",
        permission: permissions.feedDraft.read,
      },
      {
        childtitle: "Feed Order Delivery",
        childlink: "old-feed-sales/sales-order-delivery",
        permission: permissions.salesOrderDelivery.read,
      },
      // {
      //   childtitle: 'Feed Delivery',
      //   childlink: 'feed-deliveries',
      //   permission: permissions.feedDelivery.read,
      // },
    ],
  },
  // {
  //   title: "New Feed Sales",
  //   //icon: 'heroicons-outline:sparkles',
  //   icon: "heroicons-outline:scale",
  //   isOpen: true,
  //   hideFor: null,
  //   isHide: false,
  //   // New style properties for group 2:
  //   bgColor: "rgba(59,130,246,0.1)", // a light blue background
  //   fontColor: "rgb(59,130,246)", // deep blue text
  //   selectionColor: "rgba(59,130,246,0.2)", // darker transparent blue for selection
  //   child: [
  //     {
  //       childtitle: "Feed Booking",
  //       childlink: "feed-bookings",
  //       permission: permissions.feedBooking.read,
  //     },
  //     {
  //       childtitle: "Feed Order",
  //       childlink: "feed-orders",
  //       permission: permissions.feedOrder.read,
  //     },
  //     {
  //       childtitle: "Feed Sales Return",
  //       childlink: "feed-sales-returns",
  //       permission: permissions.feedSalesReturn.read,
  //     },
  //     {
  //       childtitle: "Feed Commission",
  //       childlink: "feed-commission-index",
  //       permission: permissions.feedCommission.read,
  //     },
  //     {
  //       childtitle: "Feed Draft",
  //       childlink: "feed-drafts",
  //       permission: permissions.feedDraft.read,
  //     },
  //     {
  //       childtitle: "Feed Order Delivery",
  //       childlink: "sales-order-delivery",
  //       permission: permissions.salesOrderDelivery.read,
  //     },
  //     // {
  //     //   childtitle: 'Feed Delivery',
  //     //   childlink: 'feed-deliveries',
  //     //   permission: permissions.feedDelivery.read,
  //     // },
  //   ],
  // },
  {
    title: "Feed Sales Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // Same style properties as Egg Sales (group 1)
    bgColor: "rgba(59,130,246,0.1)",
    fontColor: "rgb(59,130,246)",
    selectionColor: "rgba(59,130,246,0.2)",
    child: [
      {
        childtitle: "Company Ledger",
        childlink: "f-com-ledgers",
        permission: permissions.feedComLedger.read,
      },
      {
        childtitle: "Dealer Ledger",
        childlink: "f-del-ledgers",
        permission: permissions.feedDelLedger.read,
      },
      {
        childtitle: "Dealer Closing Balance",
        childlink: "f-del-c-balances",
        permission: permissions.feedDelClosingBalance.read,
      },
      {
        childtitle: "Dealer Feed Report",
        childlink: "all-dealers-target",
        permission: permissions.feedDelTargetReport.read,
      },
      {
        childtitle: "Detail Sale Report",
        childlink: "feed-sale-total-report",
        permission: permissions.feedSaleTotalReport.read,
      },
      {
        childtitle: "Total Sale Report",
        childlink: "feed-depot-total-report",
        permission: permissions.feedDepotTotalReport.read,
      },
      {
        childtitle: "Feed Zone Report",
        childlink: "reports-feed-zone-wise",
        permission: permissions.allFeedZoneSalesReport.read,
      },
      {
        childtitle: "Emplyee Feed Sales Rport",
        childlink: "officer-wise-feed-sales",
        permission: permissions.empZoneSalesReport.read,
      },
    ],
  },
  {
    title: "Feed Inventory",
    icon: "heroicons-outline:rectangle-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // Same style properties as group 2
    bgColor: "rgba(59,130,246,0.1)",
    fontColor: "rgb(59,130,246)",
    selectionColor: "rgba(59,130,246,0.2)",
    child: [
      {
        childtitle: "Feed Production",
        childlink: "feed-productions",
        permission: permissions.feedFarmProduction.read,
      },
      {
        childtitle: "Feed Production Ledger",
        childlink: "fp-ledgers",
        permission: permissions.fpLedger.read,
      },
      {
        childtitle: "Feed Transfer",
        childlink: "feed-transfers",
        permission: permissions.feedTransfer.read,
      },
      {
        childtitle: "Feed Receive",
        childlink: "feed-receives",
        permission: permissions.feedReceive.read,
      },
      {
        childtitle: "Feed Stock",
        childlink: "feed-stocks",
        permission: permissions.feedStock.read,
      },
      {
        childtitle: "Feed Stock Adjustments",
        childlink: "feed-stock-adj-index",
        permission: permissions.feedStockAdjustment.read,
      },
    ],
  },
  {
    title: "C Price Management",
    icon: "heroicons-outline:currency-dollar",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:
    bgColor: "rgba(34,197,94,0.1)",
    fontColor: "rgb(34,197,94)",
    selectionColor: "rgba(34,197,94,0.2)",
    child: [
      {
        childtitle: "Chicks Daily Price",
        childlink: "chicks-daily-prices",
        permission: permissions.chicksDailyPrice.read,
      },
      {
        childtitle: "Chicks D Price History",
        childlink: "chicks-dp-histories",
        permission: permissions.chicksDailyPriceHistory.read,
      },
      {
        childtitle: "Chicks Zone",
        childlink: "c-zones",
        permission: permissions.chicksZone.read,
      },
    ],
  },
  {
    title: "Chicks Sales",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:
    bgColor: "rgba(34,197,94,0.1)",
    fontColor: "rgb(34,197,94)",
    selectionColor: "rgba(34,197,94,0.2)",
    child: [
      {
        childtitle: "Chicks Price",
        childlink: "chicks-price",
        permission: permissions.chicksPrice.read,
      },
      {
        childtitle: "Chicks Booking",
        childlink: "chicks-bookings",
        permission: permissions.chicksBooking.read,
      },
      {
        childtitle: "Chicks Sales",
        childlink: "chicks-orders",
        permission: permissions.chicksSale.read,
      },
      {
        childtitle: "Chicks Sales Return",
        childlink: "chicks-sales-returns",
        permission: permissions.chicksSalesReturn.read,
      },
    ],
  },
  {
    title: "Chicks Sales Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // Same style properties as Egg Sales (group 1)
    bgColor: "rgba(34,197,94,0.1)",
    fontColor: "rgb(34,197,94)",
    selectionColor: "rgba(34,197,94,0.2)",
    child: [
      {
        childtitle: "Company Ledger",
        childlink: "ch-com-ledgers",
        permission: permissions.chicksComLedger.read,
      },
      {
        childtitle: "Dealer Ledger",
        childlink: "ch-del-ledgers",
        permission: permissions.chicksDelLedger.read,
      },
      {
        childtitle: "Dealer Closing Balance",
        childlink: "ch-del-c-balances",
        permission: permissions.chicksDelClosingBalance.read,
      },
      {
        childtitle: "Dealer Chicks Report",
        childlink: "ch-all-dealers-target",
        permission: permissions.chicksDelTargetReport.read,
      },
      {
        childtitle: "Detail Sale Report",
        childlink: "chicks-sale-total-report",
        permission: permissions.chicksSaleTotalReport.read,
      },
      {
        childtitle: "Total Sale Report",
        childlink: "chicks-hatch-total-report",
        permission: permissions.chicksHatchTotalReport.read,
      },
    ],
  },
  {
    title: "Chicks Inventory",
    icon: "heroicons-outline:rectangle-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // Same style properties as group 2
    bgColor: "rgba(34,197,94,0.1)",
    fontColor: "rgb(34,197,94)",
    selectionColor: "rgba(34,197,94,0.2)",
    child: [
      {
        childtitle: "Chicks Production",
        childlink: "chicks-productions",
        permission: permissions.chicksFarmProduction.read,
      },
      {
        childtitle: "Chicks Production Ledger",
        childlink: "cp-ledgers",
        permission: permissions.cpLedger.read,
      },
      {
        childtitle: "Chick Stock",
        childlink: "chicks-stocks",
        permission: permissions.chicksStock.read,
      },
      {
        childtitle: "Chicks Stock Adjustments",
        childlink: "chicks-stock-adj-index",
        permission: permissions.chicksStockAdjustment.read,
      },
    ],
  },
  {
    title: "Chicks Distribution",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:truck",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:
    bgColor: "rgba(34,197,94,0.1)",
    fontColor: "rgb(34,197,94)",
    selectionColor: "rgba(34,197,94,0.2)",
    child: [
      {
        childtitle: "Chicks Distribution",
        childlink: "c-deliveries",
        permission: permissions.chicksDistribution.read,
      },
      {
        childtitle: "Distribution Challan",
        childlink: "c-delivery-challan",
        permission: permissions.chicksDistribution.read,
      },
      {
        childtitle: "Distribution Invoice",
        childlink: "c-delivery-invoice",
        permission: permissions.chicksDistribution.read,
      },
      {
        childtitle: "Hatch Delivery Summery",
        childlink: "chicks-hatch-summery-report",
        permission: permissions.chicksDistribution.read,
      },
      {
        childtitle: "Vehicle",
        childlink: "vehicles",
        permission: permissions.chicksVehicle.read,
      },
      {
        childtitle: "Driver",
        childlink: "drivers",
        permission: permissions.chicksDriver.read,
      },
      {
        childtitle: "Road",
        childlink: "routes",
        permission: permissions.chicksRoute.read,
      },
    ],
  },
  {
    title: "Live & Cull Bird Sales",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:
    bgColor: "rgba(99, 102, 241, 0.10)",
    fontColor: "rgb(124, 58, 237)",
    selectionColor: "rgba(59, 130, 246, 0.22)",
    child: [
      {
        childtitle: "Live & Cull Bird Order",
        childlink: "lb-orders",
        permission: permissions.liveBirdOrder.read,
      },
      {
        childtitle: "Live & Cull Bird Return",
        childlink: "lb-sales-returns",
        permission: permissions.liveBirdSalesReturn.read,
      },
    ],
  },
  {
    title: "Live&Cull Bird Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(99, 102, 241, 0.10)",
    fontColor: "rgb(124, 58, 237)",
    selectionColor: "rgba(59, 130, 246, 0.22)",
    child: [
      {
        childtitle: "Dealer Ledger",
        childlink: "lb-del-ledgers",
        permission: permissions.liveBirdDelLedger.read,
      },
      {
        childtitle: "Dealer Closing Balance",
        childlink: "lb-del-c-balances",
        permission: permissions.liveBirdDelClosingBalance.read,
      },
      // {
      //   childtitle: "Dealer Fertilizer Report",
      //   childlink: "all-lb-dealers-target",
      //   permission: permissions.liveBirdDelTargetReport.read,
      // },
      {
        childtitle: "Detail Sale Report",
        childlink: "lb-sale-total-report",
        permission: permissions.liveBirdSaleTotalReport.read,
      },
      {
        childtitle: "Total Sale Report",
        childlink: "lb-depot-total-report",
        permission: permissions.liveBirdDepotTotalReport.read,
      },
    ],
  },
  {
    title: "Live & Cull Inventory",
    icon: "heroicons-outline:rectangle-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(99, 102, 241, 0.10)",
    fontColor: "rgb(124, 58, 237)",
    selectionColor: "rgba(59, 130, 246, 0.22)",
    child: [
      {
        childtitle: "Live & Cull Bird Production",
        childlink: "lb-productions",
        permission: permissions.liveBirdFarmProduction.read,
      },
      {
        childtitle: "Live & Cull Bird Stock",
        childlink: "lb-stocks",
        permission: permissions.liveBirdStock.read,
      },
      {
        childtitle: "Live & Cull Bird Ledger",
        childlink: "lb-ledgers",
        permission: permissions.liveBirdLedger.read,
      },
      {
        childtitle: "Live & Cull Bird Transfer",
        childlink: "lb-transfers",
        permission: permissions.lbTransfer.read,
      },
      {
        childtitle: "Live & Cull Bird Receive",
        childlink: "lb-receives",
        permission: permissions.lbReceive.read,
      },
      {
        childtitle: "Live & Cull stock Adj",
        childlink: "lb-stock-adj-index",
        permission: permissions.lbStockAdjustment.read,
      },
    ],
  },
  {
    title: "Fertilizer Sales",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:
    bgColor: "rgba(20, 184, 166, 0.10)",
    fontColor: "rgb(13, 148, 136)",
    selectionColor: "rgba(16, 185, 129, 0.22)",
    child: [
      {
        childtitle: "Fertilizer Order",
        childlink: "fz-orders",
        permission: permissions.fertilizerOrder.read,
      },
      {
        childtitle: "Fertilizer Return",
        childlink: "fz-sales-returns",
        permission: permissions.fertilizerReturn.read,
      },
    ],
  },
  {
    title: "Fertilizer Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(20, 184, 166, 0.10)",
    fontColor: "rgb(13, 148, 136)",
    selectionColor: "rgba(16, 185, 129, 0.22)",
    child: [
      {
        childtitle: "Dealer Ledger",
        childlink: "fz-del-ledgers",
        permission: permissions.fertilizerDelLedger.read,
      },
      {
        childtitle: "Dealer Closing Balance",
        childlink: "fz-del-c-balances",
        permission: permissions.fertilizerDelClosingBalance.read,
      },
      {
        childtitle: "Dealer Fertilizer Report",
        childlink: "all-fz-dealers-target",
        permission: permissions.fertilizerDelTargetReport.read,
      },
      {
        childtitle: "Detail Sale Report",
        childlink: "fz-sale-total-report",
        permission: permissions.fertilizerSaleTotalReport.read,
      },
      {
        childtitle: "Total Sale Report",
        childlink: "fz-depot-total-report",
        permission: permissions.fertilizerDepotTotalReport.read,
      },
    ],
  },
  {
    title: "Fertilizer Inventory",
    icon: "heroicons-outline:rectangle-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(20, 184, 166, 0.10)",
    fontColor: "rgb(13, 148, 136)",
    selectionColor: "rgba(16, 185, 129, 0.22)",
    child: [
      {
        childtitle: "Fertilizer Production",
        childlink: "fz-productions",
        permission: permissions.fertilizerProduction.read,
      },
      {
        childtitle: "Fertilizer Stock",
        childlink: "fz-stocks",
        permission: permissions.fertilizerStock.read,
      },

      {
        childtitle: "Fertilizer Transfer",
        childlink: "fz-transfers",
        permission: permissions.fertilizerTransfer.read,
      },
      {
        childtitle: "Fertilizer Receive",
        childlink: "fz-receives",
        permission: permissions.fertilizerReceive.read,
      },

      {
        childtitle: "Stock Adjustments",
        childlink: "fz-stock-adj-index",
        permission: permissions.fertilizerStockAdjustment.read,
      },
    ],
  },
  {
    title: "Wastage Inventory",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:

    bgColor: "rgba(255, 99, 71, 0.10)",
    fontColor: "rgba(255, 160, 80, 1)",
    selectionColor: "rgba(255, 99, 71, 0.35)",
    child: [
      {
        childtitle: "Wastage Production",
        childlink: "ws-productions",
        permission: permissions.wastageFarmProduction.read,
      },
      {
        childtitle: "Wastage Stock",
        childlink: "ws-stocks",
        permission: permissions.wastageStock.read,
      },
      {
        childtitle: "Wastage Ledger",
        childlink: "ws-ledgers",
        permission: permissions.wastageLedger.read,
      },
    ],
  },
  {
    title: "Wastage & Services",
    //icon: 'heroicons-outline:sparkles',
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    // New style properties for group 2:

    bgColor: "rgba(255, 99, 71, 0.10)",
    fontColor: "rgba(255, 160, 80, 1)",
    selectionColor: "rgba(255, 99, 71, 0.35)",
    child: [
      {
        childtitle: "W & S Sales",
        childlink: "ws-orders",
        permission: permissions.wastageOrder.read,
      },
    ],
  },
  {
    title: "Wastage Report",
    icon: "heroicons-outline:rectangle-stack",
    isOpen: true,
    hideFor: null,
    isHide: false,
    bgColor: "rgba(255, 99, 71, 0.10)",
    fontColor: "rgba(255, 160, 80, 1)",
    selectionColor: "rgba(255, 99, 71, 0.35)",
    child: [
      {
        childtitle: "Dealer Ledger",
        childlink: "ws-del-ledgers",
        permission: permissions.wastageDelLedger.read,
      },
      {
        childtitle: "Dealer Closing Balance",
        childlink: "ws-del-c-balances",
        permission: permissions.wastageDelClosingBalance.read,
      },
      // {
      //   childtitle: "Dealer Fertilizer Report",
      //   childlink: "all-ws-dealers-target",
      //   permission: permissions.wastageDelTargetReport.read,
      // },
      {
        childtitle: "Detail Sale Report",
        childlink: "ws-sale-total-report",
        permission: permissions.wastageSaleTotalReport.read,
      },
      {
        childtitle: "Total Sale Report",
        childlink: "ws-depot-total-report",
        permission: permissions.wastageDepotTotalReport.read,
      },
    ],
  },

  {
    title: "Labour Management",
    icon: "heroicons-outline:user-group",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Labour Info",
        childlink: "lab-infos",
        permission: permissions.labInfo.read,
      },
      {
        childtitle: "Labour Detail",
        childlink: "lab-details",
        permission: permissions.labDetail.read,
      },
      {
        childtitle: "Labour Payment",
        childlink: "lab-payments",
        permission: permissions.labPayment.read,
      },
    ],
  },
  {
    title: "Accounts Settings",
    icon: "heroicons-outline:cube-transparent",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Account Class",
        childlink: "acc-class",
        permission: permissions.accClass.read,
      },
      {
        childtitle: "Account Group",
        childlink: "acc-groups",
        permission: permissions.accGroup.read,
      },
      {
        childtitle: "Account SubGroup",
        childlink: "acc-sub-groups",
        permission: permissions.accSubGroup.read,
      },
      {
        childtitle: "Account Ledger Name",
        childlink: "acc-ledger-names",
        permission: permissions.accLedgerName.read,
      },
    ],
  },
  {
    title: "Weight Scale",
    icon: "heroicons-outline:scale",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Weight Transactions",
        childlink: "weight-transactions",
        permission: permissions.weightTransactions.read,
      },
      {
        childtitle: "Transactions Image",
        childlink: "transaction-images",
        permission: permissions.transactionsImage.read,
      },
    ],
  },
  {
    title: "Sales Settings",
    icon: "heroicons-outline:cog",
    isOpen: true,
    hideFor: null,
    isHide: false,
    child: [
      {
        childtitle: "Sales Point",
        childlink: "sectors",
        permission: permissions.sector.read,
      },
      {
        childtitle: "Product",
        childlink: "products-index",
        permission: permissions.product.read,
      },
      {
        childtitle: "Category",
        childlink: "categories",
        permission: permissions.category.read,
      },
      {
        childtitle: "Sub Category",
        childlink: "sub-categories",
        permission: permissions.subCategory.read,
      },
      {
        childtitle: "Child Category",
        childlink: "child-categories",
        permission: permissions.childCategory.read,
      },
      {
        childtitle: "Flock",
        childlink: "flocks",
        permission: permissions.flock.read,
      },
      {
        childtitle: "Breed",
        childlink: "breeds",
        permission: permissions.breed.read,
      },
      {
        childtitle: "Unit",
        childlink: "units",
        permission: permissions.unit.read,
      },
      {
        childtitle: "Payment Type",
        childlink: "p-types",
        permission: permissions.paymentType.read,
      },
      {
        childtitle: "Quantity Type",
        childlink: "q-types",
        permission: permissions.quantityType.read,
      },
    ],
  },
  {
    title: "Settings",
    icon: "heroicons-outline:cog-6-tooth",
    isOpen: true,
    hideFor: "!admin",
    isHide: false,
    child: [
      {
        childtitle: "Companies",
        childlink: "companies",
        permission: permissions.company.read,
      },
      {
        childtitle: "Departments",
        childlink: "departments",
        permission: permissions.department.read,
      },
      {
        childtitle: "Designations",
        childlink: "designations",
        permission: permissions.designation.read,
      },
      {
        childtitle: "Account Setting",
        childlink: "accsetting",
        // permission: permissions.accSetting.read
      },
      {
        childtitle: "Sales Setting",
        childlink: "salesetting",
        // permission: permissions.saleSetting.read
      },
    ],
  },
  {
    title: "User & Admin",
    icon: "heroicons-outline:user",
    isOpen: true,
    hideFor: "!admin",
    isHide: false,
    child: [
      {
        childtitle: "Permissions",
        childlink: "permissions",
        permission: permissions.permissions.read,
      },
      {
        childtitle: "Roles",
        childlink: "roles",
        permission: permissions.roles.read,
      },
      {
        childtitle: "Users",
        childlink: "users",
        permission: permissions.user.read,
      },
      {
        childtitle: "Employee Sales Group",
        childlink: "emp-sales-groups",
        permission: permissions.empSalesGroup.read,
      },
      // {
      //   childtitle: 'Create User',
      //   childlink: 'create-user',
      //   permission: permissions.user.create
      // },
      // {
      //   childtitle: 'Update User',
      //   childlink: 'update-user/0',
      //   permission: permissions.user.update
      // },
      {
        childtitle: "User Activity",
        childlink: "user-activity",
        permission: permissions.userActivity.read,
      },
      {
        childtitle: "Log Activity",
        childlink: "log-activity",
        permission: permissions.logActivity.read,
      },
    ],
  },

  // {
  //   title: 'Settings',
  //   icon: 'heroicons-outline:cog-6-tooth',
  //   isOpen: true,
  //   hideFor: '!admin',
  //   isHide: false,
  //   child: [
  //     {
  //       childtitle: 'SMS',
  //       childlink: 'sms',
  //       permission: permissions.sms.read,
  //       childicon: 'heroicons:wrench-screwdriver'
  //     }
  //   ]
  // }
];

export const topMenu = [
  {
    title: "Dashboard",
    icon: "heroicons-outline:home",
    link: "/app/home",
    child: [
      {
        childtitle: "Egg Sales Dashboard",
        childlink: "egg-dashboard",
        childicon: "heroicons:shopping-cart",
      },
      {
        childtitle: "Feed Sales Dashboard",
        childlink: "feed-dashboard",
        childicon: "heroicons:shopping-cart",
      },
      {
        childtitle: "Chicks Sales Dashboard",
        childlink: "chicks-dashboard",
        childicon: "heroicons:shopping-cart",
      },
      // {
      //   childtitle: "CRM Dashboard",
      //   childlink: "crm",
      //   childicon: "ri:customer-service-2-fill",
      // },
      // {
      //   childtitle: "Banking Dashboard",
      //   childlink: "banking",
      //   childicon: "heroicons:wrench-screwdriver",
      // },
    ],
  },
  {
    title: "App",
    icon: "heroicons-outline:chip",
    link: "/app/home",
    child: [
      {
        childtitle: "Calendar",
        childlink: "calender",
        childicon: "heroicons-outline:calendar",
      },
      {
        childtitle: "Kanban",
        childlink: "kanban",
        childicon: "heroicons-outline:view-boards",
      },
      {
        childtitle: "Todo",
        childlink: "todo",
        childicon: "heroicons-outline:clipboard-check",
      },
      {
        childtitle: "Projects",
        childlink: "projects",
        childicon: "heroicons-outline:document",
      },
    ],
  },
  {
    title: "Pages",
    icon: "heroicons-outline:view-boards",
    link: "/app/home",
    megamenu: [
      {
        megamenutitle: "Authentication",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "Signin One",
            m_childlink: "/",
          },
          {
            m_childtitle: "Signin Two",
            m_childlink: "/login2",
          },
          {
            m_childtitle: "Signin Three",
            m_childlink: "/login3",
          },
          {
            m_childtitle: "Signup One",
            m_childlink: "/register",
          },
          {
            m_childtitle: "Signup Two",
            m_childlink: "/register/register2",
          },
          {
            m_childtitle: "Signup Three",
            m_childlink: "/register/register3",
          },
          {
            m_childtitle: "Forget Password One",
            m_childlink: "/forgot-password",
          },
          {
            m_childtitle: "Forget Password Two",
            m_childlink: "/forgot-password2",
          },
          {
            m_childtitle: "Forget Password Three",
            m_childlink: "/forgot-password3",
          },
          {
            m_childtitle: "Lock Screen One",
            m_childlink: "/lock-screen",
          },
          {
            m_childtitle: "Lock Screen Two",
            m_childlink: "/lock-screen2",
          },
          {
            m_childtitle: "Lock Screen Three",
            m_childlink: "/lock-screen3",
          },
        ],
      },

      {
        megamenutitle: "Components",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "typography",
            m_childlink: "typography",
          },
          {
            m_childtitle: "colors",
            m_childlink: "colors",
          },
          {
            m_childtitle: "alert",
            m_childlink: "alert",
          },
          {
            m_childtitle: "button",
            m_childlink: "button",
          },
          {
            m_childtitle: "card",
            m_childlink: "card",
          },
          {
            m_childtitle: "carousel",
            m_childlink: "carousel",
          },
          {
            m_childtitle: "dropdown",
            m_childlink: "dropdown",
          },
          {
            m_childtitle: "image",
            m_childlink: "image",
          },
          {
            m_childtitle: "modal",
            m_childlink: "modal",
          },
          {
            m_childtitle: "Progress bar",
            m_childlink: "progress-bar",
          },
          {
            m_childtitle: "Placeholder",
            m_childlink: "placeholder",
          },

          {
            m_childtitle: "Tab & Accordion",
            m_childlink: "tab-accordion",
          },
        ],
      },
      {
        megamenutitle: "Forms",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "Input",
            m_childlink: "input",
          },
          {
            m_childtitle: "Input group",
            m_childlink: "input-group",
          },
          {
            m_childtitle: "Input layout",
            m_childlink: "input-layout",
          },
          {
            m_childtitle: "Form validation",
            m_childlink: "form-validation",
          },
          {
            m_childtitle: "Wizard",
            m_childlink: "form-wizard",
          },
          {
            m_childtitle: "Input mask",
            m_childlink: "input-mask",
          },
          {
            m_childtitle: "File input",
            m_childlink: "file-input",
          },
          {
            m_childtitle: "Form repeater",
            m_childlink: "form-repeater",
          },
          {
            m_childtitle: "Textarea",
            m_childlink: "textarea",
          },
          {
            m_childtitle: "Checkbox",
            m_childlink: "checkbox",
          },
          {
            m_childtitle: "Radio button",
            m_childlink: "radio-button",
          },
          {
            m_childtitle: "Switch",
            m_childlink: "switch",
          },
        ],
      },
      {
        megamenutitle: "Utility",
        megamenuicon: "heroicons-outline:user",
        singleMegamenu: [
          {
            m_childtitle: "Invoice",
            m_childlink: "invoice",
          },
          {
            m_childtitle: "Pricing",
            m_childlink: "pricing",
          },

          // {
          //   m_childtitle: "Testimonial",
          //   m_childlink: "testimonial",
          // },
          {
            m_childtitle: "FAQ",
            m_childlink: "faq",
          },
          {
            m_childtitle: "Blank page",
            m_childlink: "blank-page",
          },
          {
            m_childtitle: "Blog",
            m_childlink: "blog",
          },
          {
            m_childtitle: "404 page",
            m_childlink: "/404",
          },
          {
            m_childtitle: "Coming Soon",
            m_childlink: "/coming-soon",
          },
          {
            m_childtitle: "Under Maintanance page",
            m_childlink: "/under-construction",
          },
        ],
      },
    ],
  },

  // {
  //   title: "Widgets",
  //   icon: "heroicons-outline:view-grid-add",
  //   link: "form-elements",
  //   child: [
  //     {
  //       childtitle: "Basic",
  //       childlink: "basic",
  //       childicon: "heroicons-outline:document-text",
  //     },
  //     {
  //       childtitle: "Statistic",
  //       childlink: "statistic",
  //       childicon: "heroicons-outline:document-text",
  //     },
  //   ],
  // },

  // {
  //   title: "Extra",
  //   icon: "heroicons-outline:template",
  //
  //   child: [
  //     {
  //       childtitle: "Basic Table",
  //       childlink: "table-basic",
  //       childicon: "heroicons-outline:table",
  //     },
  //     {
  //       childtitle: "Advanced table",
  //       childlink: "table-advanced",
  //       childicon: "heroicons-outline:table",
  //     },
  //     {
  //       childtitle: "Apex chart",
  //       childlink: "appex-chart",
  //       childicon: "heroicons-outline:chart-bar",
  //     },
  //     {
  //       childtitle: "Chart js",
  //       childlink: "chartjs",
  //       childicon: "heroicons-outline:chart-bar",
  //     },
  //     {
  //       childtitle: "Map",
  //       childlink: "map",
  //       childicon: "heroicons-outline:map",
  //     },
  //   ],
  // },
];

import User1 from "@/assets/images/all-img/user.png";
import User2 from "@/assets/images/all-img/user2.png";
import User3 from "@/assets/images/all-img/user3.png";
import User4 from "@/assets/images/all-img/user4.png";
export const notifications = [
  {
    title: "Your order is placed",
    desc: "Amet minim mollit non deser unt ullamco est sit aliqua.",

    image: User1,
    link: "#",
  },
  {
    title: "Congratulations Darlene  🎉",
    desc: "Won the monthly best seller badge",
    unread: true,
    image: User2,
    link: "#",
  },
  {
    title: "Revised Order 👋",
    desc: "Won the monthly best seller badge",

    image: User3,
    link: "#",
  },
  {
    title: "Brooklyn Simmons",
    desc: "Added you to Top Secret Project group...",

    image: User4,
    link: "#",
  },
];

export const message = [
  {
    title: "Wade Warren",
    desc: "Hi! How are you doing?.....",
    active: true,
    hasnotifaction: true,
    notification_count: 1,
    image: User1,
    link: "#",
  },
  {
    title: "Savannah Nguyen",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: false,
    image: User2,
    link: "#",
  },
  {
    title: "Ralph Edwards",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: true,
    notification_count: 8,
    image: User3,
    link: "#",
  },
  {
    title: "Cody Fisher",
    desc: "Hi! How are you doing?.....",
    active: true,
    hasnotifaction: false,
    image: User4,
    link: "#",
  },
  {
    title: "Savannah Nguyen",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: false,
    image: User2,
    link: "#",
  },
  {
    title: "Ralph Edwards",
    desc: "Hi! How are you doing?.....",
    active: false,
    hasnotifaction: true,
    notification_count: 8,
    image: User3,
    link: "#",
  },
  {
    title: "Cody Fisher",
    desc: "Hi! How are you doing?.....",
    active: true,
    hasnotifaction: false,
    image: User4,
    link: "#",
  },
];

export const colors = {
  primary: "#4669FA",
  secondary: "#A0AEC0",
  danger: "#F1595C",
  black: "#111112",
  warning: "#2bf100",
  info: "#0CE7FA",
  light: "#425466",
  success: "#50C793",
  "gray-f7": "#F7F8FC",
  dark: "#1E293B",
  "dark-gray": "#0F172A",
  gray: "#68768A",
  gray2: "#EEF1F9",
  "dark-light": "#CBD5E1",
};

export const hexToRGB = (hex, alpha) => {
  var r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);

  if (alpha) {
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  } else {
    return "rgb(" + r + ", " + g + ", " + b + ")";
  }
};

export const topFilterLists = [
  {
    name: "Inbox",
    value: "all",
    icon: "uil:image-v",
  },
  {
    name: "Starred",
    value: "fav",
    icon: "heroicons:star",
  },
  {
    name: "Sent",
    value: "sent",
    icon: "heroicons-outline:paper-airplane",
  },

  {
    name: "Drafts",
    value: "drafts",
    icon: "heroicons-outline:pencil-alt",
  },
  {
    name: "Spam",
    value: "spam",
    icon: "heroicons:information-circle",
  },
  {
    name: "Trash",
    value: "trash",
    icon: "heroicons:trash",
  },
];

export const bottomFilterLists = [
  {
    name: "personal",
    value: "personal",
    icon: "heroicons:chevron-double-right",
  },
  {
    name: "Social",
    value: "social",
    icon: "heroicons:chevron-double-right",
  },
  {
    name: "Promotions",
    value: "promotions",
    icon: "heroicons:chevron-double-right",
  },
  {
    name: "Business",
    value: "business",
    icon: "heroicons:chevron-double-right",
  },
];

import meetsImage1 from "@/assets/images/svg/sk.svg";
import meetsImage2 from "@/assets/images/svg/path.svg";
import meetsImage3 from "@/assets/images/svg/dc.svg";
import meetsImage4 from "@/assets/images/svg/sk.svg";

export const meets = [
  {
    img: meetsImage1,
    title: "Meeting with client",
    date: "01 Nov 2021",
    meet: "Zoom meeting",
  },
  {
    img: meetsImage2,
    title: "Design meeting (team)",
    date: "01 Nov 2021",
    meet: "Skyp meeting",
  },
  {
    img: meetsImage3,
    title: "Background research",
    date: "01 Nov 2021",
    meet: "Google meeting",
  },
  {
    img: meetsImage4,
    title: "Meeting with client",
    date: "01 Nov 2021",
    meet: "Zoom meeting",
  },
];
import file1Img from "@/assets/images/icon/file-1.svg";
import file2Img from "@/assets/images/icon/pdf-1.svg";
import file3Img from "@/assets/images/icon/zip-1.svg";
import file4Img from "@/assets/images/icon/pdf-2.svg";
import file5Img from "@/assets/images/icon/scr-1.svg";

export const files = [
  {
    img: file1Img,
    title: "Dashboard.fig",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file2Img,
    title: "Ecommerce.pdf",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file3Img,
    title: "Job portal_app.zip",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file4Img,
    title: "Ecommerce.pdf",
    date: "06 June 2021 / 155MB",
  },
  {
    img: file5Img,
    title: "Screenshot.jpg",
    date: "06 June 2021 / 155MB",
  },
];

// ecommarce data

import blackJumper from "@/assets/images/e-commerce/product-card/classical-black-tshirt.png";
import blackTshirt from "@/assets/images/e-commerce/product-card/black-t-shirt.png";
import checkShirt from "@/assets/images/e-commerce/product-card/check-shirt.png";
import grayJumper from "@/assets/images/e-commerce/product-card/gray-jumper.png";
import grayTshirt from "@/assets/images/e-commerce/product-card/gray-t-shirt.png";
import pinkBlazer from "@/assets/images/e-commerce/product-card/pink-blazer.png";
import redTshirt from "@/assets/images/e-commerce/product-card/red-t-shirt.png";
import yellowFrok from "@/assets/images/e-commerce/product-card/yellow-frok.png";
import yellowJumper from "@/assets/images/e-commerce/product-card/yellow-jumper.png";

export const products = [
  {
    img: blackJumper,
    category: "men",
    name: "Classical Black T-Shirt Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt. The best cotton black branded shirt. The best cotton black branded shirt. The best cotton black branded shirt. The best cotton black branded shirt.",
    rating: "4.8",
    price: 489,
    oldPrice: "$700",
    percent: "40%",
    brand: "apple",
  },
  {
    img: blackTshirt,
    category: "men",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 20,
    oldPrice: "$700",
    percent: "40%",
    brand: "apex",
  },
  {
    img: checkShirt,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 120,
    oldPrice: "$700",
    percent: "40%",
    brand: "easy",
  },
  {
    img: grayJumper,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 70,
    oldPrice: "$700",
    percent: "40%",
    brand: "pixel",
  },
  {
    img: grayTshirt,
    category: "baby",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 30,
    oldPrice: "$700",
    percent: "40%",
    brand: "apex",
  },
  {
    img: pinkBlazer,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 40,
    oldPrice: "$700",
    percent: "40%",
    brand: "apple",
  },
  {
    img: redTshirt,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 90,
    oldPrice: "$700",
    percent: "40%",
    brand: "easy",
  },
  {
    img: yellowFrok,
    category: "women",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 80,
    oldPrice: "$700",
    percent: "40%",
    brand: "pixel",
  },
  {
    img: yellowJumper,
    category: "furniture",
    name: "Classical Black T-Shirt",
    subtitle: "The best cotton black branded shirt.",
    desc: "The best cotton black branded shirt",
    rating: "4.8",
    price: 20,
    oldPrice: "$700",
    percent: "40%",
    brand: "samsung",
  },
];

export const categories = [
  { label: "All", value: "all", count: "9724" },
  { label: "Men", value: "men", count: "1312" },
  { label: "Women", value: "women", count: "3752" },
  { label: "Child", value: "child", count: "985" },
  { label: "Baby", value: "baby", count: "745" },
  { label: "Footwear", value: "footwear", count: "1280" },
  { label: "Furniture", value: "furniture", count: "820" },
  { label: "Mobile", value: "mobile", count: "2460" },
];

export const brands = [
  { label: "Apple", value: "apple", count: "9724" },
  { label: "Apex", value: "apex", count: "1312" },
  { label: "Easy", value: "easy", count: "3752" },
  { label: "Pixel", value: "pixel", count: "985" },
  { label: "Samsung", value: "samsung", count: "2460" },
];

export const price = [
  {
    label: "$0 - $199",
    value: {
      min: 0,
      max: 199,
    },
    count: "9724",
  },
  {
    label: "$200 - $449",
    value: {
      min: 200,
      max: 499,
    },
    count: "1312",
  },
  {
    label: "$450 - $599",
    value: {
      min: 450,
      max: 599,
    },
    count: "3752",
  },
  {
    label: "$600 - $799",
    value: {
      min: 600,
      max: 799,
    },
    count: "985",
  },
  {
    label: "$800 & Above",
    value: {
      min: 800,
      max: 1000,
    },
    count: "745",
  },
];

export const ratings = [
  { name: 5, value: 5, count: "9724" },
  { name: 4, value: 4, count: "1312" },
  { name: 3, value: 3, count: "3752" },
  { name: 2, value: 2, count: "985" },
  { name: 1, value: 1, count: "2460" },
];

export const selectOptions = [
  {
    value: "option1",
    label: "Option 1",
  },
  {
    value: "option2",
    label: "Option 2",
  },
  {
    value: "option3",
    label: "Option 3",
  },
];
export const selectCategory = [
  {
    value: "option1",
    label: "Top Rated",
  },
  {
    value: "option2",
    label: "Option 2",
  },
  {
    value: "option3",
    label: "Option 3",
  },
];

import bkash from "@/assets/images/e-commerce/cart-icon/bkash.png";
import fatoorah from "@/assets/images/e-commerce/cart-icon/fatoorah.png";
import instamojo from "@/assets/images/e-commerce/cart-icon/instamojo.png";
import iyzco from "@/assets/images/e-commerce/cart-icon/iyzco.png";
import nagad from "@/assets/images/e-commerce/cart-icon/nagad.png";
import ngenious from "@/assets/images/e-commerce/cart-icon/ngenious.png";
import payfast from "@/assets/images/e-commerce/cart-icon/payfast.png";
import payku from "@/assets/images/e-commerce/cart-icon/payku.png";
import paypal from "@/assets/images/e-commerce/cart-icon/paypal.png";
import paytm from "@/assets/images/e-commerce/cart-icon/paytm.png";
import razorpay from "@/assets/images/e-commerce/cart-icon/razorpay.png";
import ssl from "@/assets/images/e-commerce/cart-icon/ssl.png";
import stripe from "@/assets/images/e-commerce/cart-icon/stripe.png";
import truck from "@/assets/images/e-commerce/cart-icon/truck.png";
import vougepay from "@/assets/images/e-commerce/cart-icon/vougepay.png";
import AuthorizationService from "@/services/AuthorizationService";

export const payments = [
  {
    img: bkash,
    value: "bkash",
  },
  {
    img: fatoorah,
    value: "fatoorah",
  },
  {
    img: instamojo,
    value: "instamojo",
  },
  {
    img: iyzco,
    value: "iyzco",
  },
  {
    img: nagad,
    value: "nagad",
  },
  {
    img: ngenious,
    value: "ngenious",
  },

  {
    img: payfast,
    value: "payfast",
  },
  {
    img: payku,
    value: "payku",
  },
  {
    img: paypal,
    value: "paypal",
  },
  {
    img: paytm,
    value: "paytm",
  },
  {
    img: razorpay,
    value: "razorpay",
  },
  {
    img: ssl,
    value: "ssl",
  },
  {
    img: stripe,
    value: "stripe",
  },
  {
    img: truck,
    value: "truck",
  },
  {
    img: vougepay,
    value: "vougepay",
  },
];
