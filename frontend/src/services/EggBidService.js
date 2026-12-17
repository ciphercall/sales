import { activeModule } from "@/constant/modules";
import ServiceBase from "./ServiceBase";

const bidsUrl = activeModule.endpoints.bids;

const asList = (value) => (Array.isArray(value) ? value : []);

// Drops empty filters so the API never receives `tenderId=&q=` noise.
const buildQuery = (filters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters || {}).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;
    params.set(key, String(value));
  });

  return params.toString();
};

const withQuery = (url, filters) => {
  const query = buildQuery(filters);
  return query ? `${url}?${query}` : url;
};

export default class EggBidService extends ServiceBase {
  /**
   * @param {object} filters q, tenderId, dealerId, dateFrom, dateTo,
   *                         needsReview, parseSource, sale, page, limit
   * @returns {Promise<{data: Array, meta: object}>}
   */
  async getAll(filters = {}) {
    const res = await this.axios.get(
      withQuery(`${this.baseURL}${bidsUrl}`, {
        page: 1,
        limit: 50,
        ...filters,
      }),
    );

    return {
      data: asList(res?.data?.data),
      meta: res?.data?.meta || {},
    };
  }

  /**
   * Only the two manually editable bid fields are posted.
   * @param {{bidQuantity: number|string, unitBidPrice: number|string}} payload
   */
  async update(id, payload) {
    const res = await this.axios.post(`${this.baseURL}${bidsUrl}/${id}`, {
      bidQuantity: payload?.bidQuantity,
      unitBidPrice: payload?.unitBidPrice,
    });

    return res?.data?.data;
  }

  /** Marks an sms parsed bid as an actual sale. */
  async markSale(id) {
    const res = await this.axios.post(`${this.baseURL}${bidsUrl}/${id}/sale`);

    return res?.data;
  }

  async remove(id) {
    const res = await this.axios.delete(`${this.baseURL}${bidsUrl}/${id}`);

    return res?.data;
  }
}
