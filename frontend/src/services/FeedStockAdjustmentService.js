import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class FeedStockAdjustmentService extends ServiceBase {
  async getAll(
    adjId = "",
    sectorId = "",
    childCategoryId = "",
    productId = "",
    adjCategory = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/feed-adjustments?adjId=${
        adjId || ""
      }&sectorId=${sectorId || ""}&childCategoryId=${
        childCategoryId || ""
      }&productId=${productId || ""}&adjCategory=${
        adjCategory || ""
      }&status=${status}&startDate=${start || ""}&endDate=${
        end || ""
      }&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      //console.log(res);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }
  async getOne(adjId) {
    try {
      const url = `${this.baseURL}/api/v2/feed-adjustments/${adjId}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-adjustments`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      // console.log("res from create", res);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(adjId, payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-adjustments/${adjId}`; // Use adjId explicitly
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
      const url = `${this.baseURL}/api/v2/feed-adjustments/${id}`;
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

  // async updateStatus(adjId, status) {
  //   try {
  //     const payload = { status };
  //     const url = `${this.baseURL}/api/v2/egg-adjustments/${adjId}/status`;
  //     const res = await this.axios.post(url, payload);
  //     if (res?.data?.message) {
  //       toast.success(res?.data?.message);
  //     } else if (res?.message) {
  //       toast.success(res?.message);
  //     }
  //     return res?.data;
  //   } catch (err) {
  //     toast.error(getErrorMessage(err, "The request failed. Please try again."));
  //     throw err;
  //   }
  // }

  async updateStatus(adjId, status) {
    try {
      const payload = { status };
      console.log("payload", payload);

      const url = `${this.baseURL}/api/v2/feed-adjustments/${adjId}/status`;
      const res = await this.axios.post(url, payload);
      if (res?.data?.message) {
        toast.success(res.data.message);
      }
      return res?.data;
    } catch (err) {
      toast.error("Failed to update status");
      throw err;
    }
  }

  async getAdjustmentDetails(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-adjustments/details/${id}`;
      const res = await this.axios.get(url);
      return res?.data || {}; // Adjusted to return the entire data object as the backend response structure differs
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to fetch adjustment details.",
      );
      throw err;
    }
  }
}

export default FeedStockAdjustmentService;
