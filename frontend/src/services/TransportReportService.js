import gpsClient, { GPS_API_BASE_URL } from "./gpsClient";
import { toast } from "react-toastify";

const buildQueryString = (filters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === "all"
    ) {
      return;
    }

    if (Array.isArray(value)) {
      const cleanValue = value
        .filter((item) => item !== undefined && item !== null && item !== "")
        .join(",");

      if (cleanValue) {
        params.append(key, cleanValue);
      }

      return;
    }

    params.append(key, value);
  });

  return params.toString();
};

class TransportReportService {
  axios = gpsClient;
  baseURL = GPS_API_BASE_URL;
  async GpsDashboardReport(filters = {}) {
    try {
      const queryString = buildQueryString(filters);

      const url = `/api/v2/reports/gps-dashboard${
        queryString ? `?${queryString}` : ""
      }`;

      const res = await this.axios.get(url);

      const reportData = res?.data?.data || {};

      return {
        success: res?.data?.success ?? false,
        message: res?.data?.message || "",

        filters: {
          startDate: null,
          endDate: null,

          companyId: null,
          sectorId: null,
          vehicleId: null,
          gpsDeviceId: null,
          status: null,

          speedLimit: 60,
          movingSpeed: 5,
          offlineMinutes: 30,

          ...(reportData?.filters || {}),
        },

        cards: Array.isArray(reportData?.cards) ? reportData.cards : [],

        summary: {
          totalVehicles: 0,

          gpsInstalledVehicles: 0,
          noGpsVehicles: 0,
          gpsCoveragePercent: 0,

          onlineVehicles: 0,
          offlineVehicles: 0,

          movingVehicles: 0,
          idleVehicles: 0,
          stoppedVehicles: 0,

          overSpeedVehicles: 0,

          totalGpsKm: 0,
          averageSpeed: 0,
          maxSpeed: 0,

          totalAlerts: 0,
          overSpeedAlerts: 0,
          geofenceAlerts: 0,
          powerCutAlerts: 0,
          sosAlerts: 0,

          ...(reportData?.summary || {}),
        },

        gps: {
          ...(reportData?.gps || {}),

          cards: Array.isArray(reportData?.gps?.cards)
            ? reportData.gps.cards
            : [],

          statusWise: Array.isArray(reportData?.gps?.statusWise)
            ? reportData.gps.statusWise
            : [],

          deviceStatusWise: Array.isArray(reportData?.gps?.deviceStatusWise)
            ? reportData.gps.deviceStatusWise
            : [],
        },

        alerts: {
          ...(reportData?.alerts || {}),

          cards: Array.isArray(reportData?.alerts?.cards)
            ? reportData.alerts.cards
            : [],

          summary: {
            totalAlerts: 0,
            overSpeedAlerts: 0,
            geofenceAlerts: 0,
            powerCutAlerts: 0,
            sosAlerts: 0,
            ...(reportData?.alerts?.summary || {}),
          },

          typeWise: Array.isArray(reportData?.alerts?.typeWise)
            ? reportData.alerts.typeWise
            : [],

          vehicleWise: Array.isArray(reportData?.alerts?.vehicleWise)
            ? reportData.alerts.vehicleWise
            : [],

          recentAlerts: Array.isArray(reportData?.alerts?.recentAlerts)
            ? reportData.alerts.recentAlerts
            : [],
        },

        charts: {
          vehicleGpsStatusWise: [],
          topSpeedVehicles: [],
          topDistanceVehicles: [],
          lowSignalVehicles: [],
          alertTypeWise: [],

          ...(reportData?.charts || {}),

          vehicleGpsStatusWise: Array.isArray(
            reportData?.charts?.vehicleGpsStatusWise,
          )
            ? reportData.charts.vehicleGpsStatusWise
            : [],

          topSpeedVehicles: Array.isArray(reportData?.charts?.topSpeedVehicles)
            ? reportData.charts.topSpeedVehicles
            : [],

          topDistanceVehicles: Array.isArray(
            reportData?.charts?.topDistanceVehicles,
          )
            ? reportData.charts.topDistanceVehicles
            : [],

          lowSignalVehicles: Array.isArray(
            reportData?.charts?.lowSignalVehicles,
          )
            ? reportData.charts.lowSignalVehicles
            : [],

          alertTypeWise: Array.isArray(reportData?.charts?.alertTypeWise)
            ? reportData.charts.alertTypeWise
            : [],
        },

        data: {
          vehicles: Array.isArray(reportData?.data?.vehicles)
            ? reportData.data.vehicles
            : [],

          recentAlerts: Array.isArray(reportData?.data?.recentAlerts)
            ? reportData.data.recentAlerts
            : [],
        },

        raw: reportData,
      };
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to fetch GPS Dashboard Report";

      toast.error(message);
      throw err;
    }
  }
}

export default new TransportReportService();
