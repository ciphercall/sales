import ServiceBase from "./ServiceBase";

const COMPANY_CACHE_KEY = "approved_company_list";

class CompanyService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v2/companies`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/companies/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/companies`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      // company create hole cache refresh/clear
      this.clearComListCache();

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/companies/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      // company update hole cache refresh/clear
      this.clearComListCache();

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/companies/${id}`;
      const res = await this.axios.delete(url);

      // company delete hole cache refresh/clear
      this.clearComListCache();

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/com/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      // status change hole cache refresh/clear
      this.clearComListCache();

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  // async getComList() {
  //   try {
  //     const url = `${this.baseURL}/api/v2/get-com-list`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getComList() {
    try {
      // 1. first localStorage check
      const cached = localStorage.getItem(COMPANY_CACHE_KEY);

      if (cached) {
        return JSON.parse(cached);
      }

      // 2. cache not data found then API call
      const url = `${this.baseURL}/api/v2/get-com-list`;
      const res = await this.axios.get(url);

      const data = res?.data?.data || [];

      // 3. localStorage save
      localStorage.setItem(COMPANY_CACHE_KEY, JSON.stringify(data));

      return data;
    } catch (err) {
      // 4. API fail -- cache return
      const cached = localStorage.getItem(COMPANY_CACHE_KEY);

      if (cached) {
        return JSON.parse(cached);
      }

      throw err;
    }
  }
}

export default CompanyService;
