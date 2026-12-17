import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class FeedStockService extends ServiceBase {
  // async getAll000(
  //   sectorId = "",
  //   childCategoryId = "",
  //   productId = "",
  //   start = "",
  //   end = "",
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/feed-stocks?sectorId=${
  //       sectorId || ""
  //     }&childCategoryId=${childCategoryId || ""}&productId=${
  //       productId || ""
  //     }&startDate=${start || ""}&endDate=${end || ""}`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  // async getAll001(
  //   sectorId = "",
  //   childCategoryId = "",
  //   productId = "",
  //   start = "",
  //   end = "",
  //   page = 1,
  //   limit = 200,
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/feed-stocks?sectorId=${
  //       sectorId || ""
  //     }&childCategoryId=${childCategoryId || ""}&productId=${
  //       productId || ""
  //     }&startDate=${start || ""}&endDate=${end || ""}&page=${page}&limit=${limit}`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     // return res?.data?.data || [];
  //     return {
  //       mergedData: res?.data?.data || [],
  //       total: res?.data?.meta?.total || 0,
  //     };
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(
    sectorId = "",
    childCategoryId = "",
    productId = "",
    start = "",
    end = "",
    page = 1,
    limit = 200,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/feed-stocks?sectorId=${
        sectorId || ""
      }&childCategoryId=${childCategoryId || ""}&productId=${
        productId || ""
      }&startDate=${start || ""}&endDate=${end || ""}&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);

      return {
        mergedData: res?.data?.data || [],
        latestClosingBalances: res?.data?.latestClosingBalances || [],
        total: res?.data?.meta?.total || 0,
      };
    } catch (err) {
      throw err;
    }
  }

  // async getAllWSStock(
  //   sectorId = "",
  //   childCategoryId = "",
  //   productId = "",
  //   start = "",
  //   end = "",
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/ws-stocks?sectorId=${
  //       sectorId || ""
  //     }&childCategoryId=${childCategoryId || ""}&productId=${
  //       productId || ""
  //     }&startDate=${start || ""}&endDate=${end || ""}`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAllFZStock(
    sectorId = "",
    childCategoryId = "",
    productId = "",
    start = "",
    end = "",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/fz-stocks?sectorId=${
        sectorId || ""
      }&childCategoryId=${childCategoryId || ""}&productId=${
        productId || ""
      }&startDate=${start || ""}&endDate=${end || ""}`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getProductStocksByChildCategory(payload) {
    try {
      const { sectorId, childCategoryId } = payload;
      const url = `${this.baseURL}/api/v2/get-production-FeedStock?sectorId=${sectorId}&childCategoryId=${childCategoryId}`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getProductStocksByChildCategory(payload) {
    try {
      const { sectorId, childCategoryId } = payload;
      //const url = `/api/v2/get-production-EggStock?sectorId=${sectorId}&childCategoryId=${childCategoryId}`;
      const url = `${this.baseURL}/api/v2/get-production-FeedStock?sectorId=${sectorId}&childCategoryId=${childCategoryId}`;

      const res = await this.axios.get(url);

      if (res?.data?.status === "success" && res?.data?.data) {
        return res.data.data;
      } else {
        return [];
      }
    } catch (err) {
      console.error("Error fetching product stocks by child category:", err);
      throw err;
    }
  }

  async getProductStocksByChildCategory(payload) {
    try {
      const { sectorId, childCategoryId } = payload;
      const url = `${this.baseURL}/api/v2/get-production-FeedStock?sectorId=${sectorId}&childCategoryId=${childCategoryId}`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default FeedStockService;
