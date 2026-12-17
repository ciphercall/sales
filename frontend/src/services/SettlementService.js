import ServiceBase from "./ServiceBase";

class SettlementService extends ServiceBase {
  async getAll(
    company_id = "",
    employee_id = "",
    sector_id = "",
    status = "",
    start_date = "",
    end_date = "",
    page = 1,
    limit = 50,
  ) {
    try {
      const ids = (value) =>
        Array.isArray(value) ? value.join(",") : (value ?? "");
      const params = new URLSearchParams({
        company_id: ids(company_id),
        employee_id: ids(employee_id),
        sector_id: ids(sector_id),
        status,
        start_date,
        end_date,
        page: String(page),
        limit: String(limit),
      });
      const url = `${this.baseURL}/api/v2/suspense-settlements?${params}`;
      const res = await this.axios.get(url);
      return {
        data: Array.isArray(res?.data?.data) ? res.data.data : [],
        total: res?.data?.meta?.total || 0,
        totalAdvanceAmount: res?.data?.meta?.totalAdvanceAmount || 0,
        totalExpenseAmount: res?.data?.meta?.totalExpenseAmount || 0,
        totalFuelAmount: res?.data?.meta?.totalFuelAmount || 0,
        totalUsedAmount: res?.data?.meta?.totalUsedAmount || 0,
        current_page: res?.data?.meta?.current_page || 1,
        last_page: res?.data?.meta?.last_page || 1,
        per_page: res?.data?.meta?.per_page || limit,
        totalStatus: res?.data?.meta?.totalStatus || {
          all: 0,
        },
      };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/suspense-settlements/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/suspense-settlements`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/suspense-settlements/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/suspense-settlements/${id}`;
      const res = await this.axios.delete(url);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = {
        status,
      };
      const url = `${this.baseURL}/api/v2/suspense-settlements/${id}/status`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async searchSuspenses(filters = {}) {
    try {
      const { company_id, employee_id, sector_id, settlement_id } = filters;

      const params = new URLSearchParams();

      if (company_id) {
        params.append("company_id", company_id);
      }

      if (employee_id) {
        params.append("sales_employee_id", employee_id);
      }

      if (sector_id) {
        params.append("sector_id", sector_id);
      }

      if (settlement_id) {
        params.append("settlement_id", settlement_id);
      }

      const url = `${this.baseURL}/api/v2/suspense-issues/search?${params.toString()}`;

      const res = await this.axios.get(url);

      return res.data?.data || res.data;
    } catch (err) {
      console.error("❌ searchSuspenses failed:", err);
      throw err;
    }
  }

  async getPaymentHeadOptions() {
    return { data: await this.getBankList() };
  }

  async getExpenses(
    company_id = "",
    expense_head_id = "",
    employee_id = "",
    sector_id = "",
    status = "",
    start_date = "",
    end_date = "",
    page = 1,
    limit = 200,
  ) {
    try {
      const employeeIds = Array.isArray(employee_id)
        ? employee_id.join(",")
        : employee_id;
      const sectorIds = Array.isArray(sector_id)
        ? sector_id.join(",")
        : sector_id;
      const url = `${this.baseURL}/api/v2/expenses?company_id=${company_id || ""}&expense_head_id=${expense_head_id || ""}&employee_id=${employeeIds || ""}&sector_id=${sectorIds || ""}&status=${status || ""}&start_date=${start_date || ""}&end_date=${end_date || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      return {
        data: res?.data?.data || [],
        total: res?.data?.meta?.total || 0,
        totalAmount: res?.data?.summary?.totalAmount || 0,
        current_page: res?.data?.meta?.current_page || 1,
        last_page: res?.data?.meta?.last_page || 1,
        statusData: res?.data?.summary?.totalStatus || [],
      };
    } catch (err) {
      throw err;
    }
  }

  async getFuelDetails(
    filterCompany = "",
    filterHead = "",
    filterEmployee = [],
    filterSector = [],
    filterStatus = "",
    start = "",
    end = "",
    page = 1,
    limit = 100,
  ) {
    try {
      const res = await this.axios.get(
        `${this.baseURL}/api/v2/fuel-details-only`,
        {
          params: {
            company_id: filterCompany,
            head_id: filterHead,
            employee_id: Array.isArray(filterEmployee)
              ? filterEmployee.join(",")
              : filterEmployee,
            sector_id: Array.isArray(filterSector)
              ? filterSector.join(",")
              : filterSector,
            status: filterStatus,
            start_date: start,
            end_date: end,
            page,
            limit,
          },
        },
      );
      return {
        data: res?.data?.data || [],
        total: res?.data?.meta?.total || 0,
        current_page: res?.data?.meta?.current_page || 1,
        last_page: res?.data?.meta?.last_page || 1,
        per_page: res?.data?.meta?.per_page || limit,
        companyFuelTotalStatus: res?.data?.companyFuelTotalStatus || {
          all: 0,
          pending: 0,
          approved: 0,
          declined: 0,
          valid: 0,
        },
        totalFuelQty: res?.data?.totalFuelQty || 0,
        totalAmount: res?.data?.totalAmount || 0,
      };
    } catch (err) {
      throw err;
    }
  }

  async getCompanies() {
    const res = await this.axios.get(`${this.baseURL}/api/v2/get-com-list`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  }

  async getSectors() {
    const res = await this.axios.get(`${this.baseURL}/api/v2/getsectorlisturl`);
    return Array.isArray(res?.data?.data) ? res.data.data : [];
  }

  async getEmployees() {
    const rows = [];
    let page = 1;
    let lastPage = 1;
    do {
      const url = `${this.baseURL}/api/v2/sales-employees-flat${page > 1 ? `?page=${page}` : ""}`;
      const res = await this.axios.get(url);
      const body = res?.data;
      const payload = body?.data ?? body;
      const list = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.data)
          ? payload.data
          : Array.isArray(payload?.results)
            ? payload.results
            : [];
      rows.push(...list);
      const meta = body?.meta ?? payload?.meta ?? payload ?? {};
      lastPage = Number(meta.last_page ?? body?.last_page ?? 1) || 1;
      page += 1;
    } while (page <= lastPage);
    return rows;
  }

  async getExpenseHeads() {
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/get-all-expense-names`,
    );
    return res?.data?.data || [];
  }

  async getBankList() {
    const res = await this.axios.get(`${this.baseURL}/api/v2/get-bank-list`);
    return res?.data?.data || [];
  }
}

export default SettlementService;
