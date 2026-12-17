import ServiceBase from "./ServiceBase";

class LbTransferService extends ServiceBase {
  async getAll(
    trId = "",
    transferHead = "",
    fromStore = "",
    toStore = "",
    childCategoryId = "",
    productId = "",
    trType = "",
    status = "",
    start = "",
    end = "",
    page = 1,
    limit = 10,
  ) {
    try {
      const url = `${this.baseURL}/api/v2/lb-transfers?trId=${
        trId || ""
      }&transferHead=${transferHead || ""}&fromStore=${
        fromStore || ""
      }&toStore=${
        toStore || ""
      }&childCategoryId=${childCategoryId}&productId=${productId}&trType=${
        trType || ""
      }&status=${status}&startDate=${start || ""}&endDate=${
        end || ""
      }&page=${page}&limit=${limit}`;

      const res = await this.axios.get(url);
      //console.log(res);
      //return res?.data?.data || [];
      return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
    } catch (err) {
      throw err;
    }
  }

  // async getAllCbTransfer(
  //   trId = "",
  //   transferHead = "",
  //   fromStore = "",
  //   toStore = "",
  //   childCategoryId = "",
  //   productId = "",
  //   trType = "",
  //   status = "",
  //   start = "",
  //   end = "",
  //   page = 1,
  //   limit = 10,
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/cb-transfers?trId=${
  //       trId || ""
  //     }&transferHead=${transferHead || ""}&fromStore=${
  //       fromStore || ""
  //     }&toStore=${
  //       toStore || ""
  //     }&childCategoryId=${childCategoryId}&productId=${productId}&trType=${
  //       trType || ""
  //     }&status=${status}&startDate=${start || ""}&endDate=${
  //       end || ""
  //     }&page=${page}&limit=${limit}`;

  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     //return res?.data?.data || [];
  //     return { mergedData: res?.data?.data, total: res?.data?.meta?.total };
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/lb-transfers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/lb-transfers`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/lb-transfers/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/lb-transfers/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async updateStatus(id, status) {
    try {
      const payload = { status };
      const url = `${this.baseURL}/api/v2/lb-transfers/${id}/status`;
      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getTransferById(id) {
    try {
      const url = `${this.baseURL}/api/v2/lb-transfers/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data; // Return transfer details
    } catch (err) {
      console.error("Error fetching transfer by ID:", err);
      throw err;
    }
  }

  async getFeedTransferList() {
    try {
      const url = `${this.baseURL}/api/v2/get-lb-tr-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // async getFeedTransferSecList000() {
  //   try {
  //     const url = `${this.baseURL}/api/v2/get-lb-tr-sec-list`;
  //     const res = await this.axios.get(url);
  //     //console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getFeedTransferSecList(birdType = "all") {
    try {
      const url = `${this.baseURL}/api/v2/get-lb-tr-sec-list`;

      const res = await this.axios.get(url, {
        params: {
          birdType: birdType || "all",
        },
      });

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFzTransferSecList() {
    try {
      const url = `${this.baseURL}/api/v2/get-cb-tr-sec-list`;
      const res = await this.axios.get(url);
      //console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
  //decline Transfer for receive

  async updateDeclined(id, status) {
    if (!id) {
      throw new Error("Transfer ID is required.");
    }

    if (status !== "declined") {
      throw new Error("Invalid status, must be 'declined'.");
    }

    const payload = { status };

    try {
      // Using id for the URL
      const url = `${this.baseURL}/api/v2/lb-transfers/${id}/decline`;

      const res = await this.axios.post(url, payload);

      return res?.data;
    } catch (error) {
      console.error("Error declining transfer:", error);

      throw new Error(
        error?.response?.data?.message ||
          error.message ||
          "Failed to decline transfer.",
      );
    }
  }
}

export default LbTransferService;
