import ServiceBase from "./ServiceBase";

class FeedDashboardService extends ServiceBase {
  async getFeedSalesSummary(mode = "today", date = new Date()) {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-sales-total`;
      const params = {
        mode,
        date: date.toISOString().split("T")[0],
      };
      const res = await this.axios.get(url, { params });
      return res?.data?.data || {};
    } catch (err) {
      console.error("API error (getFeedSalesSummary):", err);
      throw err;
    }
  }

  async getEggSalesSummary(mode = "today", date = new Date()) {
    try {
      const url = `${this.baseURL}/api/v2/get-egg-sales-total`;
      const params = {
        mode,
        date: date.toISOString().split("T")[0],
      };
      const res = await this.axios.get(url, { params });
      return res?.data?.data || {};
    } catch (err) {
      console.error("API error (getEggSalesSummary):", err);
      throw err;
    }
  }

  async getFeedOrderSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 2000,
  }) {
    try {
      const params = new URLSearchParams();

      if (sectorId) params.append("sectorId", sectorId);
      if (productId) params.append("productId", productId);
      if (salesPerson) params.append("salesPerson", salesPerson);
      if (dealerId) params.append("dealerId", dealerId);
      if (startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }
      params.append("page", page);
      params.append("limit", limit);

      const url = `${
        this.baseURL
      }/api/v2/feed-order-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);
      //return res?.data?.data || [];
      //return res?.data;
      return res?.data ?? [];
    } catch (error) {
      console.error("Error fetching feed order summary:", error);
      throw error;
    }
  }

  async getFertilizerOrderSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 2000,
  }) {
    try {
      const params = new URLSearchParams();

      if (sectorId) params.append("sectorId", sectorId);
      if (productId) params.append("productId", productId);
      if (salesPerson) params.append("salesPerson", salesPerson);
      if (dealerId) params.append("dealerId", dealerId);
      if (startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }
      params.append("page", page);
      params.append("limit", limit);

      const url = `${
        this.baseURL
      }/api/v2/fz-order-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);
      //return res?.data?.data || [];
      //return res?.data;
      return res?.data ?? [];
    } catch (error) {
      console.error("Error fetching feed order summary:", error);
      throw error;
    }
  }

  async getLiveBirdOrderSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 2000,
  }) {
    try {
      const params = new URLSearchParams();

      if (sectorId) params.append("sectorId", sectorId);
      if (productId) params.append("productId", productId);
      if (salesPerson) params.append("salesPerson", salesPerson);
      if (dealerId) params.append("dealerId", dealerId);
      if (startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }
      params.append("page", page);
      params.append("limit", limit);

      const url = `${
        this.baseURL
      }/api/v2/lb-order-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);
      //return res?.data?.data || [];
      //return res?.data;
      return res?.data ?? [];
    } catch (error) {
      console.error("Error fetching feed order summary:", error);
      throw error;
    }
  }

  async getWastageOrderSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 2000,
  }) {
    try {
      const params = new URLSearchParams();

      if (sectorId) params.append("sectorId", sectorId);
      if (productId) params.append("productId", productId);
      if (salesPerson) params.append("salesPerson", salesPerson);
      if (dealerId) params.append("dealerId", dealerId);
      if (startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }
      params.append("page", page);
      params.append("limit", limit);

      const url = `${
        this.baseURL
      }/api/v2/ws-order-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);
      //return res?.data?.data || [];
      //return res?.data;
      return res?.data ?? [];
    } catch (error) {
      console.error("Error fetching feed order summary:", error);
      throw error;
    }
  }

  async getFeedDepotSummary000({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    if (sectorId) params.append("sectorId", sectorId);
    if (productId) params.append("productId", productId);
    if (salesPerson) params.append("salesPerson", salesPerson);
    if (dealerId) params.append("dealerId", dealerId);

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/feed-depot-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  async getFeedDepotSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    if (sectorId && sectorId !== "__ALL__") {
      params.append("sectorId", sectorId);
    }

    if (Array.isArray(productId)) {
      if (!productId.includes("__ALL__")) {
        productId.forEach((id) => {
          if (id) params.append("productId[]", id);
        });
      }
    } else if (productId && productId !== "__ALL__") {
      params.append("productId", productId);
    }

    if (Array.isArray(salesPerson)) {
      if (!salesPerson.includes("__ALL__")) {
        salesPerson.forEach((id) => {
          if (id) params.append("salesPerson[]", id);
        });
      }
    } else if (salesPerson && salesPerson !== "__ALL__") {
      params.append("salesPerson", salesPerson);
    }

    if (dealerId && dealerId !== "__ALL__") {
      params.append("dealerId", dealerId);
    }

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/feed-depot-summary-report?${params.toString()}`;

    const res = await this.axios.get(url);

    return res?.data ?? {};
  }

  async getFzDepotSummary000({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    if (sectorId) params.append("sectorId", sectorId);
    if (productId) params.append("productId", productId);
    if (salesPerson) params.append("salesPerson", salesPerson);
    if (dealerId) params.append("dealerId", dealerId);

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/fz-depot-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  async getFzDepotSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    // Depot single
    if (sectorId && sectorId !== "__ALL__") {
      params.append("sectorId", sectorId);
    }

    // Product single / multi
    if (Array.isArray(productId)) {
      if (!productId.includes("__ALL__")) {
        productId.forEach((id) => {
          if (id) params.append("productId[]", id);
        });
      }
    } else if (productId && productId !== "__ALL__") {
      params.append("productId", productId);
    }

    // Sales Person single / multi
    if (Array.isArray(salesPerson)) {
      if (!salesPerson.includes("__ALL__")) {
        salesPerson.forEach((id) => {
          if (id) params.append("salesPerson[]", id);
        });
      }
    } else if (salesPerson && salesPerson !== "__ALL__") {
      params.append("salesPerson", salesPerson);
    }

    // Dealer single
    if (dealerId && dealerId !== "__ALL__") {
      params.append("dealerId", dealerId);
    }

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/fz-depot-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  //lb & ws
  async getLbDepotSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    if (sectorId) params.append("sectorId", sectorId);
    if (productId) params.append("productId", productId);
    if (salesPerson) params.append("salesPerson", salesPerson);
    if (dealerId) params.append("dealerId", dealerId);

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/lb-depot-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  async getWsDepotSummary({
    sectorId = "",
    productId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    if (sectorId) params.append("sectorId", sectorId);
    if (productId) params.append("productId", productId);
    if (salesPerson) params.append("salesPerson", salesPerson);
    if (dealerId) params.append("dealerId", dealerId);

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/ws-depot-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  async getChicksOrderSummary({
    sectorId = "",
    pId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 2000,
  }) {
    try {
      const params = new URLSearchParams();

      if (sectorId) params.append("sectorId", sectorId);
      if (pId) params.append("pId", pId);
      if (salesPerson) params.append("salesPerson", salesPerson);
      if (dealerId) params.append("dealerId", dealerId);
      if (startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }
      params.append("page", page);
      params.append("limit", limit);

      const url = `${
        this.baseURL
      }/api/v2/chicks-order-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);
      //return res?.data?.data || [];
      //return res?.data;
      return res?.data ?? [];
    } catch (error) {
      console.error("Error fetching chicks order summary:", error);
      throw error;
    }
  }

  async getChicksHatchSummary00P({
    sectorId = "",
    pId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    // single
    if (sectorId) params.append("sectorId", sectorId);
    //if (pId) params.append("pId", pId);
    if (salesPerson) params.append("salesPerson", salesPerson);
    if (dealerId) params.append("dealerId", dealerId);

    // CHANGED: if product has ALL, don't send pId at all
    if (Array.isArray(pId)) {
      if (!pId.includes("__ALL__")) {
        pId.forEach((id) => params.append("pId[]", id));
      }
    } else if (pId && pId !== "__ALL__") {
      params.append("pId", pId);
    }

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/chicks-hatch-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  async getChicksHatchSummary({
    sectorId = "",
    pId = "",
    salesPerson = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    const params = new URLSearchParams();

    // single
    if (sectorId) params.append("sectorId", sectorId);
    // product multi
    if (Array.isArray(pId)) {
      if (!pId.includes("__ALL__")) {
        pId.forEach((id) => params.append("pId[]", id));
      }
    } else if (pId && pId !== "__ALL__") {
      params.append("pId", pId);
    }
    // salesPerson multi
    if (Array.isArray(salesPerson)) {
      if (!salesPerson.includes("__ALL__")) {
        salesPerson.forEach((id) => params.append("salesPerson[]", id));
      }
    } else if (salesPerson && salesPerson !== "__ALL__") {
      params.append("salesPerson", salesPerson);
    }
    if (dealerId) params.append("dealerId", dealerId);

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }

    const url = `${this.baseURL}/api/v2/chicks-hatch-summary-report?${params.toString()}`;
    const res = await this.axios.get(url);
    return res?.data ?? {};
  }

  async getEggTotalSalesSummary({
    sectorId = "",
    pId = "",
    employeeId = "",
    dealerId = "",
    startDate = "",
    endDate = "",
  } = {}) {
    try {
      const params = new URLSearchParams();

      // Hatchery / Sales Point single
      if (sectorId && sectorId !== "__ALL__") {
        params.append("sectorId", sectorId);
      }

      // Product single or multi
      if (Array.isArray(pId)) {
        if (!pId.includes("__ALL__")) {
          pId.forEach((id) => {
            if (id) params.append("pId[]", id);
          });
        }
      } else if (pId && pId !== "__ALL__") {
        params.append("pId", pId);
      }

      // Employee single or multi
      // Frontend employeeId maps to database salesPerson
      if (Array.isArray(employeeId)) {
        if (!employeeId.includes("__ALL__")) {
          employeeId.forEach((id) => {
            if (id) params.append("employeeId[]", id);
          });
        }
      } else if (employeeId && employeeId !== "__ALL__") {
        params.append("employeeId", employeeId);
      }

      // Dealer single
      if (dealerId && dealerId !== "__ALL__") {
        params.append("dealerId", dealerId);
      }

      // Date range
      if (startDate && endDate) {
        params.append("startDate", startDate);
        params.append("endDate", endDate);
      }

      const url = `${this.baseURL}/api/v2/eggs-total-sale-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);

      return res?.data ?? {};
    } catch (err) {
      throw err;
    }
  }

  async getEggPeriodSalesSummary({
    sectorId = "",
    pId = "",
    employeeId = "",
    dealerId = "",
    startDate = "",
    endDate = "",
    periodType = "daily",
  } = {}) {
    try {
      const params = new URLSearchParams();

      // Sales Point
      if (sectorId && sectorId !== "__ALL__") {
        params.append("sectorId", sectorId);
      }

      // Product single / multi
      if (Array.isArray(pId)) {
        if (!pId.includes("__ALL__")) {
          pId.forEach((id) => {
            if (id) {
              params.append("pId[]", id);
            }
          });
        }
      } else if (pId && pId !== "__ALL__") {
        params.append("pId", pId);
      }

      // Employee single / multi
      if (Array.isArray(employeeId)) {
        if (!employeeId.includes("__ALL__")) {
          employeeId.forEach((id) => {
            if (id) {
              params.append("employeeId[]", id);
            }
          });
        }
      } else if (employeeId && employeeId !== "__ALL__") {
        params.append("employeeId", employeeId);
      }

      // Dealer
      if (dealerId && dealerId !== "__ALL__") {
        params.append("dealerId", dealerId);
      }

      // Date
      if (startDate) {
        params.append("startDate", startDate);
      }

      if (endDate) {
        params.append("endDate", endDate);
      }

      // Daily / Weekly / Monthly / Yearly
      params.append("periodType", periodType || "daily");

      const url = `${this.baseURL}/api/v2/eggs-period-sale-summary-report?${params.toString()}`;

      const res = await this.axios.get(url);

      return res?.data ?? {};
    } catch (err) {
      throw err;
    }
  }
}
export default FeedDashboardService;
