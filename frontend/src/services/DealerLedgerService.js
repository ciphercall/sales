import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class DealerLedgerService extends ServiceBase {
  async dealerLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate } = payload;
      const url = `${this.baseURL}/api/v2/dealer-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { fromDate, toDate });
      return res?.data?.data || { previousBalance: 0, reportData: [] };
    } catch (err) {
      throw err;
    }
  }

  async feedDealerLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate, type } = payload;
      const url = `${this.baseURL}/api/v2/f-dealer-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { fromDate, toDate, type });
      return (
        res?.data?.data || {
          previousBalance: 0,
          reportData: [],
          pendingReportData: Array.isArray(data?.pendingReportData)
            ? data.pendingReportData
            : [],
        }
      );
    } catch (err) {
      throw err;
    }
  }

  async getDealerCommissionSummary(dealerId) {
    const res = await this.axios.get(
      `${this.baseURL}/api/v2/feed-dealer-commission-summary/${dealerId}`,
    );
    return res?.data?.data || [];
  }

  async chicksDealerLedgerReportOld(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate, type } = payload;
      const url = `${this.baseURL}/api/v2/ch-dealer-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { fromDate, toDate, type });
      const data = res?.data?.data || {};
      return {
        previousBalance: Number(data?.previousBalance || 0),
        previousBalances: {
          feed: Number(data?.previousBalances?.feed || 0),
          chicks: Number(data?.previousBalances?.chicks || 0),
          total: Number(data?.previousBalances?.total || 0),
        },
        reportData: Array.isArray(data?.reportData) ? data.reportData : [],
        // add
        prPending: Array.isArray(data?.prPending) ? data.prPending : [],
      };
    } catch (err) {
      throw err;
    }
  }

  async chicksDealerLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate, type } = payload;
      const url = `${this.baseURL}/api/v2/ch-dealer-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { fromDate, toDate, type });
      const data = res?.data?.data || {};

      return {
        dealer: data?.dealer || null,
        closingBalance: Number(data?.closingBalance || 0),

        previousBalance: Number(data?.previousBalance || 0),
        previousBalances: {
          feed: Number(data?.previousBalances?.feed || 0),
          chicks: Number(data?.previousBalances?.chicks || 0),
          total: Number(data?.previousBalances?.total || 0),
        },
        reportData: Array.isArray(data?.reportData) ? data.reportData : [],
        pendingReportData: Array.isArray(data?.pendingReportData)
          ? data.pendingReportData
          : [],
      };
    } catch (err) {
      throw err;
    }
  }

  async chartOfHeadLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate } = payload;
      const url = `${this.baseURL}/api/v2/chart-of-head-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { fromDate, toDate });
      return res?.data?.data || { previousBalance: 0, reportData: [] };
    } catch (err) {
      throw err;
    }
  }

  async fzDealerLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate, type } = payload;
      const url = `${this.baseURL}/api/v2/fz-dealer-ledger-report/${chartOfHeadId}`;
      const res = await this.axios.post(url, { fromDate, toDate, type });
      return (
        res?.data?.data || {
          previousBalance: 0,
          reportData: [],
          pendingReportData: Array.isArray(data?.pendingReportData)
            ? data.pendingReportData
            : [],
        }
      );
    } catch (err) {
      throw err;
    }
  }

  async lbDealerLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate, companyId, categoryId } =
        payload;

      const url = `${this.baseURL}/api/v2/lb-dealer-ledger-report/${chartOfHeadId}`;

      const res = await this.axios.post(url, {
        fromDate,
        toDate,
        companyId,
        categoryId,
      });

      return (
        res?.data?.data || {
          dealer: null,
          companyIds: [],
          categoryId: null,
          previousBalance: 0,
          closingBalance: 0,
          reportData: [],
          pendingReportData: [],
        }
      );
    } catch (err) {
      console.error("lbDealerLedgerReport error:", err);
      throw err;
    }
  }

  async wsDealerLedgerReport(payload) {
    try {
      const { chartOfHeadId, fromDate, toDate, companyId, categoryId } =
        payload;

      const url = `${this.baseURL}/api/v2/ws-dealer-ledger-report/${chartOfHeadId}`;

      const res = await this.axios.post(url, {
        fromDate,
        toDate,
        companyId,
        categoryId,
      });

      return (
        res?.data?.data || {
          dealer: null,
          companyIds: [],
          categoryId: null,
          previousBalance: 0,
          closingBalance: 0,
          reportData: [],
          pendingReportData: [],
        }
      );
    } catch (err) {
      console.error("wsDealerLedgerReport error:", err);
      throw err;
    }
  }
}

export default DealerLedgerService;
