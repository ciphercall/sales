import { toast } from "react-toastify";
import EmployeeService from "./EmployeeService";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class SalesOrderService extends ServiceBase {
  async getAll(
    saleId = "",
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
      console.log("Fetching sales orders...");
      const url = `${this.baseURL}/api/v2/sales-orders?saleId=${saleId}&dealerId=${dealerId}&bookingId=${bookingId}&salesPointId=${salesPointId}&salesPerson=${salesPerson}&childCategoryId=${childCategoryId}&productId=${productId}&status=${status}&startDate=${start}&endDate=${end}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      const salesOrders = res?.data?.data || [];
      console.log("Sales orders fetched:", salesOrders);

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
      const mergedData = salesOrders.map((sor) => ({
        ...sor,
        employeeName: employeeMap[sor.salesPerson] || "N/A",
      }));
      console.log("Merged sales bookings with employee names:", mergedData);

      //return { mergedData, total: res?.data?.meta?.total };
      return {
        mergedData,
        total: res?.data?.meta?.total,
        returns: res?.data?.returns,
      };
    } catch (err) {
      console.error("Error fetching bookings or employees:", err);
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/sales-orders/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      this.normalizeSalesPerson(payload);
      const url = `${this.baseURL}/api/v2/sales-orders`;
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
      const url = `${this.baseURL}/api/v2/sales-orders/${id}`;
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
      const url = `${this.baseURL}/api/v2/sales-orders/${id}`;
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
      const url = `${this.baseURL}/api/v2/sor/status/update/${id}`;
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

  async saveAsDraft(payload) {
    try {
      const url = `${this.baseURL}/api/v2/sales-drafts`;
      const res = await this.axios.post(url, payload);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async getOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getReOrderList() {
    try {
      const url = `${this.baseURL}/api/v2/get-re-order-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOrderById(id) {
    try {
      const url = `${this.baseURL}/api/v2/sales-orders/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return order details
    } catch (err) {
      console.error("Error fetching order by ID:", err);
      throw err;
    }
  }

  async getProductDailyPrice(productId) {
    try {
      const url = `${this.baseURL}/api/v2/get-product-price`;
      const res = await this.axios.post(url, { productId }); // POST request with productId in body
      return res?.data?.tradePrice || null; // Return tradePrice directly
    } catch (err) {
      throw err; // Propagate the error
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

  // async getProductChicksDailyPrice(pId) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/get-cd-product-price`;
  //     const res = await this.axios.post(url, { pId });

  //     if (res?.data) {
  //       console.log('API Response:', res.data); // debug
  //       return {
  //         basePrice: parseFloat(res.data.basePrice) || 0,
  //         mrp: parseFloat(res.data.mrp) || 0,
  //       };
  //     }

  //     return { basePrice: 0, mrp: 0 };
  //   } catch (err) {
  //     console.error('API error:', err);
  //     return { basePrice: 0, mrp: 0 };
  //   }
  // }

  async getProductChicksDailyPrice(pId, cZoneId) {
    try {
      const url = `${this.baseURL}/api/v2/get-cd-product-price`;

      // Send both pId and cZoneId
      const res = await this.axios.post(url, { pId, cZoneId });

      if (res?.data) {
        console.log("API Response:", res.data); // optional debug
        return {
          basePrice: parseFloat(res.data.basePrice) || 0,
          mrp: parseFloat(res.data.mrp) || 0,
          cZoneId: res.data.cZoneId || null,
          zoneName: res.data.zoneName || "",
        };
      }

      return { basePrice: 0, mrp: 0, cZoneId: null, zoneName: "" };
    } catch (err) {
      // Returning a 0 price made a failed lookup look like a legitimate free
      // product, so orders were priced wrong. Fail so the form blocks instead.
      console.error("API error:", err);
      throw err;
    }
  }
}

export default SalesOrderService;
