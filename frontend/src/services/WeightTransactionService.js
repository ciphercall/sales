import ServiceBase from "./ServiceBase";

class WeightTransactionService extends ServiceBase {
  async getAll(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions`;

      const res = await this.axios.get(url, {
        params,
      });

      return (
        res?.data || {
          data: [],
          total: 0,
          current_page: 1,
          last_page: 1,
        }
      );
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions/${id}`;

      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions`;

      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions/${id}`;

      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions/${id}`;

      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFormDropdowns() {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions/dropdowns`;

      const res = await this.axios.get(url);

      return (
        res?.data?.data || {
          sectors: [],
          dealers: [],
          users: [],
        }
      );
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const url = `${this.baseURL}/api/v2/new-weight-transactions/${id}/status`;

      const res = await this.axios.post(url, {
        status: status,
      });

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default WeightTransactionService;
