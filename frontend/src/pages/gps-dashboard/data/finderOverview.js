import { validPoint } from "./tracking.js";

export function finderOverviewCards(fleet, live) {
  const ids = new Set(
    fleet.vehicles.map((vehicle) => String(vehicle.vehicleId)),
  );
  const latest = new Map();
  for (const point of live.points) {
    const id = String(point.vehicleId);
    if (!ids.has(id)) continue;
    const previous = latest.get(id);
    if (
      !previous ||
      (Date.parse(point.recordedAt) || 0) >
        (Date.parse(previous.recordedAt) || 0)
    ) {
      latest.set(id, point);
    }
  }
  const located = [...latest.values()].filter(validPoint);
  const unavailable =
    fleet.loading || fleet.error || live.loading || live.error;
  return [
    {
      key: "totalVehicles",
      label: "Total vehicles",
      value: fleet.error ? null : ids.size,
    },
    {
      key: "gpsInstalledVehicles",
      label: "Location available",
      value: unavailable ? null : located.length,
    },
    {
      key: "noGpsVehicles",
      label: "Location unavailable",
      value: unavailable ? null : ids.size - located.length,
    },
    {
      key: "movingVehicles",
      label: "Moving at last report",
      value: unavailable
        ? null
        : located.filter((point) => Number(point.speed) > 0).length,
    },
  ];
}
