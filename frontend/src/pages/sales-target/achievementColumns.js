export const number = (value) =>
  Number.isFinite(Number(value)) ? Number(value) : 0;
export const format = (value, digits = 4) =>
  number(value).toLocaleString("en-US", { maximumFractionDigits: digits });
export function achievementRows(report) {
  let serial = 0;
  return (report?.zones || []).flatMap((zone, zoneIndex) =>
    (zone.employees || []).map((employee, index) => ({
      ...employee,
      id: `${zoneIndex}-${employee.targetLineId ?? employee.employeeId ?? index}`,
      serial: ++serial,
      month:
        report.plan?.month && report.plan?.year
          ? new Date(report.plan.year, report.plan.month - 1, 1).toLocaleString(
              "en-US",
              { month: "long", year: "numeric" },
            )
          : "—",
      zoneName: zone.zoneName || `Zone #${zone.zoneId}`,
      zoneTarget: zone.savedZoneTargetTon,
      zone,
      lastInZone: index === zone.employees.length - 1,
    })),
  );
}
export const achievementColumns = [
  { key: "serial", label: "SL", width: 3, value: (row) => row.serial ?? "" },
  { key: "month", label: "Month", width: 8, value: (row) => row.month || "—" },
  {
    key: "zoneName",
    label: "Zone",
    width: 7,
    value: (row) => row.zoneName || "—",
  },
  {
    key: "employeeName",
    label: "Employee",
    width: 16,
    value: (row) => row.employeeName || `Employee #${row.employeeId}`,
  },
  {
    key: "designationName",
    label: "Designation",
    width: 10,
    value: (row) => row.designationName || "—",
  },
  ...[
    ["targetTon", "Target Ton"],
    ["zoneTarget", "Zone Target"],
    ["soldBagQty", "Sold Bag"],
    ["returnBagQty", "Return Bag"],
    ["achievementBagQty", "Achievement Bag"],
    ["achievementTon", "Achievement Ton"],
    ["achievementPercent", "Achievement %"],
    ["honorarium", "Honorarium"],
  ].map(([key, label]) => ({
    key,
    label,
    width: 7,
    value: (row) =>
      format(
        row[key],
        key === "honorarium" || key === "achievementPercent" ? 2 : 4,
      ) + (key === "achievementPercent" ? "%" : ""),
  })),
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7,
  paddingHorizontal: 3,
  paddingVertical: 4,
}));
export function totalRow(zone) {
  return {
    ...zone.totals,
    serial: "",
    month: "",
    zoneName: zone.zoneName,
    employeeName: `${zone.zoneName || "Zone"} Total`,
    designationName: "",
    zoneTarget: zone.savedZoneTargetTon,
  };
}
export function achievementPrintRows(report) {
  const rows = achievementRows(report);
  const result = rows.flatMap((row) =>
    row.lastInZone ? [row, totalRow(row.zone)] : [row],
  );
  for (const zone of report?.zones || [])
    if (!zone.employees?.length) result.push(totalRow(zone));
  if (report?.zones?.length)
    result.push({
      ...report.grandTotal,
      serial: "",
      month: "",
      zoneName: "",
      employeeName: "Grand Total",
      designationName: "",
      zoneTarget: report.grandTotal?.targetTon,
    });
  return result;
}
