import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class BankClosingBalanceService extends ServiceBase {
  async getBankClosingBalanceReport(filters = {}) {
    try {
      const queryParams = new URLSearchParams(filters).toString();
      const url = `${this.baseURL}/api/v2/bank-closing-balance-report?${queryParams}`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default BankClosingBalanceService;
