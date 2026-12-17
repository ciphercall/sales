import ServiceBase from "./ServiceBase";

class FeedProductionService extends ServiceBase {
  async getAll(
    productionId = "",
    sectorId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/feed-farm-productions?productionId=${
        productionId || ""
      }&sectorId=${sectorId || ""}&childCategoryId=${
        childCategoryId || ""
      }&productId=${productId || ""}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      //console.log(res);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  // async getAllWSPro(
  //   productionId = "",
  //   sectorId = "",
  //   childCategoryId = "",
  //   productId = "",
  //   status = "",
  //   start = "",
  //   end = "",
  //   page = 1,
  //   limit = 10,
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/ws-productions?productionId=${
  //       productionId || ""
  //     }&sectorId=${sectorId || ""}&childCategoryId=${
  //       childCategoryId || ""
  //     }&productId=${productId || ""}&status=${status}&startDate=${
  //       start || ""
  //     }&endDate=${end || ""}&page=${page}&limit=${limit}`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     //return res?.data?.data || [];
  //     return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAllFZPro(
    productionId = "",
    sectorId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/fz-productions?productionId=${
        productionId || ""
      }&sectorId=${sectorId || ""}&childCategoryId=${
        childCategoryId || ""
      }&productId=${productId || ""}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      //console.log(res);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-farm-productions/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-farm-productions`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      console.log(res);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-farm-productions/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-farm-productions/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/feed-farm-productions/${id}/status`; // Use the correct ID in the URL
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-farm-productions/multiStatus`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default FeedProductionService;
