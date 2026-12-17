import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class BankTransferInfoService extends ServiceBase {
  async getAll(
    btrId = "",
    modeOfTransfer = "",
    status = "",
    start = "",
    end = "",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/bt-infos?btrId=${
        btrId || ""
      }&modeOfTransfer=${modeOfTransfer || ""}&status=${status}&startDate=${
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
      const url = `${this.baseURL}/api/v2/bt-infos/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/bt-infos`;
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
      const url = `${this.baseURL}/api/v2/bt-infos/${id}`;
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
      const url = `${this.baseURL}/api/v2/bt-infos/${id}`;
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

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/bti/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async autoGenerateNextBtrId() {
    try {
      const url = `${this.baseURL}/api/v2/auto-gen-next-btr-id`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.btrId || null;
    } catch (err) {
      throw err;
    }
  }
}

export default BankTransferInfoService;
