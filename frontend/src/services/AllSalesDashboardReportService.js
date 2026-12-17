import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

const buildQueryString = (filters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === "all"
    ) {
      return;
    }

    if (Array.isArray(value)) {
      const cleanValue = value
        .filter((item) => item !== undefined && item !== null && item !== "")
        .join(",");

      if (cleanValue) {
        params.append(key, cleanValue);
      }

      return;
    }

    params.append(key, value);
  });

  return params.toString();
};

class AllSalesDashboardReportService extends ServiceBase {
  async EggSalesDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        sectorIds: filters.sectorIds || filters.sectorId || "",
        salesPointIds: filters.salesPointIds || filters.salesPointId || "",
        dealerIds: filters.dealerIds || filters.dealerId || "",
        productIds: filters.productIds || filters.productId || "",
        companyIds: filters.companyIds || filters.companyId || "",
        saleCategoryIds:
          filters.saleCategoryIds || filters.saleCategoryId || "",
        invoiceType: filters.invoiceType || filters.invoice_type || "",

        // Egg paymentFor always 5
        paymentFor: filters.paymentFor || filters.payment_for || 5,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/egg-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        eggSales: dashboardData?.eggSales || {
          cards: [],
          financialSummary: {
            chart: [],
          },
          paymentStatusCounts: {
            paid: 0,
            partial: 0,
            due: 0,
            total: 0,
            chart: [],
          },
        },

        eggStockMovement: dashboardData?.eggStockMovement || {
          cards: [],
          chart: [],
          table: [],
        },

        dateWiseSales: dashboardData?.dateWiseSales || {
          chart: [],
          table: [],
        },

        productSalesSummary: dashboardData?.productSalesSummary || {
          chart: [],
          table: [],
        },

        dealerSalesSummary: dashboardData?.dealerSalesSummary || {
          table: [],
        },

        salesPersonPerformance: dashboardData?.salesPersonPerformance || {
          table: [],
        },

        salesPointPerformance: dashboardData?.salesPointPerformance || {
          chart: [],
          table: [],
        },

        paymentStatusCounts: dashboardData?.paymentStatusCounts || {
          paid: 0,
          partial: 0,
          due: 0,
          total: 0,
          chart: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Sales: [],
          last10Payments: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          productWise: [],
          dealerWise: [],
          salesPersonWise: [],
          salesPointWise: [],
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Egg Sales Dashboard Report";

      toast.error(message);
      throw err;
    }
  }

  async FeedSalesDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        sectorIds: filters.sectorIds || filters.sectorId || "",
        salesPointIds: filters.salesPointIds || filters.salesPointId || "",

        dealerIds: filters.dealerIds || filters.dealerId || "",
        productIds: filters.productIds || filters.productId || "",
        companyIds: filters.companyIds || filters.companyId || "",

        saleCategoryIds:
          filters.saleCategoryIds || filters.saleCategoryId || "",

        categoryIds: filters.categoryIds || filters.categoryId || "",
        subCategoryIds: filters.subCategoryIds || filters.subCategoryId || "",
        childCategoryIds:
          filters.childCategoryIds || filters.childCategoryId || "",

        invoiceType: filters.invoiceType || "",

        // Feed paymentFor always 1
        paymentFor: filters.paymentFor || 1,

        groupBy: filters.groupBy || "",
        withBreakdowns:
          filters.withBreakdowns === undefined ? true : filters.withBreakdowns,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/feed-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        feedSales: dashboardData?.feedSales || {
          cards: [],
          financialSummary: {
            chart: [],
          },
        },

        feedStockMovement: dashboardData?.feedStockMovement || {
          cards: [],
          chart: [],
          table: [],
        },

        dateWiseSales: dashboardData?.dateWiseSales || {
          chart: [],
          table: [],
        },

        productSalesSummary: dashboardData?.productSalesSummary || {
          chart: [],
          table: [],
        },

        dealerSalesSummary: dashboardData?.dealerSalesSummary || {
          table: [],
        },

        salesPersonPerformance: dashboardData?.salesPersonPerformance || {
          table: [],
        },

        salesPointPerformance: dashboardData?.salesPointPerformance || {
          chart: [],
          table: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Sales: [],
          last10Payments: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          productWise: [],
          dealerWise: [],
          salesPersonWise: [],
          salesPointWise: [],

          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Feed Sales Dashboard Report";

      toast.error(message);
      throw err;
    }
  }

  async FertilizerSalesDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        sectorIds: filters.sectorIds || filters.sectorId || "",
        salesPointIds: filters.salesPointIds || filters.salesPointId || "",

        dealerIds: filters.dealerIds || filters.dealerId || "",
        productIds: filters.productIds || filters.productId || "",
        companyIds: filters.companyIds || filters.companyId || "",

        saleCategoryIds:
          filters.saleCategoryIds || filters.saleCategoryId || "",

        categoryIds: filters.categoryIds || filters.categoryId || "",
        subCategoryIds: filters.subCategoryIds || filters.subCategoryId || "",
        childCategoryIds:
          filters.childCategoryIds || filters.childCategoryId || "",

        invoiceType: filters.invoiceType || "",

        // Fertilizer paymentFor always 7
        paymentFor: 7,

        groupBy: filters.groupBy || "",
        withBreakdowns:
          filters.withBreakdowns === undefined ? true : filters.withBreakdowns,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/fertilizer-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        fertilizerSales: dashboardData?.fertilizerSales || {
          cards: [],
          financialSummary: {
            chart: [],
          },
        },

        fertilizerStockMovement: dashboardData?.fertilizerStockMovement || {
          cards: [],
          chart: [],
          table: [],
        },

        dateWiseSales: dashboardData?.dateWiseSales || {
          chart: [],
          table: [],
        },

        productSalesSummary: dashboardData?.productSalesSummary || {
          chart: [],
          table: [],
        },

        dealerSalesSummary: dashboardData?.dealerSalesSummary || {
          table: [],
        },

        salesPersonPerformance: dashboardData?.salesPersonPerformance || {
          table: [],
        },

        salesPointPerformance: dashboardData?.salesPointPerformance || {
          chart: [],
          table: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Sales: [],
          last10Payments: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          productWise: [],
          dealerWise: [],
          salesPersonWise: [],
          salesPointWise: [],
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Fertilizer Sales Dashboard Report";

      toast.error(message);
      throw err;
    }
  }

  async ChicksSalesDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        sectorIds: filters.sectorIds || filters.sectorId || "",
        salesPointIds: filters.salesPointIds || filters.salesPointId || "",

        dealerIds: filters.dealerIds || filters.dealerId || "",
        productIds: filters.productIds || filters.productId || "",
        companyIds: filters.companyIds || filters.companyId || "",

        saleCategoryIds:
          filters.saleCategoryIds || filters.saleCategoryId || "",

        categoryIds: filters.categoryIds || filters.categoryId || "",
        subCategoryIds: filters.subCategoryIds || filters.subCategoryId || "",
        childCategoryIds:
          filters.childCategoryIds || filters.childCategoryId || "",

        // Delivery filters
        routeIds: filters.routeIds || filters.routeId || "",
        driverIds: filters.driverIds || filters.driverId || "",
        vehicleIds: filters.vehicleIds || filters.vehicleId || "",
        deliveryStatus:
          filters.deliveryStatus || filters.deliveryStatuses || "",

        invoiceType: filters.invoiceType || "",

        // Chicks paymentFor always 2
        paymentFor: 2,

        groupBy: filters.groupBy || "",
        withBreakdowns:
          filters.withBreakdowns === undefined ? true : filters.withBreakdowns,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/chicks-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        chicksSales: dashboardData?.chicksSales || {
          cards: [],
          financialSummary: {
            chart: [],
          },
        },

        chicksStockMovement: dashboardData?.chicksStockMovement || {
          cards: [],
          chart: [],
          table: [],
        },

        chicksDistribution: dashboardData?.chicksDistribution || {
          cards: [],
          chart: [],
          productWise: [],
          routeWise: [],
        },

        dateWiseSales: dashboardData?.dateWiseSales || {
          chart: [],
          table: [],
        },

        productSalesSummary: dashboardData?.productSalesSummary || {
          chart: [],
          table: [],
        },

        dealerSalesSummary: dashboardData?.dealerSalesSummary || {
          table: [],
        },

        salesPersonPerformance: dashboardData?.salesPersonPerformance || {
          table: [],
        },

        salesPointPerformance: dashboardData?.salesPointPerformance || {
          chart: [],
          table: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Sales: [],
          last10Payments: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          productWise: [],
          dealerWise: [],
          salesPersonWise: [],
          salesPointWise: [],
          deliveryProductWise: [],
          deliveryRouteWise: [],

          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Chicks Sales Dashboard Report";

      toast.error(message);
      throw err;
    }
  }

  async LiveBirdSalesDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        sectorIds: filters.sectorIds || filters.sectorId || "",
        salesPointIds: filters.salesPointIds || filters.salesPointId || "",

        dealerIds: filters.dealerIds || filters.dealerId || "",
        productIds: filters.productIds || filters.productId || "",
        companyIds: filters.companyIds || filters.companyId || "",

        saleCategoryIds:
          filters.saleCategoryIds || filters.saleCategoryId || "",

        categoryIds: filters.categoryIds || filters.categoryId || "",
        subCategoryIds: filters.subCategoryIds || filters.subCategoryId || "",
        childCategoryIds:
          filters.childCategoryIds || filters.childCategoryId || "",

        invoiceType: filters.invoiceType || "",

        // Live Bird paymentFor always 3
        paymentFor: 3,

        groupBy: filters.groupBy || "",
        withBreakdowns:
          filters.withBreakdowns === undefined ? true : filters.withBreakdowns,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/lb-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        liveBirdSales: dashboardData?.liveBirdSales || {
          cards: [],
          financialSummary: {
            chart: [],
          },
        },

        liveBirdStockMovement: dashboardData?.liveBirdStockMovement || {
          cards: [],
          chart: [],
          table: [],
        },

        dateWiseSales: dashboardData?.dateWiseSales || {
          chart: [],
          table: [],
        },

        productSalesSummary: dashboardData?.productSalesSummary || {
          chart: [],
          table: [],
        },

        dealerSalesSummary: dashboardData?.dealerSalesSummary || {
          table: [],
        },

        salesPersonPerformance: dashboardData?.salesPersonPerformance || {
          table: [],
        },

        salesPointPerformance: dashboardData?.salesPointPerformance || {
          chart: [],
          table: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Sales: [],
          last10Payments: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          productWise: [],
          dealerWise: [],
          salesPersonWise: [],
          salesPointWise: [],

          // topSalesPersons: [],
          // topDealers: [],
          // highestDueDealers: [],

          // last10Sales: [],
          // last10Payments: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Live Bird Sales Dashboard Report";

      toast.error(message);
      throw err;
    }
  }

  async CullBirdSalesDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        sectorIds: filters.sectorIds || filters.sectorId || "",
        salesPointIds: filters.salesPointIds || filters.salesPointId || "",

        dealerIds: filters.dealerIds || filters.dealerId || "",
        productIds: filters.productIds || filters.productId || "",
        companyIds: filters.companyIds || filters.companyId || "",

        saleCategoryIds:
          filters.saleCategoryIds || filters.saleCategoryId || "",

        categoryIds: filters.categoryIds || filters.categoryId || "",
        subCategoryIds: filters.subCategoryIds || filters.subCategoryId || "",
        childCategoryIds:
          filters.childCategoryIds || filters.childCategoryId || "",

        invoiceType: filters.invoiceType || "",

        // Cull Bird paymentFor always 4
        paymentFor: 4,

        groupBy: filters.groupBy || "",
        withBreakdowns:
          filters.withBreakdowns === undefined ? true : filters.withBreakdowns,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/clb-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        cullBirdSales: dashboardData?.cullBirdSales || {
          cards: [],
          financialSummary: {
            chart: [],
          },
        },

        cullBirdStockMovement: dashboardData?.cullBirdStockMovement || {
          cards: [],
          chart: [],
          table: [],
        },

        dateWiseSales: dashboardData?.dateWiseSales || {
          chart: [],
          table: [],
        },

        productSalesSummary: dashboardData?.productSalesSummary || {
          chart: [],
          table: [],
        },

        dealerSalesSummary: dashboardData?.dealerSalesSummary || {
          table: [],
        },

        salesPersonPerformance: dashboardData?.salesPersonPerformance || {
          table: [],
        },

        salesPointPerformance: dashboardData?.salesPointPerformance || {
          chart: [],
          table: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topSalesPersons: [],
          topDealers: [],
          highestDueDealers: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Sales: [],
          last10Payments: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          productWise: [],
          dealerWise: [],
          salesPersonWise: [],
          salesPointWise: [],

          // topSalesPersons: [],
          // topDealers: [],
          // highestDueDealers: [],

          // last10Sales: [],
          // last10Payments: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Cull Bird Sales Dashboard Report";

      toast.error(message);
      throw err;
    }
  }

  async AccountDashboardReport(filters = {}) {
    try {
      const normalizedFilters = {
        ...filters,

        start_date: filters.start_date || filters.startDate || "",
        end_date: filters.end_date || filters.endDate || "",

        companyIds: filters.companyIds || filters.companyId || "",
        dealerIds: filters.dealerIds || filters.dealerId || "",
        bankIds: filters.bankIds || filters.bankId || "",
        chartOfHeadIds: filters.chartOfHeadIds || filters.chartOfHeadId || "",

        partyTypes: filters.partyTypes || filters.partyType || "",

        paymentFor: filters.paymentFor || filters.payment_for || "",
        invoiceType: filters.invoiceType || filters.invoice_type || "",
        paymentMode: filters.paymentMode || filters.payment_mode || "",
        paymentType: filters.paymentType || filters.payment_type || "",

        paymentReceiveStatus:
          filters.paymentReceiveStatus || filters.status || "",

        limit: filters.limit || 100,
        groupBy: filters.groupBy || "",

        withBreakdowns:
          filters.withBreakdowns === undefined ? true : filters.withBreakdowns,
      };

      const queryString = buildQueryString(normalizedFilters);

      const url = `${this.baseURL}/api/v2/reports/acc-sales-dashboard-report${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const dashboardData = Array.isArray(res?.data?.data)
        ? res.data.data[0] || {}
        : res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        status: res?.data?.status || "",
        message: res?.data?.message || "",

        filters: dashboardData?.filters || {},

        accountDashboard: dashboardData?.accountDashboard || {
          cards: [],
          financialSummary: {
            chart: [],
          },
        },

        paymentReceiveSummary: dashboardData?.paymentReceiveSummary || {
          cards: [],
          chart: [],
          table: [],
        },

        paymentForWisePayments: dashboardData?.paymentForWisePayments || {
          chart: [],
          table: [],
        },

        bankAccountSummary: dashboardData?.bankAccountSummary || {
          cards: [],
          table: [],
        },

        dealerAccountSummary: dashboardData?.dealerAccountSummary || {
          cards: [],
          table: [],
        },

        chartOfAccountsSummary: dashboardData?.chartOfAccountsSummary || {
          cards: [],
          table: [],
        },

        transactionsSummary: dashboardData?.transactionsSummary || {
          cards: [],
          table: [],
        },

        topPerformers: dashboardData?.topPerformers || {
          topDealerPayments: [],
          highestBalanceDealers: [],
          topBankBalances: [],
        },

        recentActivities: dashboardData?.recentActivities || {
          last10Payments: [],
          last10Transactions: [],
        },

        breakdowns: dashboardData?.breakdowns || {
          bankAccounts: [],
          dealerAccounts: [],
          chartOfAccounts: [],
          paymentReceiveDetails: [],
          paymentForWisePayments: [],
          transactionDetails: [],
        },

        summary: dashboardData?.summary || {},
        data: dashboardData?.data || [],
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch Account Dashboard Report";

      toast.error(message);
      throw err;
    }
  }
}

export default new AllSalesDashboardReportService();
