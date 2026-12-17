import ServiceBase from "./ServiceBase";

class TrImageService extends ServiceBase {
  constructor() {
    super();

    this.endpoint = `${this.baseURL}/api/v2/tr-images`;
  }

  async store(formData) {
    try {
      const response = await this.axios.post(this.endpoint, formData);

      return response?.data || {};
    } catch (err) {
      throw err;
    }
  }

  async getByTransaction(trType, trId) {
    try {
      const response = await this.axios.get(
        `${this.endpoint}/transaction/${encodeURIComponent(trType)}/${trId}`,
      );

      return response?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getByTransactionIds(trType, trIds = []) {
    try {
      if (!Array.isArray(trIds) || trIds.length === 0) {
        return [];
      }

      const params = new URLSearchParams();

      params.append("trType", trType);
      params.append("trIds", trIds.join(","));
      params.append(
        "limit",
        String(Math.min(Math.max(trIds.length * 5, 100), 500)),
      );

      const response = await this.axios.get(
        `${this.endpoint}?${params.toString()}`,
      );

      return response?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async update(id, formData) {
    try {
      const response = await this.axios.post(
        `${this.endpoint}/${id}`,
        formData,
      );

      return response?.data || {};
    } catch (err) {
      throw err;
    }
  }
}

export default TrImageService;
