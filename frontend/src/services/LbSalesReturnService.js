import ServiceBase from "./ServiceBase";

class LbSalesReturnService extends ServiceBase {
  async getAll(
    saleReturnId = "",
    categoryId = "",
    saleId = "",
    dealerId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/lbs-returns?saleReturnId=${
        saleReturnId || ""
      }&categoryId=${categoryId || ""}&saleId=${saleId || ""}&dealerId=${
        dealerId || ""
      }&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);

      //return res?.data?.data || [];
      const mergedData = res?.data?.data || [];
      const total = res?.data?.meta?.total || 0;

      return { mergedData, total };
    } catch (err) {
      throw err;
    }
  }

  async getAllWsReturn(
    saleReturnId = "",
    saleId = "",
    dealerId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/wss-returns?saleReturnId=${
        saleReturnId || ""
      }&saleId=${saleId || ""}&dealerId=${
        dealerId || ""
      }&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);

      //return res?.data?.data || [];
      const mergedData = res?.data?.data || [];
      const total = res?.data?.meta?.total || 0;

      return { mergedData, total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/lbs-returns/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/lbs-returns`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/lbs-returns/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/lbs-returns/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/lwsr/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default LbSalesReturnService;
