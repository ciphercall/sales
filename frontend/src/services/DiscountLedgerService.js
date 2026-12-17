import ServiceBase from "./ServiceBase";

class DiscountLedgerService extends ServiceBase {
  async getAll(
    saleId = "",
    saleCategoryId = "",
    dealerId = "",
    totalPrice = "",
    start = "",
    end = "",
  ) {
    try {
      // const url = `${this.baseURL}/api/v2/dis-ledgers`;
      const url = `${this.baseURL}/api/v2/dis-ledgers?saleId=${saleId}&saleCategoryId=${saleCategoryId}&dealerId=${dealerId}&totalPrice=${totalPrice}&startDate=${start}&endDate=${end}`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/dis-ledgers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/dis-ledgers`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/dis-ledgers/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/dis-ledgers/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default DiscountLedgerService;
