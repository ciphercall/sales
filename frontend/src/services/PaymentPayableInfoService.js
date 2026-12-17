import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class PaymentPayableInfoService extends ServiceBase {
  // async getAll000(
  //   voucherNo = "",
  //   chartOfHeadId = "",
  //   companyId = "",
  //   paymentType = "",
  //   status = "",
  //   start = "",
  //   end = "",
  //   page = 1,
  //   limit = 10,
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/pp-infos?voucherNo=${
  //       voucherNo || ""
  //     }&chartOfHeadId=${chartOfHeadId || ""}&companyId=${
  //       companyId || ""
  //     }&paymentType=${
  //       paymentType || ""
  //     }&status=${status}&startDate=${start || ""}&endDate=${end || ""}&page=${page}&limit=${limit}`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     //return res?.data?.data || [];
  //     return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(
    voucherNo = "",
    chartOfHeadId = "",
    companyId = "",
    paymentType = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 100,
  ) {
    try {
      const params = new URLSearchParams();

      if (voucherNo) params.append("voucherNo", voucherNo);
      if (chartOfHeadId) params.append("chartOfHeadId", chartOfHeadId);
      if (companyId) params.append("companyId", companyId);
      if (paymentType) params.append("paymentType", paymentType);

      if (status !== "" && status !== null && status !== undefined) {
        params.append("status", status);
      }

      if (start) params.append("startDate", start);
      if (end) params.append("endDate", end);

      params.append("page", page);
      params.append("limit", limit);

      const res = await this.axios.get(
        `${this.baseURL}/api/v2/pp-infos?${params.toString()}`,
      );

      return {
        mergedData: Array.isArray(res?.data?.data) ? res.data.data : [],
        total: Number(res?.data?.meta?.total ?? 0),
        currentPage: Number(res?.data?.meta?.current_page ?? page),
        lastPage: Number(res?.data?.meta?.last_page ?? 1),
      };
    } catch (err) {
      console.error("Payment Payable fetch error:", err);
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/pp-infos/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/pp-infos`;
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
      const url = `${this.baseURL}/api/v2/pp-infos/${id}/update`;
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
      const url = `${this.baseURL}/api/v2/pp-infos/${id}`;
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

  //
  async autoGeneratePayVouNo() {
    try {
      const url = `${this.baseURL}/api/v2/auto-gen-pay-vou-no`;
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
      const url = `${this.baseURL}/api/v2/pp-infos/${id}/update-status`;
      console.log("Payload:", payload); // Debugging
      const res = await this.axios.post(url, payload);
      console.log("Response:", res.data); // Debugging
      return res?.data;
    } catch (err) {
      console.error("Error:", err.response?.data || err.message);
      throw err;
    }
  }

  //history
  async getLast10ByPayAndHead({ paymentFor, chartOfHeadId, companyId } = {}) {
    try {
      const params = new URLSearchParams();

      if (paymentFor) params.append("paymentFor", paymentFor);
      if (chartOfHeadId) params.append("chartOfHeadId", chartOfHeadId);
      if (companyId) params.append("companyId", companyId); // optional

      const url = `${this.baseURL}/api/v2/payment-payable/last-10?${params.toString()}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  ///
  async getVendorLedgers() {
    try {
      const url = `${this.baseURL}/api/v2/payment-payable/vendor-ledgers`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  ///
  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/pp-infos/multi-status`;

      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default PaymentPayableInfoService;
