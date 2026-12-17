import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class BankLedgerService extends ServiceBase {
  // async bankLedgerReport(payload) {
  //   try {
  //     const { chartOfHeadId, fromDate, toDate } = payload;
  //     const url = `${this.baseURL}/api/v2/bank-ledger-report/${chartOfHeadId}`;
  //     const res = await this.axios.post(url, { fromDate, toDate });
  //     return res?.data?.data || { previousBalance: 0, reportData: [] };
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async bankLedgerReport(payload) {
    try {
      const { chartOfHeadId, companyId, fromDate, toDate } = payload;
      const url = `${this.baseURL}/api/v2/bank-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { companyId, fromDate, toDate });
      return res?.data?.data || { previousBalance: 0, reportData: [] };
    } catch (err) {
      throw err;
    }
  }
}

export default BankLedgerService;
