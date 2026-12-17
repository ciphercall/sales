import ServiceBase from "./ServiceBase";

class ChicksProductionService extends ServiceBase {
  async getAll(
    productionId = "",
    hatcheryId = "",
    childCategoryId = "",
    productId = "",
    settingId = "",
    flockId = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${
        this.baseURL
      }/api/v2/chicks-farm-productions?productionId=${
        productionId || ""
      }&hatcheryId=${hatcheryId || ""}&childCategoryId=${
        childCategoryId || ""
      }&productId=${productId || ""}&settingId=${settingId || ""}&flockId=${flockId || ""}&status=${status}&startDate=${
        start || ""
      }&endDate=${end || ""}&page=${page}&limit=${limit}`;
      const res = await this.axios.get(url);
      //console.log(res);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-farm-productions/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-farm-productions`;
      const res = await this.axios.post(url, payload, this.multipartConfig);
      console.log(res);
      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-farm-productions/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-farm-productions/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  // async updateStatus(id, status) {
  //   try {
  //     const payload = { status };
  //     const url = `${this.baseURL}/api/v2/chicks-farm-productions/${id}/status`; // Use the correct ID in the URL
  //     const res = await this.axios.post(url, payload);
  //     return res?.data;
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async updateStatus(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-farm-productions/${id}/status`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateMultiStatus(payload) {
    try {
      const url = `${this.baseURL}/api/v2/chicks-farm-productions/multiStatus`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  //pre service
  // async getEggSettingFinalApi({
  //   hatchery = '',
  //   hatchDate = '',
  //   settingID = '',
  //   settingDate = '',
  // }) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/egg-settings-proxy`;
  //     const res = await this.axios.get(url, {
  //       params: {
  //         hatchery,
  //         hatchDate,
  //         settingID,
  //         settingDate,
  //       },
  //     });
  //     return res.data;
  //   } catch (err) {
  //     console.error('❌ API Error:', err);
  //     throw err;
  //   }
  // }

  //this project
  async getEggSettingFinalApi(params = {}) {
    try {
      const qp = new URLSearchParams();

      [
        "hatchery",
        "hatchDate",
        "settingID",
        "settingDate",
        "page",
        "limit",
      ].forEach((k) => {
        const v = params[k];
        if (v !== undefined && v !== null && String(v) !== "") {
          qp.append(k, v);
        }
      });

      const url =
        `${this.baseURL}/api/v2/pro-settings-list` +
        (qp.toString() ? `?${qp.toString()}` : "");

      const res = await this.axios.get(url);

      const payload = res?.data;
      const data = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload)
          ? payload
          : [];

      const meta = payload?.meta || null;

      return { data, meta };
    } catch (err) {
      console.error("getEggSettingFinalApi failed:", err);
      return { data: [], meta: null };
    }
  }

  //sync settings list
  async settingSync(params = {}) {
    const q = {};
    ["hatchery", "hatchDate", "settingID", "settingDate"].forEach((k) => {
      const v = params[k];
      if (v !== undefined && v !== null && String(v) !== "") q[k] = v;
    });

    try {
      const res = await this.axios.get(
        `${this.baseURL}/api/v2/sync-pro-settings`,
        {
          params: q,
          timeout: 130000,
        },
      );

      if (res?.data?.status === false) {
        throw new Error(res?.data?.message || "Sync failed");
      }

      console.log("✅ Sync successful:", res.data);
      return res?.data || {};
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || "Sync failed";
      console.error("❌ Sync failed:", msg, err?.response?.data);
      throw new Error(msg);
    }
  }

  // async createProduction(data) {
  //   return await this.axios.post(
  //     `${this.baseURL}/api/v2/create-production`,
  //     data
  //   );
  // }

  async checkSettingId(settingId) {
    try {
      const url = `${this.baseURL}/api/v2/check-setting-id/${settingId}`;
      const res = await this.axios.get(url);
      return res?.data?.exists || false;
    } catch (err) {
      console.error("Failed to check setting ID:", err);
      return false;
    }
  }
}

export default ChicksProductionService;
