import ServiceBase from "./ServiceBase";

class ScmVendorService extends ServiceBase {
  async getAll() {
    try {
      const url = `${this.baseURL}/api/v2/scm/vendors`;

      const response = await this.axios.get(url);

      return response?.data?.data || [];
    } catch (error) {
      console.error("SCM Vendor API Error:", error);

      throw error;
    }
  }

  //
  async getAll20000(companyId) {
    try {
      const url = `${this.baseURL}/api/v2/scm/vendors/report`;

      const response = await this.axios.get(url, {
        params: {
          companyId,
        },
      });

      return Array.isArray(response?.data?.data) ? response.data.data : [];
    } catch (error) {
      console.error("SCM Vendor API Error:", error?.response?.data || error);

      throw error;
    }
  }

  async getAll2() {
    try {
      const url = `${this.baseURL}/api/v2/scm/vendors/report`;

      const response = await this.axios.get(url);

      return Array.isArray(response?.data?.data) ? response.data.data : [];
    } catch (error) {
      console.error(
        "SCM Vendor Report API Error:",
        error?.response?.data || error,
      );

      throw error;
    }
  }

  /**
   * Vendor Payable Ledger Report
   */
  async vendorLedgerReport(payload) {
    try {
      const { ledgerId, companyId, vendorType, fromDate, toDate } = payload;

      const url = `${this.baseURL}/api/v2/scm/vendor-ledger-report/${ledgerId}`;

      const response = await this.axios.get(url, {
        params: {
          companyId: companyId || undefined,

          vendorType: vendorType || undefined,

          fromDate,

          toDate,
        },
      });

      const data = response?.data?.data || {};

      return {
        /*
         * Filters
         */
        filters: data?.filters || {},

        /*
         * Vendor
         */
        vendor: data?.vendor || null,

        /*
         * Ledger
         */
        ledger: data?.ledger || null,

        /*
         * Approved Summary
         */
        summary: {
          openingBalance: Number(data?.summary?.openingBalance || 0),

          previousDebit: Number(data?.summary?.previousDebit || 0),

          previousCredit: Number(data?.summary?.previousCredit || 0),

          previousBalance: Number(data?.summary?.previousBalance || 0),

          periodDebit: Number(data?.summary?.periodDebit || 0),

          periodCredit: Number(data?.summary?.periodCredit || 0),

          closingBalance: Number(data?.summary?.closingBalance || 0),
        },

        /*
         * Approved Transactions
         */
        reportData: Array.isArray(data?.reportData) ? data.reportData : [],

        /*
         * Pending Summary
         */
        pendingSummary: {
          pendingDebit: Number(data?.pendingSummary?.pendingDebit || 0),

          pendingCredit: Number(data?.pendingSummary?.pendingCredit || 0),

          pendingNet: Number(data?.pendingSummary?.pendingNet || 0),

          approvedEndBalance: Number(
            data?.pendingSummary?.approvedEndBalance || 0,
          ),

          finalBalance: Number(data?.pendingSummary?.finalBalance || 0),

          totalPending: Number(data?.pendingSummary?.totalPending || 0),
        },

        /*
         * Pending / Authorized
         */
        pendingData: Array.isArray(data?.pendingData) ? data.pendingData : [],
      };
    } catch (error) {
      console.error(
        "Vendor Ledger Report Error:",
        error?.response?.data || error,
      );

      throw error;
    }
  }

  ///
  async vendorWorkflow(vendorId) {
    try {
      const url = `${this.baseURL}/api/v2/scm/vendor-workflow/${vendorId}`;

      const response = await this.axios.get(url);

      const data = response?.data?.data || {};

      return {
        vendor: data?.vendor || null,

        summary: {
          poCount: Number(data?.summary?.poCount || 0),
          qcCount: Number(data?.summary?.qcCount || 0),
          grnCount: Number(data?.summary?.grnCount || 0),
        },

        poDetails: Array.isArray(data?.poDetails) ? data.poDetails : [],

        qcDetails: Array.isArray(data?.qcDetails) ? data.qcDetails : [],

        grnDetails: Array.isArray(data?.grnDetails) ? data.grnDetails : [],
      };
    } catch (error) {
      console.error("Vendor Workflow Error:", error?.response?.data || error);

      throw error;
    }
  }
  ///

  /**
   * Vendor Closing Balance Report
   */
  async vendorClosingBalanceReport(payload = {}) {
    try {
      const { companyId, ledgerId, vendorId, vendorType, balanceType } =
        payload;

      const url = `${this.baseURL}/api/v2/scm/vendor-closing-balance-report`;

      const response = await this.axios.get(url, {
        params: {
          companyId: companyId || undefined,

          ledgerId: ledgerId || undefined,

          vendorId: vendorId || undefined,

          vendorType: vendorType || undefined,

          balanceType:
            balanceType && balanceType !== "all" ? balanceType : undefined,
        },
      });

      const data = response?.data?.data || {};

      return {
        /*
         * Filters
         */
        filters: {
          companyId: data?.filters?.companyId ?? null,

          companyName: data?.filters?.companyName || "All Companies",

          ledgerId: data?.filters?.ledgerId ?? null,

          vendorId: data?.filters?.vendorId ?? null,

          vendorType: data?.filters?.vendorType ?? null,

          balanceType: data?.filters?.balanceType || "all",
        },

        /*
         * Summary
         */
        summary: {
          totalVendors: Number(data?.summary?.totalVendors || 0),

          zeroBalanceVendors: Number(data?.summary?.zeroBalanceVendors || 0),

          plusBalanceVendors: Number(data?.summary?.plusBalanceVendors || 0),

          minusBalanceVendors: Number(data?.summary?.minusBalanceVendors || 0),

          totalOpeningBalance: Number(data?.summary?.totalOpeningBalance || 0),

          totalDebit: Number(data?.summary?.totalDebit || 0),

          totalCredit: Number(data?.summary?.totalCredit || 0),

          totalClosingBalance: Number(data?.summary?.totalClosingBalance || 0),
        },

        reportData: Array.isArray(data?.reportData)
          ? data.reportData.map((item) => ({
              ...item,

              ledgerId: Number(item?.ledgerId || 0),

              vendorId: Number(item?.vendorId || 0),

              companyId: Number(item?.companyId || 0),

              openingBalance: Number(item?.openingBalance || 0),

              totalDebit: Number(item?.totalDebit || 0),

              totalCredit: Number(item?.totalCredit || 0),

              storedCurrentBalance: Number(item?.storedCurrentBalance || 0),

              currentBalance: Number(item?.currentBalance || 0),

              closingBalance: Number(item?.closingBalance || 0),
            }))
          : [],
      };
    } catch (error) {
      console.error(
        "Vendor Closing Balance Report Error:",
        error?.response?.data || error,
      );

      throw error;
    }
  }
}

export default ScmVendorService;
