import ServiceBase from "./ServiceBase";

class SalesEmployeeFlatService extends ServiceBase {
  async getAll() {
    const url = `${this.baseURL}/api/v2/sales-employees-flat`;
    const res = await this.axios.get(url);

    return res?.data?.data || [];
  }

  async update(id, payload) {
    const url = `${this.baseURL}/api/v2/sales-employees-flat/${id}`;
    const res = await this.axios.post(url, payload);

    return res?.data;
  }

  async employeeeSuspenseLedgers000() {
    try {
      const url = `${this.baseURL}/api/v2/suspense-emp-ledgers`;
      const res = await this.axios.get(url);
      // console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async employeeeSuspenseLedgers(companyId, employeeId = null) {
    try {
      const url = `${this.baseURL}/api/v2/suspense-emp-ledgers`;

      const params = {
        company_id: companyId,
      };

      if (employeeId) {
        params.employeeId = employeeId;
      }

      const res = await this.axios.get(url, {
        params,
      });

      return res?.data?.data || [];
    } catch (err) {
      console.error("employeeeSuspenseLedgers failed:", err);
      throw err;
    }
  }
}

export default SalesEmployeeFlatService;
