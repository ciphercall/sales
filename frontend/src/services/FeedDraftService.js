import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";

class FeedDraftService extends ServiceBase {
  async getAll() {
    try {
      console.log("Fetching feed drafts...");
      const url = `${this.baseURL}/api/v2/feed-drafts`;
      const res = await this.axios.get(url);
      const feedDrafts = res?.data?.data || [];
      console.log("Feed drafts fetched:", feedDrafts);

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

      // Merge employee names with feed drafts
      const mergedData = feedDrafts.map((draft) => ({
        ...draft,
        employeeName: employeeMap[draft.salesPerson] || "N/A",
      }));
      console.log("Merged feed drafts with employee names:", mergedData);

      return mergedData;
    } catch (err) {
      console.error("Error fetching drafts or employees:", err);
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-drafts/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-drafts`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-drafts/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-drafts/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/feed-draft/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFeedDraftById(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-drafts/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return draft details
    } catch (err) {
      console.error("Error fetching draft by ID:", err);
      throw err;
    }
  }
}

export default FeedDraftService;
