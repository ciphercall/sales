import ServiceBase from "./ServiceBase";

class BankListService extends ServiceBase {
  async getAll(
    bankName = "",
    bankBranch = "",
    bankaAccountType = "",
    accountNo = "",
    status = "",
  ) {
    try {
      //const url = `${this.baseURL}/api/v2/bank-lists`;
      const url = `${this.baseURL}/api/v2/bank-lists?bankName=${
        bankName || ""
      }&bankBranch=${bankBranch || ""}&bankaAccountType=${
        bankaAccountType || ""
      }&accountNo=${accountNo || ""}&status=${status || ""}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/bank-lists/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/bank-lists`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/bank-lists/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/bank-lists/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/bnk/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getBankList() {
    try {
      const url = `${this.baseURL}/api/v2/get-bank-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getSalesInvoiceData(id) {
    try {
      const url = `${this.baseURL}/api/v2/get-sales-data?dealerId=${id}`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFeedSalesInvoiceData(id) {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-sales-data?dealerId=${id}`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getChicksSalesInvoiceData(id) {
    try {
      const url = `${this.baseURL}/api/v2/get-chicks-sales-data?dealerId=${id}`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default BankListService;
