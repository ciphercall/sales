import ServiceBase from "./ServiceBase";

class AccountLedgerNameService extends ServiceBase {
  // async getAll00(
  //   code = "",
  //   classId = "",
  //   groupId = "",
  //   subGroupId = "",
  //   name = "",
  // ) {
  //   try {
  //     const url = `${this.baseURL}/api/v2/acc-ledger-name?code=${
  //       code || ""
  //     }&classId=${classId || ""}&groupId=${groupId || ""}&subGroupId=${subGroupId || ""}&name=${name || ""}`;
  //     const res = await this.axios.get(url);

  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }

  async getAll(
    code = "",
    classId = "",
    groupId = "",
    subGroupId = "",
    name = "",
  ) {
    try {
      const url = `${this.baseURL}/api/v2/acc-ledger-name`;

      const res = await this.axios.get(url, {
        params: {
          code: code || undefined,
          classId: classId || undefined,
          groupId: groupId || undefined,
          subGroupId: subGroupId || undefined,
          // name: name?.trim() || undefined,
          name: name ? String(name).trim() : undefined,
        },
      });

      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOne(id) {
    try {
      const url = `${this.baseURL}/api/v2/acc-ledger-name/${id}`;
      const res = await this.axios.get(url);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async create(payload) {
    try {
      const url = `${this.baseURL}/api/v2/acc-ledger-name`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data?.data;
    } catch (err) {
      throw err;
    }
  }

  async update(id, payload) {
    try {
      const url = `${this.baseURL}/api/v2/acc-ledger-name/${id}`;
      const res = await this.axios.post(url, payload, this.multipartConfig);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async delete(id) {
    try {
      const url = `${this.baseURL}/api/v2/acc-ledger-name/${id}`;
      const res = await this.axios.delete(url);

      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getAutoCode(classId) {
    try {
      const url = `${this.baseURL}/api/v2/get-auto-code`;

      const formData = new FormData();
      formData.append("classId", classId);

      const res = await this.axios.post(url, formData, this.multipartConfig);
      console.log("API Response:", res);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  //
  async getDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/d`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFeedDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/fd`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getEggDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/ed`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getChicksDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/cd`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getFzDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/fz`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  // async getLbDLedgerNames000() {
  //   try {
  //     const url = `${this.baseURL}/api/v2/ledger-names/lb`;
  //     const res = await this.axios.get(url);
  //     console.log(res);
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     throw err;
  //   }
  // }
  async getLbDLedgerNames(categoryId = "") {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/lb`;

      const res = await this.axios.get(url, {
        params: {
          categoryId: categoryId || "",
        },
      });

      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getWsDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/ws`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getOthersDLedgerNames() {
    try {
      const url = `${this.baseURL}/api/v2/ledger-names/others`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAllExpenseNames() {
    try {
      const url = `${this.baseURL}/api/v2/get-all-expense-names`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }

  async getAllIncomeNames() {
    try {
      const url = `${this.baseURL}/api/v2/get-all-income-names`;
      const res = await this.axios.get(url);
      console.log(res);
      return res?.data?.data || [];
    } catch (err) {
      throw err;
    }
  }
}

export default AccountLedgerNameService;
