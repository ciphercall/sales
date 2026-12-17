import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";
import { getErrorMessage } from "@/lib/errorEnvelope";

class ExpenditureVoucherService extends ServiceBase {
  async getAll(
    search = "",
    companyId = "",
    sectorId = "",
    status = "",
    partyType = "",
    partyId = "",
    startDate = "",
    endDate = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/expenditure-vouchers`;

      const params = {
        search: search || "",
        companyId: companyId || "",
        sectorId: sectorId || "",
        status: status || "",
        partyType: partyType || "",
        partyId: partyId || "",
        startDate: startDate || "",
        endDate: endDate || "",
        page: page,
        limit: limit,
      };

      const res = await this.axios.get(url, {
        params,
        headers: {
          Accept: "application/json",
        },
      });

      return {
        mergedData: res?.data?.data || [],
        total: res?.data?.meta?.total || 0,
        meta: res?.data?.meta || {},
      };
    } catch (err) {
      console.error(
        "Failed to load expenditure vouchers:",
        err.response?.data || err.message,
      );

      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/expenditure-vouchers/${id}`;
      const res = await this.axios.get(url);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/expenditure-vouchers`;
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
      const url = `${this.baseURL}/api/v2/expenditure-vouchers/${id}`;

      const formData = payload instanceof FormData ? payload : new FormData();

      if (!(payload instanceof FormData)) {
        Object.entries(payload || {}).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            formData.append(key, String(value));
          }
        });
      }

      formData.set("_method", "PUT");

      const res = await this.axios.post(url, formData, {
        headers: {
          Accept: "application/json",
        },
      });

      toast.success(
        res?.data?.message || "Expenditure voucher updated successfully.",
      );

      return res?.data?.data;
    } catch (err) {
      const errors = err.response?.data?.errors;

      const message = errors
        ? Object.values(errors).flat().join(", ")
        : err.response?.data?.message ||
          err.message ||
          "Failed to update voucher.";

      toast.error(message);
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/expenditure-vouchers/${id}`;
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
      const url = `${this.baseURL}/api/v2/expenditure-vouchers/${id}/status`;

      const res = await this.axios.patch(
        url,
        { status },
        {
          headers: {
            Accept: "application/json",
          },
        },
      );

      return res?.data;
    } catch (err) {
      console.error("Status update failed:", err.response?.data || err.message);
      throw err;
    }
  }

  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/multiStatus`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }
}

export default ExpenditureVoucherService;
