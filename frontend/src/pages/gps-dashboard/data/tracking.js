// Tracking adapter contract: vehicle { vehicleId, vehicleNo, location },
// location/history point { latitude, longitude, recordedAt (ISO timestamp) }.
// Map provider responses to this shape when the tracking API is supplied.
export function validPoint(point) {
  return (
    point != null &&
    typeof point.latitude === "number" &&
    typeof point.longitude === "number" &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.latitude) <= 90 &&
    Math.abs(point.longitude) <= 180
  );
}

export function routeDistanceKm(points) {
  const earthRadiusKm = 6371;
  return points.slice(1).reduce((total, point, index) => {
    const previous = points[index];
    const lat1 = (previous.latitude * Math.PI) / 180;
    const lat2 = (point.latitude * Math.PI) / 180;
    const dLat = ((point.latitude - previous.latitude) * Math.PI) / 180;
    const dLon = ((point.longitude - previous.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return (
      total + earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    );
  }, 0);
}

export function filterHistory(points, start, end) {
  if (!start || !end || start > end) return [];
  const from = new Date(
    start.includes("T") ? `${start}Z` : `${start}T00:00:00`,
  ).getTime();
  const to = new Date(
    end.includes("T") ? `${end}Z` : `${end}T23:59:59.999`,
  ).getTime();
  return points
    .filter((point) => {
      const time = new Date(point.recordedAt).getTime();
      return validPoint(point) && time >= from && time <= to;
    })
    .sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt));
}

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function createDemoTracking() {
  const routes = [
    [
      [23.7806, 90.407],
      [23.782, 90.409],
      [23.785, 90.412],
      [23.789, 90.415],
      [23.793, 90.418],
      [23.798, 90.421],
    ],
    [
      [23.75, 90.39],
      [23.753, 90.393],
      [23.756, 90.396],
      [23.759, 90.399],
      [23.762, 90.402],
    ],
  ];
  return routes.map((route, index) => {
    const history = route.map(([latitude, longitude], i) => {
      const time = new Date();
      time.setHours(8, i * 10, 0, 0);
      return { latitude, longitude, recordedAt: time.toISOString() };
    });
    return {
      vehicleId: `demo-${index}`,
      vehicleNo: `Demo vehicle ${index + 1}`,
      location: history.at(-1),
      history,
    };
  });
}

// Keep day boundaries consistent with the UTC date filters sent to Finder.
export function routeDays(points, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  const days = [];
  for (const point of points
    .filter(
      (point) =>
        validPoint(point) && Number.isFinite(Date.parse(point.recordedAt)),
    )
    .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt))) {
    const date = new Date(point.recordedAt).toISOString().slice(0, 10);
    let day = days.at(-1);
    if (day?.date !== date) {
      const previous = day?.points.at(-1);
      const consecutive =
        day &&
        Date.parse(`${date}T00:00:00Z`) -
          Date.parse(`${day.date}T00:00:00Z`) ===
          86400000;
      day = {
        date,
        label:
          date === today ? "Today" : date === yesterdayKey ? "Yesterday" : date,
        points: previous && consecutive ? [previous] : [],
        divider: previous ? point : null,
      };
      days.push(day);
    }
    day.points.push(point);
  }
  return days;
}
