import { toast } from "react-toastify";
import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class LbOrderService extends ServiceBase {
  //only LiveBird
  async getAll(
    feedId = "",
    dealerId = "",
    bookingId = "",
    salesPointId = "",
    salesPerson = "",
    saleCategoryId = "",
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
      const url = `${this.baseURL}/api/v2/live-birds?feedId=${feedId}&dealerId=${dealerId}&bookingId=${bookingId}&salesPointId=${salesPointId}&salesPerson=${salesPerson}&saleCategoryId=${saleCategoryId}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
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
        // returns: res?.data?.returns,
        returns: res?.data?.returns || {},
      };
    } catch (err) {
      console.error("Error fetching orders or employees:", err);
      throw err;
    }
  }

  //only wastage
  async getAllWS(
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
      const url = `${this.baseURL}/api/v2/wastages?feedId=${feedId}&dealerId=${dealerId}&bookingId=${bookingId}&salesPointId=${salesPointId}&salesPerson=${salesPerson}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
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
      const url = `${this.baseURL}/api/v2/live-birds/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      this.normalizeSalesPerson(payload);
      const url = `${this.baseURL}/api/v2/live-birds`;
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
      const url = `${this.baseURL}/api/v2/live-birds/${id}`;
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
      const url = `${this.baseURL}/api/v2/live-birds/${id}`;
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
      const url = `${this.baseURL}/api/v2/lbo/status/update/${id}`;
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

  async getFeedOrderList(categoryId = "") {
    try {
      const url = `${this.baseURL}/api/v2/get-lb-order-list`;
      const res = await this.axios.get(url, {
        params: {
          categoryId: categoryId || "",
        },
      });
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFzOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-ws-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // async getFReOrderList00() {
  //   try {
  //     const url = `${this.baseURL}/api/v2/get-re-lb-order-list`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getFReOrderList(categoryId = "") {
    try {
      const url = `${this.baseURL}/api/v2/get-re-lb-order-list`;

      const res = await this.axios.get(url, {
        params: {
          categoryId: categoryId || "",
        },
      });

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFZReOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-re-ws-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedOrderById(id) {
    try {
      const url = `${this.baseURL}/api/v2/live-birds/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return order details
    } catch (err) {
      console.error("Error fetching order by ID:", err);
      throw err;
    }
  }

  async getFeedProductDailyPrice(productId) {
    try {
      const url = `${this.baseURL}/api/v2/get-lb-product-price`;
      const res = await this.axios.post(url, { productId }); // POST request with productId in body
      return res?.data?.tradePrice || null; // Return tradePrice directly
    } catch (err) {
      throw err; // Propagate the error
    }
  }

  async updateOthersStatus(id, status) {
    try {
      const url = `${this.baseURL}/api/v2/lb-orders/${id}/others-status`;

      const res = await this.axios.post(url, {
        status,
      });

      return res.data;
    } catch (err) {
      console.error("Others status update failed:", err);
      throw err;
    }
  }
}

export default LbOrderService;
