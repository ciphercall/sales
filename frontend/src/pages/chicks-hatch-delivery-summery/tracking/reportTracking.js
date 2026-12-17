export function vehicleNumberKey(value) {
  const normalized = String(value ?? "")
    .replace(/[০-৯]/g, (digit) => "০১২৩৪৫৬৭৮৯".indexOf(digit))
    .replace(/[–—−]/g, "-")
    .trim();
  return (
    normalized
      .match(/(?:^|\D)(\d{2})\s*-\s*(\d{4})$/)
      ?.slice(1)
      .join("-") || ""
  );
}

export function matchVehicle(vehicles, number) {
  const key = vehicleNumberKey(number);
  const matches = key
    ? vehicles.filter((vehicle) => vehicleNumberKey(vehicle.vehicleNo) === key)
    : [];
  return {
    vehicle: matches.length === 1 ? matches[0] : null,
    ambiguous: matches.length > 1,
  };
}

export function todayDhakaRange(now = new Date()) {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const start = new Date(`${date}T00:00:00+06:00`);
  return {
    date,
    start: start.getTime(),
    end: now.getTime(),
    start_time: start.toISOString().slice(0, 19).replace("T", " "),
    end_time: now.toISOString().slice(0, 19).replace("T", " "),
  };
}
