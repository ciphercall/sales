import ServiceBase from "./ServiceBase";

class ChicksDailyPriceService extends ServiceBase {
  async getAll(
    childCategoryId = "",
    pId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/d-c-price?childCategoryId=${childCategoryId || ""}&pId=${
        pId || ""
      }&status=${status}&startDate=${start || ""}&endDate=${
        end || ""
      }&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);

      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/d-c-price/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/d-c-price`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/d-c-price/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/d-c-price/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/cdpr/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/cd-prices/multi-status`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  // ✅ NEW: Get previous day's prices
  // async getPricesByDate(date) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/chicks-daily-prices/by-date/${date}`;
  //     const res = await this.axios.get(url);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getLatestPrices() {
    try {
      const url = `${this.baseURL}/api/v2/chicks-daily-prices/latest`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getLatestApprovedPrices() {
    try {
      const url = `${this.baseURL}/api/v2/cdp/latest`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default ChicksDailyPriceService;
