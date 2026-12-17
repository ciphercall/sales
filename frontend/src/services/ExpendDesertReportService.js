import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class ExpendDesertReportService extends ServiceBase {
  async getAllPre(
    companyId = "",
    recType = "",
    chartOfHeadId = "",
    paymentFor = "",
    paymentType = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/expend-desert-reports?companyId=${
        companyId || ""
      }&recType=${recType || ""}&chartOfHeadId=${
        chartOfHeadId || ""
      }&paymentFor=${paymentFor || ""}&paymentType=${
        paymentType || ""
      }&status=${status}&startDate=${start || ""}&endDate=${
        end || ""
      }&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAll(
    companyId = "",
    recType = "",
    chartOfHeadId = "",
    paymentFor = "",
    paymentType = "",
    status = "",
    start = "",
    end = "",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/expend-desert-reports?companyId=${
        companyId || ""
      }&recType=${recType || ""}&chartOfHeadId=${
        chartOfHeadId || ""
      }&paymentFor=${paymentFor || ""}&paymentType=${
        paymentType || ""
      }&status=${status}&startDate=${start || ""}&endDate=${end || ""}`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default ExpendDesertReportService;
