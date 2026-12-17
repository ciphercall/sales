export const number = (value) => {
  const n = Number(String(value ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const balance = (row) => number(row.closingBalance);
export const money = (value) =>
  number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
const field = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const vendorColumns = [
  {
    key: "vendor",
    label: "Ledger / Vendor / Code",
    fields: [
      field("ledgerId", "Ledger ID"),
      field(
        "vendorName",
        "Vendor",
        (row) => row.vendorName || row.displayName || row.ledgerName,
      ),
      field(
        "vendorCode",
        "Vendor Code",
        (row) => row.vendorCode || row.ledgerCode,
      ),
    ],
  },
  {
    key: "company",
    label: "Company / Category / Business Type",
    fields: [
      field("companyName", "Company"),
      field(
        "vendorCategory",
        "Category",
        (row) => row.vendorCategory || row.vendorType,
      ),
      field("vendorBusinessType", "Business Type"),
    ],
  },
  ...[
    ["openingBalance", "Opening Balance"],
    ["totalDebit", "Debit"],
    ["totalCredit", "Credit"],
    ["closingBalance", "Closing Balance"],
  ].map(([key, label]) => ({
    key,
    label,
    value: (row) => money(row[key]),
    render: (row) => (
      <div
        className={`text-right tabular-nums ${key === "closingBalance" ? `font-semibold ${balance(row) < 0 ? "text-red-600 dark:text-red-400" : balance(row) > 0 ? "text-green-600 dark:text-green-400" : ""}` : ""}`}
      >
        {money(row[key])}
      </div>
    ),
  })),
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  ...(column.fields
    ? {
        lines: (row) =>
          column.fields.map((item) => `${item.label}: ${item.value(row)}`),
      }
    : {}),
}));
export const vendorSortFields = vendorColumns.flatMap(
  (column) =>
    column.fields || [
      {
        key: column.key,
        label: column.label,
        numeric: true,
        value: (row) => number(row[column.key]),
      },
    ],
);
