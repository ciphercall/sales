import { describe, it, expect, vi } from "vitest";
import {
  normalizeDistributionRows,
  summarizeDistribution,
  fetchDistributionReport,
} from "./distributionReportData";
const detail = (qty, delivered, size = 40) => ({
  sQty: qty,
  dQty: delivered,
  product: { shortName: "Broiler", sizeOrWeight: size },
});
describe("distribution report calculations", () => {
  it("counts grouped main/sub deliveries once and preserves their separate quantities", () => {
    const rows = normalizeDistributionRows([
      {
        id: 10,
        invoiceDate: "2026-12-01",
        status: "approved",
        mainDelivery: {
          id: 11,
          dealer: { tradeName: "Main Dealer" },
          road: { name: "Road A" },
          delivery_details: [detail("81", "80")],
        },
        subDeliveries: [
          {
            id: 12,
            recName: "Sub Dealer",
            road: { name: "Road B" },
            delivery_details: [detail(20, 10)],
          },
        ],
      },
    ]);
    expect(rows.map((row) => row.category)).toEqual(["main", "sub"]);
    expect(rows.map((row) => row.boxes)).toEqual([3, 1]);
    const summary = summarizeDistribution(rows);
    expect(summary.totals).toEqual({
      records: 2,
      main: 1,
      sub: 1,
      scheduled: 101,
      delivered: 90,
      boxes: 4,
    });
    expect(summary.daily).toEqual([
      { date: "2026-12-01", scheduled: 101, delivered: 90 },
    ]);
    expect(summary.routes).toEqual([
      ["Road A", 81],
      ["Road B", 20],
    ]);
  });
  it("supports flat sub records, explicit fractional boxes, missing details and zero pack sizes", () => {
    const rows = normalizeDistributionRows([
      {
        id: 1,
        delivery_category: "sub",
        status: { status: "delivered" },
        recName: "Receiver",
        delivery_details: [
          { ...detail(11, 11), boxQty: 0.28 },
          detail(5, 0, 0),
        ],
      },
      {
        id: 2,
        category: "main",
        scheduledQty: "30",
        deliveredQty: "20",
        boxQty: "2",
      },
    ]);
    expect(rows[0]).toMatchObject({
      category: "sub",
      dealer: "Receiver",
      status: "delivered",
      boxes: 0.28,
      scheduled: 16,
    });
    expect(rows[1]).toMatchObject({ scheduled: 30, delivered: 20, boxes: 2 });
  });
  it("gathers every API page with identical vehicle/category/date filters", async () => {
    const service = {
      getChicksDistributionReport: vi
        .fn()
        .mockResolvedValueOnce({
          mergedData: [{ id: 1 }],
          total: 2,
          meta: { last_page: 2 },
        })
        .mockResolvedValueOnce({
          mergedData: [{ id: 2 }],
          total: 2,
          meta: { last_page: 2 },
        }),
    };
    const filters = {
      vehicleId: 7,
      deliveryCategory: "sub",
      routeId: [1, 2],
      startDate: "2026-12-01",
    };
    expect(await fetchDistributionReport(service, filters)).toEqual([
      { id: 1 },
      { id: 2 },
    ]);
    expect(service.getChicksDistributionReport).toHaveBeenNthCalledWith(2, {
      ...filters,
      page: 2,
      limit: 500,
    });
  });
  it("does not publish partial totals after a failed page", async () => {
    const service = {
      getChicksDistributionReport: vi
        .fn()
        .mockResolvedValueOnce({ mergedData: [{ id: 1 }], total: 2 })
        .mockRejectedValueOnce(new Error("offline")),
    };
    await expect(fetchDistributionReport(service, {})).rejects.toThrow(
      "offline",
    );
  });
  it("ignores a superseded search response", async () => {
    let current = true;
    const service = {
      getChicksDistributionReport: vi.fn(async () => {
        current = false;
        return { mergedData: [{ id: 1 }], total: 1 };
      }),
    };
    expect(
      await fetchDistributionReport(service, {}, { isCurrent: () => current }),
    ).toBeNull();
  });
});
