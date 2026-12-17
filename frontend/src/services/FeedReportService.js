import { toast } from "react-toastify";
import ServiceBase from "./ServiceBase";

class FeedReportService extends ServiceBase {
  async allDealersTargetVsAchievement(payload) {
    try {
      const { dealerId, month, year } = payload;
      const params = new URLSearchParams();

      if (dealerId) params.append("dealerId", dealerId);
      if (month) params.append("month", month);
      if (year) params.append("year", year);

      const url = `${
        this.baseURL
      }/api/v2/feed-report/all-dealers-target-vs-achievement?${params.toString()}`;
      const res = await this.axios.get(url);
      return res?.data || {};
    } catch (err) {
      toast.error("Failed to fetch report");
      throw err;
    }
  }

  //
  // async getFeedReturnReport(startDate, endDate) {
  //   try {
  //     const params = new URLSearchParams();
  //     if (startDate) params.append('startDate', startDate);
  //     if (endDate) params.append('endDate', endDate);

  //     const url = `${
  //       this.baseURL
  //     }/api/v2/feed-return-report?${params.toString()}`;
  //     const res = await this.axios.get(url);

  //     // Return only grouped data array
  //     return res?.data?.data || [];
  //   } catch (err) {
  //     toast.error('Failed to fetch feed return report');
  //     throw err;
  //   }
  // }

  //accountDashboard add
  async getFeedReturnSum() {
    try {
      const url = `${this.baseURL}/api/v2/feed-return-sum`;
      const res = await this.axios.get(url);

      // Return only grouped data array
      return res?.data?.data || [];
    } catch (err) {
      toast.error("Failed to fetch feed return report");
      throw err;
    }
  }

  async getEggReturnSum() {
    try {
      const url = `${this.baseURL}/api/v2/egg-return-sum`;
      const res = await this.axios.get(url);

      // ✅ Correctly return the 'returns' key
      return res?.data?.returns || {};
    } catch (err) {
      toast.error("Failed to fetch egg return summary");
      throw err;
    }
  }
}

// ⛳️ Export an instance of the service instead of the class itself
export default new FeedReportService();
