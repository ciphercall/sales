import ServiceBase from "./ServiceBase";

class FeedSalesReturnService extends ServiceBase {
  async getAll(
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
      const url = `${this.baseURL}/api/v2/fs-returns?saleReturnId=${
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

  async getAllFzReturn(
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
      const url = `${this.baseURL}/api/v2/fzs-returns?saleReturnId=${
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
      const url = `${this.baseURL}/api/v2/fs-returns/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/fs-returns`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/fs-returns/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/fs-returns/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/fsr/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default FeedSalesReturnService;
