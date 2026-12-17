import ServiceBase from "./ServiceBase";

class FarmEggProductionService extends ServiceBase {
  async getAll(
    productionId = "",
    childCategoryId = "",
    productId = "",
    sectorId = "",
    flockId = "",
    flockTotal = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/farm-egg-productions?productionId=${
        productionId || ""
      }&childCategoryId=${childCategoryId || ""}&productId=${
        productId || ""
      }&sectorId=${sectorId || ""}&flockId=${flockId || ""}&flockTotal=${
        flockTotal || ""
      }&status=${status}&startDate=${start || ""}&endDate=${
        end || ""
      }&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      //console.log(res);

      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
      // return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/farm-egg-productions/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/farm-egg-productions`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      console.log(res);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/farm-egg-productions/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/farm-egg-productions/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/farm-egg-productions/${id}/status`; // Use the correct ID in the URL
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/farm-egg-productions/multiStatus`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default FarmEggProductionService;
