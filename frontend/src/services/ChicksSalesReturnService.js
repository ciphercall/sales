import ServiceBase from "./ServiceBase";
import EmployeeService from "@/services/EmployeeService";
import { getErrorMessage } from "@/lib/errorEnvelope";

class ChicksSalesReturnService extends ServiceBase {
  async getAll01(
    saleReturnId = "",
    saleId = "",
    dealerId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/cs-returns?saleReturnId=${
        saleReturnId || ""
      }&saleId=${saleId || ""}&dealerId=${
        dealerId || ""
      }&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);

      //return res?.data?.data || [];
      const mergedData = res?.data?.data || [];
      const total = res?.data?.meta?.total || 0;

      return { mergedData, total };
    } catch (err) {
      throw err;
    }
  }

  async getAll(
    saleReturnId = "",
    saleId = "",
    dealerId = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      console.log("Fetching chicks returns...");
      const url = `${this.baseURL}/api/v2/cs-returns?saleReturnId=${
        saleReturnId || ""
      }&saleId=${saleId || ""}&dealerId=${
        dealerId || ""
      }&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      const chicksReturns = res?.data?.data || [];
      console.log("chicks returns fetched:", chicksReturns);

      console.log("Fetching employee data...");
      // Fetch the employee list
      const employeeService = new EmployeeService();
      const employeeList = await employeeService.getSalesEmpList();
      console.log("Employee data fetched:", employeeList);

      // Create a map of employeeId to employeeName
      const employeeMap = employeeList.reduce((acc, employee) => {
        acc[employee.employeeId] = employee.employeeName;
        return acc;
      }, {});
      console.log("Employee map created:", employeeMap);

      // Merge employee names with sales returns
      const mergedData = chicksReturns.map((csr) => ({
        ...csr,
        employeeName: employeeMap[csr.returnBy] || "N/A",
      }));
      console.log("Merged sales returns with employee names:", mergedData);
      //return mergedData;
      return { mergedData, total: res?.data?.meta?.total };
    } catch (err) {
      console.error("Error fetching returns or employees:", err);
      toast.error(getErrorMessage(err, "The request failed. Please try again."));
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/cs-returns/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/cs-returns`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/cs-returns/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/cs-returns/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/csr/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default ChicksSalesReturnService;
