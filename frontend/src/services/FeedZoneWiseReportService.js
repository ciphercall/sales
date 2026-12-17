import ServiceBase from "./ServiceBase";

class FeedZoneWiseReportService extends ServiceBase {
  get reportEndpoint() {
    return `${String(this.baseURL).replace(/\/$/, "")}/api/v2/reports/feed-zone-wise`;
  }

  async getFeedWiseZoneReport(filters = {}) {
    const { startDate, endDate, zoneId = "all", dealerId = "all" } = filters;

    const response = await this.axios.get(this.reportEndpoint, {
      params: {
        startDate,
        endDate,
        zoneId: zoneId || "all",
        dealerId: dealerId || "all",
      },
    });

    const payload = response?.data ?? {};

    return {
      message: payload.message ?? "",
      filters: payload.filters ?? {},
      targetMethod: payload.targetMethod ?? "",
      rankedBy: payload.rankedBy ?? "totalSaleAmount",
      totals: payload.totals ?? {},
      ranking: payload.ranking ?? {
        maxSaleZone: null,
        minSaleZone: null,
      },
      data: Array.isArray(payload.data) ? payload.data : [],
    };
  }
}

export default FeedZoneWiseReportService;
