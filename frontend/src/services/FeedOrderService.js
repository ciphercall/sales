import { toast } from "react-toastify";
import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class FeedOrderService extends ServiceBase {
  async getAll(
    feedId = "",
    zoneId = "",
    dealerId = "",
    bookingId = "",
    salesPointId = "",
    salesPerson = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      console.log("Fetching feed orders...");
      const url = `${this.baseURL}/api/v2/feed-orders?feedId=${feedId}&zoneId=${encodeURIComponent(zoneId || "")}&dealerId=${dealerId}&bookingId=${bookingId}&salesPointId=${salesPointId}&salesPerson=${salesPerson}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      const feedOrders = res?.data?.data || [];
      // console.log('Feed orders fetched:', feedOrders);

      // console.log('Fetching employee data...');
      // Fetch the employee list
      const employeeService = new EmployeeService();
      const employeeList = await employeeService.getSalesEmpList();
      // console.log('Employee data fetched:', employeeList);

      // Create a map of employeeId to employeeName
      const employeeMap = employeeList.reduce((acc, employee) => {
        acc[employee.employeeId] = employee.employeeName;
        return acc;
      }, {});
      console.log("Employee map created:", employeeMap);

      // Merge employee names with feed orders
      const mergedData = feedOrders.map((feo) => ({
        ...feo,
        employeeName: employeeMap[feo.salesPerson] || "N/A",
      }));
      console.log("Merged Feed Order with employee names:", mergedData);

      //return mergedData;
      //return { mergedData, total: res?.data?.meta?.total };
      return {
        mergedData,
        total: res?.data?.meta?.total,
        returns: res?.data?.returns,

        approvedOrdersCount: res?.data?.meta?.approved_orders_count ?? 0,

        uniqueSellingDealers: res?.data?.meta?.unique_selling_dealers ?? 0,
      };
    } catch (err) {
      console.error("Error fetching orders or employees:", err);
      throw err;
    }
  }

  //only wastage
  // async getAllWS(
  //   feedId = "",
  //   dealerId = "",
  //   bookingId = "",
  //   salesPointId = "",
  //   salesPerson = "",
  //   childCategoryId = "",
  //   productId = "",
  //   status = "",
  //   start = "",
  //   end = "",
  //   page = 1,
  //   limit = 10,
  // ) {
  //   try {
  //     console.log("Fetching feed orders...");
  //     const url = `${this.baseURL}/api/v2/wastages?feedId=${feedId}&dealerId=${dealerId}&bookingId=${bookingId}&salesPointId=${salesPointId}&salesPerson=${salesPerson}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
  //     const res = await this.axios.get(url);
  //     const feedOrders = res?.data?.data || [];
  //     // console.log('Feed orders fetched:', feedOrders);

  //     // console.log('Fetching employee data...');
  //     // Fetch the employee list
  //     const employeeService = new EmployeeService();
  //     const employeeList = await employeeService.getSalesEmpList();
  //     // console.log('Employee data fetched:', employeeList);

  //     // Create a map of employeeId to employeeName
  //     const employeeMap = employeeList.reduce((acc, employee) => {
  //       acc[employee.employeeId] = employee.employeeName;
  //       return acc;
  //     }, {});
  //     console.log("Employee map created:", employeeMap);

  //     // Merge employee names with feed orders
  //     const mergedData = feedOrders.map((feo) => ({
  //       ...feo,
  //       employeeName: employeeMap[feo.salesPerson] || "N/A",
  //     }));
  //     console.log("Merged Feed Order with employee names:", mergedData);

  //     //return mergedData;
  //     //return { mergedData, total: res?.data?.meta?.total };
  //     return {
  //       mergedData,
  //       total: res?.data?.meta?.total,
  //       returns: res?.data?.returns,
  //     };
  //   } catch (err) {
  //     console.error("Error fetching orders or employees:", err);
  //     throw err;
  //   }
  // }

  //only fertilizer
  async getAllFZ(
    feedId = "",
    dealerId = "",
    bookingId = "",
    salesPointId = "",
    salesPerson = "",
    childCategoryId = "",
    productId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      console.log("Fetching feed orders...");
      const url = `${this.baseURL}/api/v2/fertilizers?feedId=${feedId}&dealerId=${dealerId}&bookingId=${bookingId}&salesPointId=${salesPointId}&salesPerson=${salesPerson}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      const feedOrders = res?.data?.data || [];
      // console.log('Feed orders fetched:', feedOrders);

      // console.log('Fetching employee data...');
      // Fetch the employee list
      const employeeService = new EmployeeService();
      const employeeList = await employeeService.getSalesEmpList();
      // console.log('Employee data fetched:', employeeList);

      // Create a map of employeeId to employeeName
      const employeeMap = employeeList.reduce((acc, employee) => {
        acc[employee.employeeId] = employee.employeeName;
        return acc;
      }, {});
      console.log("Employee map created:", employeeMap);

      // Merge employee names with feed orders
      const mergedData = feedOrders.map((feo) => ({
        ...feo,
        employeeName: employeeMap[feo.salesPerson] || "N/A",
      }));
      console.log("Merged Feed Order with employee names:", mergedData);

      //return mergedData;
      //return { mergedData, total: res?.data?.meta?.total };
      return {
        mergedData,
        total: res?.data?.meta?.total,
        returns: res?.data?.returns,
      };
    } catch (err) {
      console.error("Error fetching orders or employees:", err);
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-orders/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      this.normalizeSalesPerson(payload);
      const url = `${this.baseURL}/api/v2/feed-orders`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      // console.log("res from create", res);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      this.normalizeSalesPerson(payload);
      const url = `${this.baseURL}/api/v2/feed-orders/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      if (res?.data?.message) {
        toast.success(res?.data?.message);
      } else if (res?.message) {
        toast.success(res?.message);
      }
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-orders/${id}`;
      const res = await this.axios.delete(url);
      if (res?.data?.message) {
        toast.success(res?.data?.message);
      } else if (res?.message) {
        toast.success(res?.message);
      }
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/feo/status/update/${id}`;
      const res = await this.axios.post(url, payload);
      if (res?.data?.message) {
        toast.success(res?.data?.message);
      } else if (res?.message) {
        toast.success(res?.message);
      }
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async saveAsFeedDraft(payload) {
    try {
      this.normalizeSalesPerson(payload);
      const url = `${this.baseURL}/api/v2/feed-drafts`;
      const res = await this.axios.post(url, payload);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFeedOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFzOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-fz-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFReOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-re-feed-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFZReOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-re-fz-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedOrderById(id) {
    try {
      const url = `${this.baseURL}/api/v2/feed-orders/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return order details
    } catch (err) {
      console.error("Error fetching order by ID:", err);
      throw err;
    }
  }

  async getFeedProductDailyPrice(productId) {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-product-price`;
      const res = await this.axios.post(url, { productId }); // POST request with productId in body
      return res?.data?.tradePrice || null; // Return tradePrice directly
    } catch (err) {
      throw err; // Propagate the error
    }
  }
}

export default FeedOrderService;
