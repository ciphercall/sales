import ServiceBase from "./ServiceBase";

class SalesTargetPlanService extends ServiceBase {
  constructor() {
    super();

    this.endpoint = `${this.baseURL}/api/v2/sales-target-plans`;
  }

  async getAll(params = {}) {
    const response = await this.axios.get(this.endpoint, {
      params,
    });

    return response?.data || {};
  }

  async getById(id) {
    const response = await this.axios.get(`${this.endpoint}/${id}`);

    return response?.data?.data || null;
  }

  async store(payload) {
    const response = await this.axios.post(this.endpoint, payload);

    return response?.data || {};
  }

  async update(id, payload) {
    const response = await this.axios.post(`${this.endpoint}/${id}`, payload);

    return response?.data || {};
  }

  async updateStatus(id, status) {
    const response = await this.axios.post(`${this.endpoint}/${id}/status`, {
      status,
    });

    return response?.data || {};
  }

  async destroy(id) {
    const response = await this.axios.delete(`${this.endpoint}/${id}`);

    return response?.data || {};
  }

  // Zone-wise Target Achievement Report
  async getAchievementReport(params = {}) {
    const response = await this.axios.get(
      `${this.endpoint}/achievement-report`,
      {
        params: {
          targetPlanId: params.targetPlanId,
          zoneId: params.zoneId || undefined,
          employeeId: params.employeeId || undefined,
        },
      },
    );

    return response?.data || {};
  }
}

export default SalesTargetPlanService;
