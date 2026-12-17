import ServiceBase from "./ServiceBase";

class DailyPriceHistoryService extends ServiceBase {
  async getAll(childCategoryId = "", productId = "", start = "", end = "") {
    try {
      const url = `${this.baseURL}/api/v2/daily-p-h?childCategoryId=${
        childCategoryId || ""
      }&productId=${productId || ""}&startDate=${start || ""}&endDate=${
        end || ""
      }`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // async getByProductId(productId) {
  //   try {
  //     const data = await this.getAll(productId);
  //     return data[0] || {};
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getByProductId(productId) {
    try {
      // Correct: childCategoryId = '', productId = productId
      const data = await this.getAll("", productId);
      return data[0] || {};
    } catch (err) {
      throw err;
    }
  }
}

export default DailyPriceHistoryService;
