import ServiceBase from "./ServiceBase";

class ProductionSettingService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v2/pro-settings-list`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/pro-settings-list/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/pro-settings-list`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFilterSettingIds() {
    try {
      const url = `${this.baseURL}/api/v2/filter-settings-list`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default ProductionSettingService;
