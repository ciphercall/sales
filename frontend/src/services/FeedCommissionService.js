import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class FeedCommissionService extends ServiceBase {
  async getAll(
    commissionNo = "",
    companyId = "",
    commissionType = "",
    dealerId = "",
    zoneId = "",
    //categoryId = '',
    childCategoryId = "",
    productId = "",
    incentiveCashBack = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/commission?commissionNo=${
        commissionNo || ""
      }&companyId=${companyId || ""}&commissionType=${
        commissionType || ""
      }&dealerId=${dealerId || ""}&zoneId=${
        zoneId || ""
      }&childCategoryId=${childCategoryId}&productId=${productId}&incentiveCashBack=${incentiveCashBack}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      // toast.success(res?.data?.message);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/commission/${id}`;
      const res = await this.axios.get(url);
      // toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/commission`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/commission/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/commission/${id}`;
      const res = await this.axios.delete(url);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/commission/status/update/${id}`; // Use the correct ID in the URL
      const res = await this.axios.post(url, payload);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getCommissionList() {
    try {
      const url = `${this.baseURL}/api/v2/get-commis-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  //
  async getDealerCommissions(dealerId) {
    try {
      const url = `${this.baseURL}/api/v2/dealer-commissions/${dealerId}`;
      const res = await this.axios.get(url);

      // Check if response data exists and return commissions
      return res?.data?.data || [];
    } catch (err) {
      console.error("Error fetching dealer commissions:", err);
      throw new Error("Failed to fetch dealer commissions");
    }
  }

  //% with amount
  async getDealerCommissionsAmount(dealerId) {
    try {
      const url = `${this.baseURL}/api/v2/dealer-commissions-amount/${dealerId}`;
      const res = await this.axios.get(url);

      // Check if response data exists and return commissions
      return res?.data?.data || [];
    } catch (err) {
      console.error("Error fetching dealer commissions:", err);
      throw new Error("Failed to fetch dealer commissions");
    }
  }
}

export default FeedCommissionService;
