import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class PaymentReceiveReportService extends ServiceBase {
  // async getAllPre(
  //   companyId = '',
  //   recType = '',
  //   chartOfHeadId = '',
  //   paymentFor = '',
  //   paymentType = '',
  //   status = '',
  //   start = '',
  //   end = '',
  //   page = 1,
  //   limit = 10
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/payment-receive-reports?companyId=${
  //       companyId || ''
  //     }&recType=${recType || ''}&chartOfHeadId=${
  //       chartOfHeadId || ''
  //     }&paymentFor=${paymentFor || ''}&paymentType=${
  //       paymentType || ''
  //     }&status=${status}&startDate=${start || ''}&endDate=${
  //       end || ''
  //     }&page=${page}&limit=${limit}`;
  //     const res = await this.axios.get(url);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  // async getAll(
  //   companyId = '',
  //   recType = '',
  //   chartOfHeadId = '',
  //   paymentFor = '',
  //   paymentType = '',
  //   status = '',
  //   start = '',
  //   end = ''
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/payment-receive-reports?companyId=${
  //       companyId || ''
  //     }&recType=${recType || ''}&chartOfHeadId=${
  //       chartOfHeadId || ''
  //     }&paymentFor=${paymentFor || ''}&paymentType=${
  //       paymentType || ''
  //     }&status=${status}&startDate=${start || ''}&endDate=${end || ''}`;
  //     const res = await this.axios.get(url);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  buildParams(filters = {}) {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      const normalized = Array.isArray(value) ? value.join(",") : value;
      if (
        normalized !== null &&
        normalized !== undefined &&
        normalized !== ""
      ) {
        params.set(key, String(normalized));
      }
    });
    return params;
  }

  async getAll(filters = {}) {
    const params = this.buildParams(filters);
    const { data } = await this.axios.get(
      `${this.baseURL}/api/v2/payment-receive-reports?${params.toString()}`,
    );
    return data;
  }

  async getDealerOptions(filters = {}) {
    const params = this.buildParams(filters);
    const { data } = await this.axios.get(
      `${this.baseURL}/api/v2/payment-receive-reports/dealer-options?${params.toString()}`,
    );
    return data?.data || [];
  }
}

export default PaymentReceiveReportService;
