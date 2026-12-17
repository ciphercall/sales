import { activeModule } from "@/constant/modules";
import ServiceBase from "./ServiceBase";

const endpoints = activeModule.endpoints;
const tenderUrl = `${activeModule.endpoints.tenders}`;

const asList = (value) => (Array.isArray(value) ? value : []);

// Drops empty filters so the API never receives `status=&q=` noise.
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

export default class EggTenderService extends ServiceBase {
  /** Dropdown payloads: dealers, products, sectors, sms templates... */
  async getOptions() {
    const res = await this.axios.get(`${this.baseURL}${endpoints.options}`);

    return res?.data?.data;
  }

  /** Next auto generated tender code (TND-...). */
  async getNextCode() {
    const res = await this.axios.get(`${this.baseURL}${tenderUrl}/next-code`);

    return res?.data?.data;
  }

  /**
   * @param {object} filters q, status, sectorId, dateFrom, dateTo, page, limit
   * @returns {Promise<{data: Array, meta: object}>}
   */
  async getAll(filters = {}) {
    const res = await this.axios.get(
      withQuery(`${this.baseURL}${tenderUrl}`, {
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
    const res = await this.axios.get(`${this.baseURL}${tenderUrl}/${id}`);

    return res?.data?.data;
  }

  async create(payload) {
    const res = await this.axios.post(`${this.baseURL}${tenderUrl}`, payload);

    return res?.data?.data;
  }

  async update(id, payload) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/${id}`,
      payload,
    );

    return res?.data?.data;
  }

  async remove(id) {
    const res = await this.axios.delete(`${this.baseURL}${tenderUrl}/${id}`);

    return res?.data;
  }

  /**
   * Renders the sms body with the selected dealers without sending it.
   * @param {{smsBody: string}} payload
   */
  async previewSms(payload) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/sms-preview`,
      payload,
    );

    return res?.data?.data;
  }

  async sendSms(id, force = false) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/${id}/send-sms`,
      { force },
    );

    return res?.data?.data;
  }

  async getBids(id) {
    const res = await this.axios.get(`${this.baseURL}${tenderUrl}/${id}/bids`);

    return res?.data?.data;
  }

  /**
   * Locks the winning price for one tender item.
   * @param {{tenderItemId: number|string, price: number|string}} payload
   */
  async selectPrice(id, payload) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/${id}/select-price`,
      payload,
    );

    return res?.data?.data;
  }

  /**
   * @param {object} params page, limit, ...
   * @returns {Promise<{data: Array, meta: object}>}
   */
  async getSmsHistory(id, params = {}) {
    const res = await this.axios.get(
      withQuery(`${this.baseURL}${tenderUrl}/${id}/sms-history`, params),
    );

    return {
      data: asList(res?.data?.data),
      meta: res?.data?.meta || {},
    };
  }

  async updateStatus(id, status) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/${id}/status`,
      { status },
    );

    return res?.data;
  }

  async close(id) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/${id}/close`,
    );

    return res?.data;
  }

  async finish(id) {
    const res = await this.axios.post(
      `${this.baseURL}${tenderUrl}/${id}/finish`,
    );

    return res?.data;
  }
}
