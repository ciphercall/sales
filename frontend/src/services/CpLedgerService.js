import ServiceBase from "./ServiceBase";

class CpLedgerService extends ServiceBase {
  async getAll(
    hatcheryId = "",
    childCategoryId = "",
    productId = "",
    transactionType = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${
        this.baseURL
      }/api/v2/cp-ledgers?hatcheryId=${hatcheryId}&childCategoryId=${
        childCategoryId || ""
      }&productId=${productId}&transactionType=${
        transactionType || ""
      }&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);

      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/cp-ledgers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/cp-ledgers`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/cp-ledgers/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/cp-ledgers/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default CpLedgerService;
