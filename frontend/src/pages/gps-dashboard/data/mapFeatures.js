import { validPoint } from "./tracking";

export function orderedHistory(points) {
  return points
    .filter(
      (point) =>
        validPoint(point) && Number.isFinite(Date.parse(point.recordedAt)),
    )
    .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
}

export function parseCoordinates(value) {
  const parts = value.trim().split(/\s*,\s*/);
  if (
    parts.length !== 2 ||
    parts.some((part) => !part || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(part))
  )
    return null;
  const point = { latitude: Number(parts[0]), longitude: Number(parts[1]) };
  return validPoint(point) ? point : null;
}

export function googleMapsLink(point, mode = "location") {
  if (!validPoint(point)) return null;
  const location = `${point.latitude},${point.longitude}`;
  if (mode === "directions")
    return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination: location, travelmode: "driving" })}`;
  if (mode === "streetview")
    return `https://www.google.com/maps/@?${new URLSearchParams({ api: "1", map_action: "pano", viewpoint: location })}`;
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: location })}`;
}

export function routeGeoJson(points, vehicleNo = "") {
  const ordered = orderedHistory(points);
  // Separate days with gaps rather than inventing an unrecorded connecting trip.
  const segments = [];
  for (const point of ordered) {
    const day = new Date(point.recordedAt).toISOString().slice(0, 10);
    const previous = segments.at(-1);
    if (!previous || previous.day !== day) segments.push({ day, points: [] });
    segments.at(-1).points.push(point);
  }
  return {
    type: "FeatureCollection",
    features: segments.map((segment) => ({
      type: "Feature",
      properties: {
        vehicleNo,
        date: segment.day,
        timestamps: segment.points.map((point) => point.recordedAt),
      },
      geometry:
        segment.points.length > 1
          ? {
              type: "LineString",
              coordinates: segment.points.map((point) => [
                point.longitude,
                point.latitude,
              ]),
            }
          : {
              type: "Point",
              coordinates: [
                segment.points[0].longitude,
                segment.points[0].latitude,
              ],
            },
    })),
  };
}
