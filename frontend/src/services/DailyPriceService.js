import ServiceBase from "./ServiceBase";

class DailyPriceService extends ServiceBase {
  // async getAll(
  //   categoryId = '',
  //   subCategoryId = '',
  //   childCategoryId = '',
  //   productId = '',
  //   status = '',
  //   start = '',
  //   end = ''
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/d-prices?categoryId=${
  //       categoryId || ''
  //     }&subCategoryId=${subCategoryId || ''}&childCategoryId=${
  //       childCategoryId || ''
  //     }&productId=${productId || ''}&status=${status}&startDate=${
  //       start || ''
  //     }&endDate=${end || ''}`;

  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }
  async getAll(
    categoryId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/d-prices?categoryId=${
        categoryId || ""
      }&childCategoryId=${childCategoryId || ""}&productId=${
        productId || ""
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
      const url = `${this.baseURL}/api/v2/d-prices/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/d-prices`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/d-prices/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/d-prices/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/dpr/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getCurrentPrice(productId) {
    try {
      const data = await this.getAll(productId);
      //console.log('Fetched data:', data);

      const currentPrice = data[0]?.currentPrice;
      //console.log('Extracted currentPrice:', currentPrice);

      return currentPrice !== undefined ? currentPrice : 0;
    } catch (err) {
      //console.error('Error fetching current price:', err);
      return 0;
    }
  }
}

export default DailyPriceService;
