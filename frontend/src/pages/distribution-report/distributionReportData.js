const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
const label = (value, ...keys) => {
  if (value == null) return "";
  if (typeof value !== "object") return String(value);
  return (
    keys
      .map((key) => value[key])
      .find((value) => value != null && value !== "") || ""
  );
};

export function normalizeDistributionRows(groups) {
  return (groups || []).flatMap((group, groupIndex) => {
    const entries =
      group.mainDelivery || Array.isArray(group.subDeliveries)
        ? [
            ...(group.mainDelivery
              ? [{ row: group.mainDelivery, category: "main" }]
              : []),
            ...(group.subDeliveries || []).map((row) => ({
              row,
              category: "sub",
            })),
          ]
        : [
            {
              row: group,
              category: String(
                group.deliveryCategory ||
                  group.delivery_category ||
                  group.category ||
                  (group.parentId || group.parent_id ? "sub" : "main"),
              ).toLowerCase(),
            },
          ];
    return entries.map(({ row, category }, index) => {
      const details = row.delivery_details || row.deliveryDetails || [];
      const scheduled = details.reduce(
        (sum, item) => sum + number(item.sQty ?? item.saleQty),
        0,
      );
      const delivered = details.reduce(
        (sum, item) => sum + number(item.dQty ?? item.deliveredQty),
        0,
      );
      const boxes = details.reduce((sum, item) => {
        const size = number(item.product?.sizeOrWeight);
        return (
          sum +
          (item.boxQty != null
            ? number(item.boxQty)
            : size > 0
              ? Math.ceil(number(item.sQty ?? item.saleQty) / size)
              : 0)
        );
      }, 0);
      const status = label(
        row.status ?? group.status,
        "status",
        "name",
      ).toLowerCase();
      return {
        key: `${group.id ?? groupIndex}-${category}-${row.id ?? index}`,
        id: row.id ?? group.id,
        order:
          label(row.chicks || group.chicks, "chicksId") ||
          row.chicksId ||
          group.saleId ||
          "—",
        date: String(
          row.invoiceDate ||
            row.deliveryDate ||
            group.invoiceDate ||
            group.lastInvoiceDate ||
            "",
        ).slice(0, 10),
        category: category === "sub" ? "sub" : "main",
        dealer:
          label(row.dealer, "tradeName", "name") ||
          row.recName ||
          label(group.dealer, "tradeName", "name") ||
          "Unknown dealer",
        phone: row.dealer?.phone || row.recPhone || group.dealer?.phone || "",
        sector: label(row.sector || group.sector, "name", "sectorName") || "—",
        route:
          label(row.road || row.route || group.road, "name") ||
          "Unassigned road",
        vehicle:
          label(row.vehicle || group.vehicle, "vehicleNo", "name") ||
          row.outSideVehicleInfo ||
          "Unassigned vehicle",
        status: status || "unknown",
        address: row.dAddress || row.deliveryAddress || "—",
        details,
        scheduled: details.length
          ? scheduled
          : number(row.sQty ?? row.scheduledQty ?? row.totalSaleQty),
        delivered: details.length
          ? delivered
          : number(row.dQty ?? row.deliveredQty ?? row.totalDeliveredQty),
        boxes: details.length ? boxes : number(row.boxQty ?? row.totalBoxQty),
      };
    });
  });
}

export function summarizeDistribution(rows) {
  const totals = {
    records: rows.length,
    scheduled: 0,
    delivered: 0,
    boxes: 0,
    main: 0,
    sub: 0,
  };
  const routes = new Map(),
    daily = new Map(),
    statuses = new Map();
  rows.forEach((row) => {
    totals.scheduled += row.scheduled;
    totals.delivered += row.delivered;
    totals.boxes += row.boxes;
    totals[row.category] += 1;
    routes.set(row.route, (routes.get(row.route) || 0) + row.scheduled);
    statuses.set(row.status, (statuses.get(row.status) || 0) + 1);
    if (row.date) {
      const day = daily.get(row.date) || {
        date: row.date,
        scheduled: 0,
        delivered: 0,
      };
      day.scheduled += row.scheduled;
      day.delivered += row.delivered;
      daily.set(row.date, day);
    }
  });
  return {
    totals,
    routes: [...routes].sort((a, b) => b[1] - a[1]),
    statuses: [...statuses],
    daily: [...daily.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export async function fetchDistributionReport(
  service,
  filters,
  { isCurrent = () => true, onProgress = () => {} } = {},
) {
  const data = [];
  for (let page = 1; page <= 1000; page += 1) {
    if (!isCurrent()) return null;
    const response = await service.getChicksDistributionReport({
      ...filters,
      page,
      limit: 500,
    });
    if (!isCurrent()) return null;
    const batch = response.mergedData;
    if (!Array.isArray(batch))
      throw new Error("Unexpected report response. Please try again.");
    data.push(...batch);
    onProgress(data.length);
    const lastPage = Number(
      response.meta?.last_page || response.meta?.lastPage || 0,
    );
    const total = Number(response.total || response.meta?.total || 0);
    if (
      !batch.length ||
      (lastPage && page >= lastPage) ||
      (total && data.length >= total) ||
      (!lastPage &&
        !total &&
        batch.length < Number(response.meta?.per_page || 500))
    )
      return data;
  }
  throw new Error(
    "The report is too large. Please narrow the date range and try again.",
  );
}
