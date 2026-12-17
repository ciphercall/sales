import ServiceBase from "./ServiceBase";

class ChicksDailyPriceHistoryService extends ServiceBase {
  async getAll(childCategoryId = "", pId = "", start = "", end = "") {
    try {
      const url = `${this.baseURL}/api/v2/d-cp-history?childCategoryId=${
        childCategoryId || ""
      }&pId=${pId || ""}&startDate=${start || ""}&endDate=${end || ""}`;

      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default ChicksDailyPriceHistoryService;
