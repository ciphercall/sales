import { activeModule } from "@/constant/modules";
import ServiceBase from "./ServiceBase";

const messagesUrl = activeModule.endpoints.messages;

const asList = (value) => (Array.isArray(value) ? value : []);

// Drops empty filters so the API never receives `parseStatus=&q=` noise.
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

export default class EggMessageService extends ServiceBase {
  /**
   * @param {object} filters q, dateFrom, dateTo, parseStatus, tenderId,
   *                         dealerId, page, limit
   * @returns {Promise<{data: Array, meta: object}>}
   */
  async getAll(filters = {}) {
    const res = await this.axios.get(
      withQuery(`${this.baseURL}${messagesUrl}`, {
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

  async getOne(id) {
    const res = await this.axios.get(`${this.baseURL}${messagesUrl}/${id}`);

    return res?.data?.data;
  }

  /** Pulls the sms inbox immediately instead of waiting for the cron. */
  async fetchNow() {
    const res = await this.axios.post(
      `${this.baseURL}${messagesUrl}/fetch-now`,
    );

    return res?.data?.data;
  }

  /**
   * Links a parsed sms message to a tender item / dealer as a real bid.
   * @param {{tenderId: number|string, tenderItemId: number|string,
   *          dealerId: number|string, unitBidPrice: number|string,
   *          bidQuantity: number|string}} payload
   */
  async resolveBid(id, payload) {
    const res = await this.axios.post(
      `${this.baseURL}${messagesUrl}/${id}/resolve-bid`,
      {
        tenderId: payload?.tenderId,
        tenderItemId: payload?.tenderItemId,
        dealerId: payload?.dealerId,
        unitBidPrice: payload?.unitBidPrice,
        bidQuantity: payload?.bidQuantity,
      },
    );

    return res?.data?.data;
  }
}
