import ServiceBase from "./ServiceBase";

class OfficerWiseFeedSalesService extends ServiceBase {
  // async getReport000(params = {}) {
  //   const url = `${this.baseURL}/api/v2/reports/officer-wise-feed-sales`;

  //   const response = await this.axios.get(url, {
  //     params: {
  //       year: params.year,
  //       companyId: params.companyId ?? 2,
  //       throughMonth: params.throughMonth ?? 12,
  //       ...(params.zoneId ? { zoneId: params.zoneId } : {}),
  //       ...(params.employeeId ? { employeeId: params.employeeId } : {}),
  //     },
  //   });

  //   if (response?.data?.success !== true) {
  //     throw new Error("Unable to load officer-wise feed sales.");
  //   }

  //   return response.data.data;
  // }

  async getReport(params = {}) {
    const url = `${this.baseURL}/api/v2/reports/officer-wise-feed-sales`;

    const response = await this.axios.get(url, {
      params: {
        year: params.year,
        companyId: params.companyId ?? 2,
        fromMonth: params.fromMonth ?? 1,
        throughMonth: params.throughMonth ?? 12,

        ...(params.zoneId
          ? { zoneId: params.zoneId }
          : {}),

        ...(params.employeeId
          ? { employeeId: params.employeeId }
          : {}),
      },
    });

    if (response?.data?.success !== true) {
      throw new Error(
        "Unable to load officer-wise feed sales."
      );
    }

    return response.data.data;
  }
}

export default OfficerWiseFeedSalesService;
