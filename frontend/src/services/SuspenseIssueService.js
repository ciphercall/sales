import ServiceBase from "./ServiceBase";

const asList = (value) => (Array.isArray(value) ? value : []);
const ids = (value) => (Array.isArray(value) ? value.join(",") : (value ?? ""));
const scalar = (value, fallback) =>
  Number((Array.isArray(value) ? value[0] : value) ?? fallback);

export default class SuspenseIssueService extends ServiceBase {
  async getAll(filters = {}, page = 1, limit = 50) {
    const params = new URLSearchParams({
      company_id: ids(filters.company_id),
      sector_id: ids(filters.sector_id),
      paymentHead_id: ids(filters.paymentHead_id),
      employee_id: ids(filters.employee_id),
      status: filters.status || "",
      start_date: filters.start_date || "",
      end_date: filters.end_date || "",
      page: String(page),
      limit: String(limit),
    });
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/suspense-issues?${params}`,
    );
    const body = res?.data || {},
      meta = body.meta || {};
    return {
      data: asList(body.data),
      total: scalar(meta.total, 0),
      current_page: scalar(meta.current_page, page),
      per_page: scalar(meta.per_page, limit),
      totalAdvanceAmount: scalar(meta.totalAdvanceAmount, 0),
      totalStatus: meta.totalStatus || {},
    };
  }

  async getOne(id) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/suspense-issues/${id}`,
    );
    return res?.data?.data;
  }

  async create(payload) {
    const res = await this.axios.post(
      `${this.baseURL}/api/v2/suspense-issues`,
      payload,
      this.multipartConfig,
    );
    return res?.data;
  }

  async update(id, payload) {
    const res = await this.axios.post(
      `${this.baseURL}/api/v2/suspense-issues/${id}`,
      payload,
      this.multipartConfig,
    );
    return res?.data;
  }

  async delete(id) {
    const res = await this.axios.delete(
      `${this.baseURL}/api/v2/suspense-issues/${id}`,
    );
    return res?.data;
  }

  async updateStatus(id, payload) {
    const res = await this.axios.post(
      `${this.baseURL}/api/v2/suspense-issues/${id}/status`,
      payload,
    );
    return res?.data;
  }

  async getCompanies() {
    const res = await this.axios.get(`${this.baseURL}/api/v2/get-com-list`);
    return asList(res?.data?.data);
  }

  async getSectors() {
    const res = await this.axios.get(`${this.baseURL}/api/v2/getsectorlisturl`);
    return asList(res?.data?.data);
  }

  // async getEmployees(params = {}) {
  //   const res = await this.axios.get(
  //     `${this.baseURL}/api/v2/sales-employees-flat`,
  //     { params },
  //   );
  //   return asList(res?.data?.data);
  // }

  async getEmployees(params = {}) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/suspense-emp-ledgers`,
      { params },
    );
    return asList(res?.data?.data);
  }

  async getBankList() {
    const res = await this.axios.get(`${this.baseURL}/api/v2/get-bank-list`);
    return asList(res?.data?.data);
  }

  async getPaymentHeadOptions(paymentMethod, employeeId) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/employee-bank-head`,
      {
        params: {
          payment_method: paymentMethod,
          sales_employee_id: employeeId,
        },
      },
    );
    return asList(res?.data?.data);
  }

  async getEmployeeLedger(employeeId, companyId) {
    if (!companyId || !employeeId) return null;
    const employees = await this.getEmployees({
      employeeId,
      company_id: companyId,
    });
    return employees[0] || null;
  }

  async createEmployeeLedger000(employeeId) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/accounts/sync-employee-ledgers`,
      { params: { employee_id: employeeId } },
    );
    return res?.data;
  }

  async createEmployeeLedger(employeeId, companyId) {
    try {
      const res = await this.axios.get(
        `${this.baseURL}/api/v2/accounts/sync-employee-ledgers`,
        {
          params: {
            employee_id: employeeId,
            company_id: companyId,
          },
        },
      );

      return res?.data;
    } catch (err) {
      console.error("createEmployeeLedger failed:", err);
      throw err;
    }
  }
}
