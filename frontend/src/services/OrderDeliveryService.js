import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class OrderDeliveryService extends ServiceBase {
  /**
   * Get order delivery records with optional filters.
   * Filters can include saleId, dealerCode, driverName, driverPhone, vehicleNo, vehicleType, and status.
   */
  async getData(filters = {}) {
    try {
      // Convert filters object to query string
      const query = new URLSearchParams(filters).toString();
      const url = `${this.baseURL}/api/v2/order-delivery/list?${query}`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  /**
   * Store new order delivery records.
   * @param {Object} payload - The payload from the frontend.
   */
  async store(payload) {
    try {
      const url = `${this.baseURL}/api/v2/order-delivery/store`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      toast.success(res?.data?.message);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  /**
   * Get details of a specific order delivery record by ID.
   * @param {number|string} id - The ID of the record.
   */
  async show(id) {
    try {
      const url = `${this.baseURL}/api/v2/order-delivery/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  /**
   * Update the status of a specific order delivery record.
   * @param {number|string} id - The record ID.
   * @param {string} status - The new status (e.g., "pending", "approved", etc.)
   */
  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/order-delivery/status/update/${id}`;
      // Using PUT method as per our route definition
      const res = await this.axios.put(url, payload);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  /**
   * Delete a specific order delivery record.
   * @param {number|string} id - The record ID.
   */
  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/order-delivery/delete/${id}`;
      const res = await this.axios.delete(url);
      toast.success(res?.data?.message);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default OrderDeliveryService;
