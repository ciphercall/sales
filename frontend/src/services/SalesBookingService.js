import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";

class SalesBookingService extends ServiceBase {
  async getAll(
    bookingId = "",
    dealerId = "",
    bookingPointId = "",
    childCategoryId = "",
    productId = "",
    bookingPerson = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      console.log("Fetching sales bookings...");
      const url = `${this.baseURL}/api/v2/s-bookings?bookingId=${bookingId}&dealerId=${dealerId}&bookingPointId=${bookingPointId}&childCategoryId=${childCategoryId}&productId=${productId}&bookingPerson=${bookingPerson}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      const salesBookings = res?.data?.data || [];
      console.log("Sales bookings fetched:", salesBookings);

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

      // Merge employee names with sales bookings
      const mergedData = salesBookings.map((sbo) => ({
        ...sbo,
        employeeName: employeeMap[sbo.bookingPerson] || "N/A",
      }));
      console.log("Merged sales bookings with employee names:", mergedData);

      return { mergedData, total: res?.data?.meta?.total };
    } catch (err) {
      console.error("Error fetching bookings or employees:", err);
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/s-bookings/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/s-bookings`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/s-bookings/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/s-bookings/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/sbo/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getBookList() {
    try {
      const url = `${this.baseURL}/api/v2/get-book-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getBookingById(id) {
    try {
      const url = `${this.baseURL}/api/v2/s-bookings/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return booking details
    } catch (err) {
      console.error("Error fetching booking by ID:", err);
      throw err;
    }
  }
}

export default SalesBookingService;
