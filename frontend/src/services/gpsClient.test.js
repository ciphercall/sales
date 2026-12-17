import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
});
afterEach(() => vi.unstubAllEnvs());

it("uses the active ServiceBase URL without repeating the API version", async () => {
  const { default: ServiceBase } = await import("./ServiceBase");
  const remote = new ServiceBase().baseURL;
  const { default: client } = await import("./gpsClient");
  expect(client.getUri({ url: "/api/v2/finder/vehicles" })).toBe(
    `${remote}/api/v2/finder/vehicles`,
  );
  expect(client.getUri({ url: "/api/v2/reports/gps-dashboard" })).toBe(
    `${remote}/api/v2/reports/gps-dashboard`,
  );
});

it("uses the current accounts login token for Laravel GPS requests", async () => {
  const { default: client } = await import("./gpsClient");
  const { default: ServiceBase } = await import("./ServiceBase");
  const backend = new ServiceBase().baseURL;
  const received = [];
  client.defaults.adapter = async (config) => {
    received.push({
      url: client.getUri(config),
      token: config.headers.Authorization,
      body: config.data,
    });
    return {
      data: { data: [{ asset_id: 7, asset_name: "Truck 7" }] },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  const { default: finder } = await import("./VtsFinder");
  localStorage.setItem("token", "first-login");
  expect(await finder.getVhicle()).toEqual([
    { vehicleId: 7, vehicleNo: "Truck 7" },
  ]);
  localStorage.setItem("token", "new-login");
  await finder.getLiveLocation([7]);
  localStorage.removeItem("token");
  await finder.getVHistroy({
    asset_id: 7,
    start_time: "2026-10-01 00:00:00",
    end_time: "2026-10-01 23:59:00",
  });
  expect(received.map((request) => request.url)).toEqual([
    `${backend}/api/v2/finder/vehicles`,
    `${backend}/api/v2/finder/vehicles/location`,
    `${backend}/api/v2/finder/vehicles/data`,
  ]);
  expect(received.map((request) => request.token)).toEqual([
    "Bearer first-login",
    "Bearer new-login",
    undefined,
  ]);
  expect(JSON.parse(received[1].body)).toEqual({ asset_ids: [7] });
});

it("uses the shared backend for GPS report requests", async () => {
  const { default: client } = await import("./gpsClient");
  const { default: ServiceBase } = await import("./ServiceBase");
  const backend = new ServiceBase().baseURL;
  let requestedUrl;
  client.defaults.adapter = async (config) => {
    requestedUrl = client.getUri(config);
    return {
      data: { success: true, data: {} },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  const { default: report } = await import("./TransportReportService");
  await report.GpsDashboardReport({ startDate: "2026-10-01" });
  expect(requestedUrl).toBe(
    `${backend}/api/v2/reports/gps-dashboard?startDate=2026-10-01`,
  );
});
