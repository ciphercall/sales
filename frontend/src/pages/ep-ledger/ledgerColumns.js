import { sectorLabel } from "@/services/SectorService";
import { date, text, money } from "../bank-ledger/ledgerHelpers";
export { money, text };
const f = (key, label, value = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(value(row)),
});
export const ledgerColumns = [
  {
    key: "transaction",
    label: "ID / Transaction / Date",
    width: "26%",
    fields: [
      f("id", "ID"),
      f("transactionId", "Transaction ID"),
      f("trType", "Transaction Type"),
      f("date", "Date", (row) => date(row.date)),
    ],
  },
  {
    key: "production",
    label: "Sector / Product",
    width: "24%",
    fields: [
      f("sector", "Sector", (row) => sectorLabel(row.sector)),
      f("product", "Product", (row) => row.product?.productName),
    ],
  },
  {
    key: "balance",
    label: "Stock / Authorization",
    width: "35%",
    fields: [
      f("lockQty", "Lock Qty", (row) => money(row.lockQty)),
      f("closingBalance", "Closing Balance", (row) =>
        money(row.closingBalance),
      ),
      f("remarks", "Remarks"),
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
export const ledgerSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  ...ledgerColumns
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
export const ledgerExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...ledgerColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((field) => [field.label, field.value(row)]),
      ["Status", row.status],
    ]),
  );
