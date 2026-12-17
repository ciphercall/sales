const n = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
export const amount = (value) =>
  n(value).toLocaleString("en-US", { maximumFractionDigits: 2 });
export function planTotals(plan) {
  return (plan.zones || []).reduce(
    (total, zone) =>
      Object.fromEntries(
        Object.keys(total).map((key) => [key, total[key] + n(zone[key])]),
      ),
    { targetQty: 0, targetBagQty: 0, targetWeightKg: 0, targetAmount: 0 },
  );
}
const name = (items, id, keys, names, fallback) => {
  const item = (items || []).find((item) =>
    keys.some((key) => String(item[key]) === String(id)),
  );
  return names.map((key) => item?.[key]).find(Boolean) || fallback;
};
const f = (key, label, value = (row) => row[key]) => ({
  key,
  label,
  value: (row) => value(row) ?? "—",
});
export function planColumns(dropdowns) {
  return [
    { key: "status", label: "Status", value: (row) => row.status || "draft" },
    {
      key: "plan",
      label: "ID / Target",
      fields: [
        f("id", "ID"),
        f("targetCode", "Code"),
        f("targetName", "Name"),
        f("company", "Company", (row) =>
          name(
            dropdowns.companies,
            row.companyId,
            ["companyId", "id"],
            ["nameEn", "companyName", "name"],
            `Company #${row.companyId}`,
          ),
        ),
      ],
    },
    {
      key: "people",
      label: "Zones / Employees",
      fields: [
        f(
          "zones",
          "Zones",
          (row) =>
            (row.zones || [])
              .map((zone) =>
                name(
                  dropdowns.zones,
                  zone.zoneId,
                  ["zoneId", "id"],
                  ["zoneName", "name"],
                  `Zone #${zone.zoneId}`,
                ),
              )
              .join(", ") || "—",
        ),
        f(
          "employees",
          "Employees",
          (row) =>
            [
              ...new Set(
                (row.zones || [])
                  .flatMap((zone) => zone.children || [])
                  .map((employee) => employee.employeeId)
                  .filter(Boolean),
              ),
            ]
              .map((id) =>
                name(
                  dropdowns.employees,
                  id,
                  ["employeeId", "id"],
                  ["employeeName", "name"],
                  `Employee #${id}`,
                ),
              )
              .join(", ") || "—",
        ),
      ],
    },
    {
      key: "period",
      label: "Period / Duration",
      fields: [
        f("periodType", "Period"),
        f("year", "Year"),
        f("month", "Month", (row) =>
          row.month
            ? new Date(2000, Number(row.month) - 1, 1).toLocaleString("en-US", {
                month: "long",
              })
            : "—",
        ),
        f("fromDate", "From"),
        f("toDate", "To"),
      ],
    },
    {
      key: "targets",
      label: "Total Target",
      fields: [
        f("qty", "Qty", (row) => amount(planTotals(row).targetQty)),
        f("bags", "Bags", (row) => amount(planTotals(row).targetBagQty)),
        f("weight", "Weight KG", (row) =>
          amount(planTotals(row).targetWeightKg),
        ),
        f("amount", "Amount", (row) => amount(planTotals(row).targetAmount)),
      ],
    },
  ].map((column) => ({
    ...column,
    width: { status: 6, plan: 13, people: 60, period: 11, targets: 10 }[
      column.key
    ],
    fontSize: 7,
    headerFontSize: 7.5,
    paddingHorizontal: 4,
    paddingVertical: 4,
    ...(column.fields
      ? {
          lines: (row) =>
            column.fields.map((field) => `${field.label}: ${field.value(row)}`),
        }
      : {}),
  }));
}
export const planSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  { key: "targetCode", label: "Code", value: (row) => row.targetCode },
  { key: "targetName", label: "Name", value: (row) => row.targetName },
  {
    key: "targetAmount",
    label: "Target Amount",
    numeric: true,
    value: (row) => planTotals(row).targetAmount,
  },
];
