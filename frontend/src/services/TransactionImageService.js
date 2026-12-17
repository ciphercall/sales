import ServiceBase from "./ServiceBase";

class TransactionImageService extends ServiceBase {
  basePath = "/api/v2/transaction-images";

  // =========================================================
  // Get All
  // =========================================================
  async getAll(params = {}) {
    try {
      const response = await this.axios.get(`${this.baseURL}${this.basePath}`, {
        params,
      });

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  // =========================================================
  // Get One
  // =========================================================
  async getOne(id) {
    try {
      const response = await this.axios.get(
        `${this.baseURL}${this.basePath}/${id}`,
      );

      return response?.data?.data;
    } catch (error) {
      throw error;
    }
  }

  // =========================================================
  // Build Form Data
  // =========================================================
  buildFormData(payload = {}) {
    const formData = new FormData();

    Object.entries(payload).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") {
        return;
      }

      // extra_meta array/object হলে JSON string
      if (key === "extra_meta") {
        if (typeof value === "string") {
          formData.append(key, value);
        } else {
          formData.append(key, JSON.stringify(value));
        }

        return;
      }

      formData.append(key, value);
    });

    return formData;
  }

  // =========================================================
  // Create
  // =========================================================
  async create(payload) {
    try {
      const formData = this.buildFormData(payload);

      const response = await this.axios.post(
        `${this.baseURL}${this.basePath}`,
        formData,
      );

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  // =========================================================
  // Update
  // =========================================================
  async update(id, payload) {
    try {
      const formData = this.buildFormData(payload);

      const response = await this.axios.post(
        `${this.baseURL}${this.basePath}/${id}`,
        formData,
      );

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  // =========================================================
  // Status Update
  // =========================================================
  async updateStatus(id, status) {
    try {
      const response = await this.axios.post(
        `${this.baseURL}/api/v2/transaction-images/${id}/status`,
        {
          ingest_status: status,
        },
      );

      return response?.data;
    } catch (error) {
      throw error;
    }
  }
  // =========================================================
  // Delete
  // =========================================================
  async delete(id) {
    try {
      const response = await this.axios.delete(
        `${this.baseURL}${this.basePath}/${id}`,
      );

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  // =========================================================
  // Print All
  // =========================================================
  async getAllForPrint(params = {}) {
    try {
      const firstResponse = await this.getAll({
        ...params,
        page: 1,
        limit: 500,
      });

      let rows = firstResponse?.data || [];

      const lastPage = Number(firstResponse?.meta?.last_page || 1) || 1;

      if (lastPage <= 1) {
        return rows;
      }

      for (let page = 2; page <= lastPage; page++) {
        const response = await this.getAll({
          ...params,
          page,
          limit: 500,
        });

        rows = [...rows, ...(response?.data || [])];
      }

      return rows;
    } catch (error) {
      throw error;
    }
  }
}

export default TransactionImageService;
