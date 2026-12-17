import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class ChicksPriceService extends ServiceBase {
  async getAll(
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
      const url = `${this.baseURL}/api/v2/chicks-price?dealerId=${dealerId}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      console.log("API Response:", res);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-price/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-price`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-price/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-price/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/chip/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/c-prices/multi-status`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getCDetails(id = null) {
    try {
      const url = id
        ? `${this.baseURL}/api/v2/cp-details?id=${id}`
        : `${this.baseURL}/api/v2/cp-details`;

      const res = await this.axios.get(url);

      return res?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default ChicksPriceService;
