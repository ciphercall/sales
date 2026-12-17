import ServiceBase from "./ServiceBase";

class FeedDeliveryService extends ServiceBase {
  async getAll(
    feedId = "",
    dealerId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
  ) {
    try {
      const url = `${
        this.baseURL
      }/api/v2/feed-deliveries?feedId=${feedId}&dealerId=${dealerId}&childCategoryId=${
        childCategoryId || ""
      }&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-deliveries/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-deliveries`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-deliveries/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-deliveries/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default FeedDeliveryService;
