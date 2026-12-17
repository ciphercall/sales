import ServiceBase from "./ServiceBase";

class AccountDashboardService extends ServiceBase {
  async getMonthlySummary() {
    try {
      const url = `${this.baseURL}/api/v2/account/monthly-summary`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFilteredCollectionSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/filtered-bank-summary`;
      const res = await this.axios.get(url, { params });
      return res?.data?.data || [];
      //return res.data; // contains data + pagination info
    } catch (err) {
      throw err;
    }
  }

  async getCompanyWiseBankSummary() {
    try {
      const url = `${this.baseURL}/api/v2/company-bank-summary`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getEggBankTotal(mode = "daily", date = new Date()) {
    try {
      const url = `${this.baseURL}/api/v2/get-egg-bank-total`; // ✅ fixed here
      const params = {
        mode,
        date: date.toISOString().split("T")[0],
      };
      const res = await this.axios.get(url, { params });
      return res?.data?.data || {};
    } catch (err) {
      console.error("API error (getEggBankTotal):", err);
      throw err;
    }
  }

  async getFeedBankTotal(mode = "daily", date = new Date()) {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-bank-total`; // ✅ fixed here
      const params = {
        mode,
        date: date.toISOString().split("T")[0],
      };
      const res = await this.axios.get(url, { params });
      return res?.data?.data || {};
    } catch (err) {
      console.error("API error (getFeedBankTotal):", err);
      throw err;
    }
  }
}
export default AccountDashboardService;
