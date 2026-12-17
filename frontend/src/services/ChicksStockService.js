import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class ChicksStockService extends ServiceBase {
  async getAll(
    sectorId = "",
    childCategoryId = "",
    productId = "",
    breedId = "",
    start = "",
    end = "",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-stocks?sectorId=${
        sectorId || ""
      }&childCategoryId=${childCategoryId || ""}&productId=${
        productId || ""
      }&breedId=${breedId || ""}&startDate=${start || ""}&endDate=${end || ""}`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getSectorWiseStock(sectorId) {
    try {
      const url = `${this.baseURL}/api/v2/get-sector-wise-stock?sectorId=${sectorId}`;
      const res = await this.axios.get(url);
      return res?.data || [];
    } catch (err) {
      console.error("Failed to fetch sector wise stock:", err);
      throw err;
    }
  }

  async getSectorProductBatches(sectorId) {
    try {
      const url = `${this.baseURL}/api/v2/get-sector-product-batches?sectorId=${sectorId}`;
      const res = await this.axios.get(url);
      return res?.data || [];
    } catch (err) {
      console.error("Failed to fetch sector wise stock:", err);
      throw err;
    }
  }
}

export default ChicksStockService;
