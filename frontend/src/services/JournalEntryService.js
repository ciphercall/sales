import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class JournalEntryService extends ServiceBase {
  async getAll(
    voucherNo = "",
    companyId = "",
    debitHeadId = "",
    creditHeadId = "",
    status = "",
    start = "",
    end = "",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/journal-entries?voucherNo=${
        voucherNo || ""
      }&companyId=${companyId || ""}&debitHeadId=${
        debitHeadId || ""
      }&creditHeadId=${creditHeadId || ""}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/journal-entries/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/journal-entries`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      // console.log("res from create", res);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    console.log("id", id);
    console.log("payload", payload);

    try {
      const url = `${this.baseURL}/api/v2/journal-entries/${id}/update`;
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
      const url = `${this.baseURL}/api/v2/journal-entries/${id}`;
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

  async autoGenerateJournalVouNo() {
    try {
      const url = `${this.baseURL}/api/v2/auto-gen-jre-vou-no`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.voucherNo || null;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(payload) {
    try {
      // const payload = { status };
      const url = `${this.baseURL}/api/v2/journal-entries/update-status`;
      console.log("Payload: in", payload); // Debugging
      const res = await this.axios.post(url, payload);
      console.log("Response:", res.data); // Debugging
      return res?.data;
    } catch (err) {
      console.error("Error:", err.response?.data || err.message);
      throw err;
    }
  }

  async getCompanyLedgers(companyId) {
    const url = `${this.baseURL}/api/v2/journal-entry-company-ledgers`;
    const res = await this.axios.get(url, { params: { companyId } });
    return res?.data?.data || [];
  }
}

export default JournalEntryService;
