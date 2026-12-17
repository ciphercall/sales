export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
const names = (items, key) =>
  Array.isArray(items)
    ? items
        .map((item) => item?.[key])
        .filter(Boolean)
        .join(", ")
    : items;
export const zoneStatus = (row) => {
  const value =
    typeof row.status === "object" ? row.status?.status : row.status;
  return value == null || value === ""
    ? "—"
    : { 0: "Pending", 1: "Approved", 2: "Rejected" }[value] || String(value);
};
const f = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const zoneColumns = [
  { key: "status", label: "Status", value: zoneStatus },
  {
    key: "zone",
    label: "ID / Zone",
    fields: [f("id", "ID"), f("zoneName", "Zone Name")],
  },
  {
    key: "district",
    label: "Districts",
    fields: [
      f("districts", "Districts", (row) => names(row.districts, "name")),
    ],
  },
  {
    key: "people",
    label: "Sales Persons",
    fields: [
      f("employees", "Sales Persons", (row) =>
        names(row.employees, "employeeName"),
      ),
    ],
  },
  {
    key: "incharge",
    label: "InCharge / Note",
    fields: [f("zonalInCharge", "Zonal InCharge"), f("note", "Note")],
  },
].map((column) => ({
  ...column,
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
export const zoneSortFields = zoneColumns.flatMap(
  (column) =>
    column.fields || [
      { key: column.key, label: column.label, value: column.value },
    ],
);
