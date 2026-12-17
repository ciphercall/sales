import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class PaymentReceiveInfoService extends ServiceBase {
  async getAll(
    voucherNo = "",
    chartOfHeadId = "",
    companyId = "",
    paymentFor = "",
    paymentType = "",
    amount = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/pr-infos?voucherNo=${
        voucherNo || ""
      }&chartOfHeadId=${chartOfHeadId || ""}&companyId=${
        companyId || ""
      }&paymentFor=${paymentFor || ""}&paymentType=${
        paymentType || ""
      }&amount=${
        amount || ""
      }&status=${status}&startDate=${start || ""}&endDate=${
        end || ""
      }&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      //console.log(res);
      // return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }
  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/pr-infos/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/pr-infos`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      // console.log("res from create", res);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/payment-receive-info-update/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      if (res?.data?.message) {
        toast.success(res?.data?.message);
      } else if (res?.message) {
        toast.success(res?.message);
      }
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/pr-infos/${id}`;
      const res = await this.axios.delete(url);
      if (res?.data?.message) {
        toast.success(res?.data?.message);
      } else if (res?.message) {
        toast.success(res?.message);
      }
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async autoGenerateNextVouNo() {
    try {
      const url = `${this.baseURL}/api/v2/auto-gen-next-vou-no`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.voucherNo || null;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/update-payment-receive-status/${id}`;
      console.log("Payload:", payload); // Debugging
      const res = await this.axios.post(url, payload);
      console.log("Response:", res.data); // Debugging
      return res?.data;
    } catch (err) {
      console.error("Error:", err.response?.data || err.message);
      throw err;
    }
  }

  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/multiStatus`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  //history
  async getLast10ByForAndHead({ paymentFor, chartOfHeadId, companyId } = {}) {
    try {
      const params = new URLSearchParams();

      if (paymentFor) params.append("paymentFor", paymentFor);
      if (chartOfHeadId) params.append("chartOfHeadId", chartOfHeadId);
      if (companyId) params.append("companyId", companyId); // optional

      const url = `${this.baseURL}/api/v2/payment-receive/last-10?${params.toString()}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //

  async getDealerPaymentStatusSummary(dealerId) {
    try {
      const url = `${this.baseURL}/api/v2/payment-receive/dealer-status-summary/${dealerId}`;

      const res = await this.axios.get(url);

      return (
        res?.data?.data || {
          pendingAmount: 0,
          authorizedAmount: 0,
          pendingCount: 0,
          authorizedCount: 0,
        }
      );
    } catch (err) {
      console.error("Failed to fetch dealer payment summary:", err);
      throw err;
    }
  }
}

export default PaymentReceiveInfoService;
