import ServiceBase from "./ServiceBase";

class ChildCategoryService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v2/child-categories`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/child-categories/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/child-categories`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/child-categories/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/child-categories/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/chi/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getChildCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-child-cate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getChildActiveList() {
    try {
      const url = `${this.baseURL}/api/v2/get-child-active-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedChildCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-child-cate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getChicksChildCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-chicks-child-cate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getLBChildCateList(categoryId = "") {
    try {
      const url = `${this.baseURL}/api/v2/get-lb-child-cate-list`;
      const res = await this.axios.get(url, {
        params: {
          categoryId: categoryId || "",
        },
      });
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getWSChildCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-ws-child-cate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFZChildCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-fz-child-cate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // feed, liveBird, wastage
  async getFLWChildCateList() {
    try {
      const url = `${this.baseURL}/api/v2/get-flw-child-cate-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default ChildCategoryService;
