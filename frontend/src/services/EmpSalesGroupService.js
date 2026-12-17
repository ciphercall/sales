import ServiceBase from "./ServiceBase";

class EmpSalesGroupService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v2/emp-sales-group`;
      const res = await this.axios.get(url);

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/emp-sales-group/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/emp-sales-group`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/emp-sales-group/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/emp-sales-group/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/esg/status/update/${id}`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  //************************************Report service*********************************

  /**
   * GET /api/v2/reports/employee-sales-dashboard
   * params: { employeeIds[], dealerTypes[], fromDate, toDate, zoneIds[], dealerIds[], perPage?, page? }
   */

  // async getReport(params = {}) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/reports/employee-sales-dashboard`;
  //     const clean = {};
  //     Object.keys(params || {}).forEach((k) => {
  //       const v = params[k];
  //       if (v === "" || v === null || v === undefined) return;
  //       clean[k] = v;
  //     });

  //     const res = await this.axios.get(url, {
  //       params: clean,
  //       paramsSerializer: (params) => {
  //         const searchParams = new URLSearchParams();

  //         Object.entries(params).forEach(([key, value]) => {
  //           if (Array.isArray(value)) {
  //             value.forEach((item) =>
  //               searchParams.append(`${key}[]`, String(item)),
  //             );
  //           } else {
  //             searchParams.append(key, String(value));
  //           }
  //         });

  //         return searchParams.toString();
  //       },
  //     });
  //     return res?.data?.data; // {filters, summary, dealers}
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getReport(params = {}) {
    const url = `${this.baseURL}/api/v2/employee-sales-report`;

    const cleanParams = {};

    Object.entries(params).forEach(([key, value]) => {
      if (value === "" || value === null || value === undefined) {
        return;
      }

      if (Array.isArray(value)) {
        const values = value
          .map((item) => (typeof item === "object" ? item.value : item))
          .filter(
            (item) =>
              item !== "" &&
              item !== null &&
              item !== undefined &&
              String(item).toUpperCase() !== "ALL",
          );

        if (values.length > 0) {
          cleanParams[key] = values.join(",");
        }

        return;
      }

      if (typeof value === "object" && value.value !== undefined) {
        if (String(value.value).toUpperCase() !== "ALL") {
          cleanParams[key] = value.value;
        }

        return;
      }

      if (String(value).toUpperCase() !== "ALL") {
        cleanParams[key] = value;
      }
    });

    const response = await this.axios.get(url, {
      params: cleanParams,
    });

    return response?.data?.data?.report ?? null;
  }

  //
  async getMonthlySummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/sales/monthly-summary`;
      const clean = {};

      Object.keys(params || {}).forEach((k) => {
        const v = params[k];
        if (v === "" || v === null || v === undefined) return;
        clean[k] = v;
      });

      // alias support
      if (!clean.report_types && clean.reportTypes) {
        clean.report_types = clean.reportTypes;
      }

      // report_types array -> csv
      if (Array.isArray(clean.report_types)) {
        clean.report_types = clean.report_types
          .map((v) => String(v).trim())
          .filter(Boolean)
          .join(",");
      }

      if (!clean.start || !clean.end) {
        throw new Error("start and end are required");
      }

      const res = await this.axios.get(url, { params: clean });
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  // getSalesPerformance
  async getSalesPerformance00(params = {}) {
    try {
      const { start, end, types } = params || {};

      if (!start || !end) {
        throw new Error("start and end are required");
      }

      // array
      const typesArr = Array.isArray(types)
        ? types
        : String(types || "")
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);

      if (!typesArr.length) {
        throw new Error("types is required");
      }

      const qs = new URLSearchParams();
      qs.append("start", start);
      qs.append("end", end);
      typesArr.forEach((t) => qs.append("types[]", t));

      const url = `${this.baseURL}/api/v2/reports/sales-performance?${qs.toString()}`;
      const res = await this.axios.get(url);

      return res?.data; // {status, message, data}
    } catch (err) {
      throw err;
    }
  }

  // groupBy
  async getSalesPerformance(params = {}) {
    try {
      const { start, end, types, groupBy = "total" } = params || {};

      if (!start || !end) throw new Error("start and end are required");

      const typesArr = Array.isArray(types)
        ? types
        : String(types || "")
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean);

      if (!typesArr.length) throw new Error("types is required");

      const qs = new URLSearchParams();
      qs.append("start", start);
      qs.append("end", end);

      // NEW
      qs.append("group_by", groupBy); // total | monthly

      typesArr.forEach((t) => qs.append("types[]", t));

      const url = `${this.baseURL}/api/v2/reports/sales-performance?${qs.toString()}`;
      const res = await this.axios.get(url);

      return res?.data; // {status, message, data}
    } catch (err) {
      throw err;
    }
  }

  // Dealer Sale Commission Report
  // params: { startDate, endDate, dealerId, depotId, categoryId }

  async getDealerSaleCommissionSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/dealer-sale-commission`;

      const normalizeMultiId = (v) => {
        if (v === undefined || v === null) return undefined;

        const raw = Array.isArray(v) ? v : [v];

        const normalized = raw
          .flatMap((x) => {
            const val = x?.value ?? x;
            if (typeof val === "string" && val.includes(",")) {
              return val.split(",");
            }
            return [val];
          })
          .map((x) => String(x).trim().toLowerCase())
          .filter(
            (s) =>
              s &&
              s !== "all" &&
              s !== "null" &&
              s !== "undefined" &&
              s !== "0",
          )
          .map((s) => {
            const n = Number(s);
            return Number.isInteger(n) && n > 0 ? n : s;
          });

        const unique = [...new Set(normalized)];
        if (!unique.length) return undefined;
        if (unique.length === 1) return unique[0];
        return unique;
      };

      const clean = {};

      if (params.startDate) clean.startDate = params.startDate;
      if (params.endDate) clean.endDate = params.endDate;

      clean.categoryId =
        params.categoryId === undefined ||
        params.categoryId === null ||
        params.categoryId === ""
          ? 5
          : Number(params.categoryId);

      const dealer = normalizeMultiId(params.dealerId ?? params.dealerIds);
      const depot = normalizeMultiId(params.depotId ?? params.depotIds);
      const zone = normalizeMultiId(params.zoneId ?? params.zoneIds);

      if (dealer !== undefined) clean.dealerId = dealer;
      if (depot !== undefined) clean.depotId = depot;
      if (zone !== undefined) clean.zoneId = zone;

      const res = await this.axios.get(url, {
        params: clean,
        paramsSerializer: (p) => {
          const sp = new URLSearchParams();
          Object.entries(p || {}).forEach(([k, v]) => {
            if (v === undefined || v === null || v === "") return;

            if (Array.isArray(v)) {
              v.forEach((item) => sp.append(`${k}[]`, String(item)));
            } else {
              sp.append(k, String(v));
            }
          });
          return sp.toString();
        },
      });

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getDealerSaleCommissionDetails(params = {}) {
    const url = `${this.baseURL}/api/v2/reports/dealer-sale-commission/commission-details`;
    const res = await this.axios.get(url, { params });
    return res?.data;
  }

  async getEggDealerSaleSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/egg-dealer-sale-report`;

      const normalizeMultiId = (v) => {
        if (v === undefined || v === null) return undefined;

        const raw = Array.isArray(v) ? v : [v];

        const normalized = raw
          .flatMap((x) => {
            const val = x?.value ?? x;
            if (typeof val === "string" && val.includes(",")) {
              return val.split(",");
            }
            return [val];
          })
          .map((x) => String(x).trim().toLowerCase())
          .filter(
            (s) =>
              s &&
              s !== "all" &&
              s !== "null" &&
              s !== "undefined" &&
              s !== "0",
          )
          .map((s) => {
            const n = Number(s);
            return Number.isInteger(n) && n > 0 ? n : s;
          });

        const unique = [...new Set(normalized)];
        if (!unique.length) return undefined;
        if (unique.length === 1) return unique[0];
        return unique;
      };

      const clean = {};

      if (params.startDate) clean.startDate = params.startDate;
      if (params.endDate) clean.endDate = params.endDate;

      const dealer = normalizeMultiId(params.dealerId ?? params.dealerIds);
      const depot = normalizeMultiId(params.depotId ?? params.depotIds);
      const zone = normalizeMultiId(params.zoneId ?? params.zoneIds);

      if (dealer !== undefined) clean.dealerId = dealer;
      if (depot !== undefined) clean.depotId = depot;
      if (zone !== undefined) clean.zoneId = zone;

      const res = await this.axios.get(url, {
        params: clean,
        paramsSerializer: (p) => {
          const sp = new URLSearchParams();
          Object.entries(p || {}).forEach(([k, v]) => {
            if (v === undefined || v === null || v === "") return;

            if (Array.isArray(v)) {
              v.forEach((item) => sp.append(`${k}[]`, String(item)));
            } else {
              sp.append(k, String(v));
            }
          });
          return sp.toString();
        },
      });

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getChicksDealerSaleSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/chicks-dealer-sale-report`;

      const normalizeMultiId = (v) => {
        if (v === undefined || v === null) return undefined;

        const raw = Array.isArray(v) ? v : [v];

        const normalized = raw
          .flatMap((x) => {
            const val = x?.value ?? x;
            if (typeof val === "string" && val.includes(",")) {
              return val.split(",");
            }
            return [val];
          })
          .map((x) => String(x).trim().toLowerCase())
          .filter(
            (s) =>
              s &&
              s !== "all" &&
              s !== "null" &&
              s !== "undefined" &&
              s !== "0",
          )
          .map((s) => {
            const n = Number(s);
            return Number.isInteger(n) && n > 0 ? n : s;
          });

        const unique = [...new Set(normalized)];
        if (!unique.length) return undefined;
        if (unique.length === 1) return unique[0];
        return unique;
      };

      const clean = {};

      if (params.startDate) clean.startDate = params.startDate;
      if (params.endDate) clean.endDate = params.endDate;

      const dealer = normalizeMultiId(params.dealerId ?? params.dealerIds);
      const depot = normalizeMultiId(params.depotId ?? params.depotIds);
      const zone = normalizeMultiId(params.zoneId ?? params.zoneIds);

      if (dealer !== undefined) clean.dealerId = dealer;
      if (depot !== undefined) clean.depotId = depot;
      if (zone !== undefined) clean.zoneId = zone;

      const res = await this.axios.get(url, {
        params: clean,
        paramsSerializer: (p) => {
          const sp = new URLSearchParams();
          Object.entries(p || {}).forEach(([k, v]) => {
            if (v === undefined || v === null || v === "") return;

            if (Array.isArray(v)) {
              v.forEach((item) => sp.append(`${k}[]`, String(item)));
            } else {
              sp.append(k, String(v));
            }
          });
          return sp.toString();
        },
      });

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getFertilizerDealerSaleSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/fertilizer-dealer-sale-report`;

      const normalizeMultiId = (v) => {
        if (v === undefined || v === null) return undefined;

        const raw = Array.isArray(v) ? v : [v];

        const normalized = raw
          .flatMap((x) => {
            const val = x?.value ?? x;
            if (typeof val === "string" && val.includes(",")) {
              return val.split(",");
            }
            return [val];
          })
          .map((x) => String(x).trim().toLowerCase())
          .filter(
            (s) =>
              s &&
              s !== "all" &&
              s !== "null" &&
              s !== "undefined" &&
              s !== "0",
          )
          .map((s) => {
            const n = Number(s);
            return Number.isInteger(n) && n > 0 ? n : s;
          });

        const unique = [...new Set(normalized)];
        if (!unique.length) return undefined;
        if (unique.length === 1) return unique[0];
        return unique;
      };

      const clean = {};

      if (params.startDate) clean.startDate = params.startDate;
      if (params.endDate) clean.endDate = params.endDate;

      const dealer = normalizeMultiId(params.dealerId ?? params.dealerIds);
      const depot = normalizeMultiId(params.depotId ?? params.depotIds);
      const zone = normalizeMultiId(params.zoneId ?? params.zoneIds);

      if (dealer !== undefined) clean.dealerId = dealer;
      if (depot !== undefined) clean.depotId = depot;
      if (zone !== undefined) clean.zoneId = zone;

      const res = await this.axios.get(url, {
        params: clean,
        paramsSerializer: (p) => {
          const sp = new URLSearchParams();
          Object.entries(p || {}).forEach(([k, v]) => {
            if (v === undefined || v === null || v === "") return;

            if (Array.isArray(v)) {
              v.forEach((item) => sp.append(`${k}[]`, String(item)));
            } else {
              sp.append(k, String(v));
            }
          });
          return sp.toString();
        },
      });

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  //
  async syncChicksDealerBalances(payload) {
    const url = `${this.baseURL}/api/v2/chicks-dealer-sale-report/sync-balance`;
    const res = await this.axios.post(url, payload);

    return res?.data;
  }

  async syncFeedDealerBalances(payload) {
    try {
      const url = `${this.baseURL}/api/v2/feed-dealer-sale-report/sync-balance`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async syncEggDealerBalances(payload) {
    try {
      const url = `${this.baseURL}/api/v2/reports/egg-dealer-sale-report/sync-balance`;

      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async syncFertilizerDealerBalances(payload) {
    try {
      const url = `${this.baseURL}/api/v2/reports/fertilizer-dealer-sale-report/sync-balance`;

      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  // liveBird
  async getLiveBirdDealerSaleSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/live-bird-dealer-sale-report`;

      const normalizeMultiId = (value) => {
        if (value === undefined || value === null) {
          return undefined;
        }

        const raw = Array.isArray(value) ? value : [value];

        const normalized = raw
          .flatMap((item) => {
            const actualValue = item?.value ?? item;

            if (typeof actualValue === "string" && actualValue.includes(",")) {
              return actualValue.split(",");
            }

            return [actualValue];
          })
          .map((item) => String(item).trim().toLowerCase())
          .filter(
            (item) =>
              item &&
              item !== "all" &&
              item !== "null" &&
              item !== "undefined" &&
              item !== "0",
          )
          .map((item) => {
            const number = Number(item);

            return Number.isInteger(number) && number > 0 ? number : item;
          });

        const unique = [...new Set(normalized)];

        if (!unique.length) return undefined;
        if (unique.length === 1) return unique[0];

        return unique;
      };

      const clean = {};

      if (params.startDate) {
        clean.startDate = params.startDate;
      }

      if (params.endDate) {
        clean.endDate = params.endDate;
      }

      const dealer = normalizeMultiId(params.dealerId ?? params.dealerIds);

      const depot = normalizeMultiId(params.depotId ?? params.depotIds);

      const zone = normalizeMultiId(params.zoneId ?? params.zoneIds);

      if (dealer !== undefined) {
        clean.dealerId = dealer;
      }

      if (depot !== undefined) {
        clean.depotId = depot;
      }

      if (zone !== undefined) {
        clean.zoneId = zone;
      }

      const response = await this.axios.get(url, {
        params: clean,

        paramsSerializer: (parameters) => {
          const searchParams = new URLSearchParams();

          Object.entries(parameters || {}).forEach(([key, value]) => {
            if (value === undefined || value === null || value === "") {
              return;
            }

            if (Array.isArray(value)) {
              value.forEach((item) => {
                searchParams.append(`${key}[]`, String(item));
              });
            } else {
              searchParams.append(key, String(value));
            }
          });

          return searchParams.toString();
        },
      });

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  async syncLiveBirdDealerBalances(payload) {
    try {
      const url = `${this.baseURL}/api/v2/reports/live-bird-dealer-sale-report/sync-balance`;

      const response = await this.axios.post(url, payload);

      return response?.data;
    } catch (error) {
      throw error;
    }
  }
  //cullBird
  async getCullBirdDealerSaleSummary(params = {}) {
    try {
      const url = `${this.baseURL}/api/v2/reports/cull-bird-dealer-sale-report`;

      const normalizeMultiId = (value) => {
        if (value === undefined || value === null) {
          return undefined;
        }

        const raw = Array.isArray(value) ? value : [value];

        const normalized = raw
          .flatMap((item) => {
            const actualValue = item?.value ?? item;

            if (typeof actualValue === "string" && actualValue.includes(",")) {
              return actualValue.split(",");
            }

            return [actualValue];
          })
          .map((item) => String(item).trim().toLowerCase())
          .filter(
            (item) =>
              item &&
              item !== "all" &&
              item !== "null" &&
              item !== "undefined" &&
              item !== "0",
          )
          .map((item) => {
            const number = Number(item);

            return Number.isInteger(number) && number > 0 ? number : item;
          });

        const unique = [...new Set(normalized)];

        if (!unique.length) return undefined;
        if (unique.length === 1) return unique[0];

        return unique;
      };

      const clean = {};

      if (params.startDate) {
        clean.startDate = params.startDate;
      }

      if (params.endDate) {
        clean.endDate = params.endDate;
      }

      const dealer = normalizeMultiId(params.dealerId ?? params.dealerIds);

      const depot = normalizeMultiId(params.depotId ?? params.depotIds);

      const zone = normalizeMultiId(params.zoneId ?? params.zoneIds);

      if (dealer !== undefined) {
        clean.dealerId = dealer;
      }

      if (depot !== undefined) {
        clean.depotId = depot;
      }

      if (zone !== undefined) {
        clean.zoneId = zone;
      }

      const response = await this.axios.get(url, {
        params: clean,

        paramsSerializer: (parameters) => {
          const searchParams = new URLSearchParams();

          Object.entries(parameters || {}).forEach(([key, value]) => {
            if (value === undefined || value === null || value === "") {
              return;
            }

            if (Array.isArray(value)) {
              value.forEach((item) => {
                searchParams.append(`${key}[]`, String(item));
              });
            } else {
              searchParams.append(key, String(value));
            }
          });

          return searchParams.toString();
        },
      });

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  async syncCullBirdDealerBalances(payload) {
    try {
      const url = `${this.baseURL}/api/v2/reports/cull-bird-dealer-sale-report/sync-balance`;

      const response = await this.axios.post(url, payload);

      return response?.data;
    } catch (error) {
      throw error;
    }
  }

  async getDealerProductWiseSaleDetails(params = {}) {
    const url = `${this.baseURL}/api/v2/reports/dealer-sale-commission/sale-details`;

    const res = await this.axios.get(url, {
      params: {
        dealerId: params.dealerId,
        startDate: params.startDate,
        endDate: params.endDate,
        categoryId: params.categoryId ?? 5,
        depotId: params.depotId ?? "",
      },
    });

    return res?.data;
  }
}

export default EmpSalesGroupService;
