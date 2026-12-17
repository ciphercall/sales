import { toast } from "react-toastify";
import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class FeedBookingService extends ServiceBase {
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
      console.log("Fetching feed bookings...");
      const url = `${this.baseURL}/api/v2/f-bookings?bookingId=${bookingId}&dealerId=${dealerId}&bookingPointId=${bookingPointId}&childCategoryId=${childCategoryId}&productId=${productId}&bookingPerson=${bookingPerson}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      const feedBookings = res?.data?.data || [];
      console.log("feed bookings fetched:", feedBookings);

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
      const mergedData = feedBookings.map((fbo) => ({
        ...fbo,
        employeeName: employeeMap[fbo.bookingPerson] || "N/A",
      }));
      console.log("Merged sales bookings with employee names:", mergedData);
      //return mergedData;
      return { mergedData, total: res?.data?.meta?.total };
    } catch (err) {
      console.error("Error fetching bookings or employees:", err);
      toast.error(getErrorMessage(err, "The request failed. Please try again."));
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/f-bookings/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/f-bookings`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/f-bookings/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/f-bookings/${id}`;
      const res = await this.axios.delete(url);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/fbo/status/update/${id}`;
      const res = await this.axios.post(url, payload);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFeedBookList() {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-book-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedBookingById(id) {
    try {
      const url = `${this.baseURL}/api/v2/f-bookings/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return booking details
    } catch (err) {
      console.error("Error fetching booking by ID:", err);
      throw err;
    }
  }
}

export default FeedBookingService;
