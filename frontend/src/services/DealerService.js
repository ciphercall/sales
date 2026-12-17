import ServiceBase from "./ServiceBase";
import EmployeeService from "./EmployeeService";

class DealerService extends ServiceBase {
  async getAll(
    dealerId = "",
    bnEnName = "",
    phone = "",
    zoneId = "",
    districtId = "",
    salesPerson = "",
    dealerType = "",
    dealerGroup = "",
    status = "",
    page = 1,
    limit = 100,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/dealers?dealerId=${
        dealerId || ""
      }&bnEnName=${bnEnName || ""}&phone=${phone || ""}&zoneId=${
        zoneId || ""
      }&districtId=${districtId || ""}&salesPerson=${salesPerson || ""}&dealerType=${
        dealerType || ""
      }&dealerGroup=${dealerGroup || ""}&status=${status || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      //return res?.data?.data || [];

      const dealers = res?.data?.data || [];
      const employeeService = new EmployeeService();
      const employeeList = await employeeService.getSalesEmpList();

      const employeeMap = employeeList.reduce((acc, employee) => {
        acc[employee.employeeId] = employee.employeeName;
        return acc;
      }, {});
      console.log("Employee map created:", employeeMap);

      // Merge employee names with feed orders
      const mergedData = dealers.map((del) => ({
        ...del,
        employeeName: employeeMap[del.salesPerson] || "N/A",
      }));
      console.log("Merged Dealer with employee names:", mergedData);

      //return mergedData;
      return { mergedData, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/dealers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/dealers`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/dealers/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/dealers/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/del/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-deal-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getDealerBalance(dealerId) {
    try {
      const url = `${this.baseURL}/api/v2/get-dealer-current-balance/${dealerId}`;
      const res = await this.axios.get(url);
      console.log("[DealerService.getDealerBalance] response:", res?.data);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getEggDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-egg-deal-list`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-deal-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedDealReport() {
    try {
      const url = `${this.baseURL}/api/v2/get-feed-deal-report`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getChicksDealReport() {
    try {
      const url = `${this.baseURL}/api/v2/get-chicks-deal-report`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // async getLiveBirdDealList() {
  //   try {
  //     const url = `${this.baseURL}/api/v2/get-live-b-deal-list`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getLiveBirdDealList(categoryId = "") {
    try {
      const url = `${this.baseURL}/api/v2/get-live-b-deal-list?categoryId=${categoryId || ""}`;
      const res = await this.axios.get(url);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getWastageDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-wastage-deal-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFertilizerDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-fertilizer-deal-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getHatchingDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-hatching-deal-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOthersDealList() {
    try {
      const url = `${this.baseURL}/api/v2/get-others-deal-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getDealerFeedChicksBalance(dealerId) {
    try {
      const url = `${this.baseURL}/api/v2/get-dealer-fc-current-balance/${dealerId}`;
      const res = await this.axios.get(url);
      console.log(
        "[DealerService.getDealerFeedChicksBalance] response:",
        res?.data,
      );
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getDealerCategoryWiseSalesSummery({ dealerId, category, start, end }) {
    try {
      const url = `${this.baseURL}/api/v2/dealer-cs-summary`;

      const params = {
        dealerId,
        category,
        start,
        end,
      };

      const res = await this.axios.get(url, { params });
      return res?.data || {};
    } catch (err) {
      console.error("Error fetching dealer category-wise summary:", err);
      throw err;
    }
  }

  async getDealerOverView(dealerId, from_date, to_date) {
    try {
      const url = `${this.baseURL}/api/v2/dealers/${dealerId}/overview`;

      const res = await this.axios.get(url, {
        params: {
          from_date,
          to_date,
        },
      });

      console.log("[DealerService.getDealerOverView] response:", res.data);
      return res.data;
    } catch (err) {
      throw err;
    }
  }
}

export default DealerService;
