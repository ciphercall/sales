import { sectorLabel } from "@/services/SectorService";
import { date, text, money } from "../bank-ledger/ledgerHelpers";
export { money, text };
const f = (key, label, value = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(value(row)),
});
export const productionColumns = [
  {
    key: "production",
    label: "ID / Production / Date",
    width: "26%",
    fields: [
      f("id", "ID"),
      f("productionId", "Production ID"),
      f("date", "Date", (row) => date(row.date)),
    ],
  },
  {
    key: "farm",
    label: "Product / Sector / Flock",
    width: "32%",
    fields: [
      f("product", "Product", (row) => row.product?.productName),
      f("sector", "Sector", (row) => sectorLabel(row.sector)),
      f("flock", "Flock", (row) => row.flock?.flockName),
      f("flockTotal", "Flock Total"),
    ],
  },
  {
    key: "notes",
    label: "Note / Authorization",
    width: "27%",
    fields: [
      f("note", "Note"),
      f("crBy", "Created By"),
      f("appBy", "Approved By"),
    ],
  },
  {
    key: "qty",
    label: "Quantity",
    width: "15%",
    value: (row) => money(row.qty),
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  paddingVertical: 4,
  ...(column.fields
    ? {
        lines: (row) =>
          column.fields.map((field) => `${field.label}: ${field.value(row)}`),
      }
    : {}),
}));
export const productionSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  ...productionColumns
    .flatMap(
      (column) =>
        column.fields || [
          {
            key: column.key,
            label: column.label,
            numeric: true,
            value: (row) => row.qty,
          },
        ],
    )
    .filter((field) => field.key !== "id"),
];
export const productionExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...productionColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((field) => [field.label, field.value(row)]),
      ["Status", row.status],
    ]),
  );
