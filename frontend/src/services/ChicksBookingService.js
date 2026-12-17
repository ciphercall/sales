import { toast } from "react-toastify";
import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class ChicksBookingService extends ServiceBase {
  async getAll(
    cBookingId = "",
    dealerId = "",
    bookingPointId = "",
    childCategoryId = "",
    pId = "",
    bookingPerson = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      console.log("Fetching chicks bookings...");

      const url = `${this.baseURL}/api/v2/c-bookings?cBookingId=${cBookingId}&dealerId=${dealerId}&bookingPointId=${bookingPointId}&childCategoryId=${childCategoryId}&pId=${pId}&bookingPerson=${bookingPerson}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      //console.log(res);
      const mergedData = res?.data?.data || [];
      return {
        mergedData,
        total: res?.data?.meta?.total,
      };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/c-bookings/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/c-bookings`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/c-bookings/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/c-bookings/${id}`;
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
      const url = `${this.baseURL}/api/v2/chbo/status/update/${id}`;
      const res = await this.axios.post(url, payload);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getChicksBookList() {
    try {
      const url = `${this.baseURL}/api/v2/get-chicks-book-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // Get chicks booking by ID send sector id
  async getChicksBookingById(id) {
    try {
      const url = `${this.baseURL}/api/v2/c-bookings/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return booking details
    } catch (err) {
      console.error("Error fetching booking by ID:", err);
      throw err;
    }
  }

  async getChicksBookingSummary() {
    try {
      const url = `${this.baseURL}/api/v2/chicks-booking-summary`;
      const res = await this.axios.get(url);
      //console.log(res);
      //return res?.data?.data || [];
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/c-bookings/multi-status`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getChicksBookingShortSummary() {
    try {
      const url = `${this.baseURL}/api/v2/chicks-booking-short-summary`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default ChicksBookingService;
