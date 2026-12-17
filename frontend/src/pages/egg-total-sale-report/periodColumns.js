import { date, text } from "../bank-ledger/ledgerHelpers";
const f2 = (value) => Number(value || 0).toFixed(2);
const field = (key, label, numeric = false) => ({
  key,
  label,
  value: (row) => (numeric ? f2(row[key]) : text(row[key])),
});
export const periodColumns = [
  {
    key: "period",
    label: "Period / Product",
    width: "28%",
    fields: [
      field("periodLabel", "Date / Period"),
      field("productname", "Product"),
    ],
  },
  {
    key: "sales",
    label: "Sales",
    width: "26%",
    fields: [
      field("qty", "Qty", true),
      field("avgPrice", "Avg Price", true),
      field("amount", "Amount", true),
    ],
  },
  {
    key: "returns",
    label: "Returns / Net Qty",
    width: "26%",
    fields: [
      field("returnQty", "Return Qty", true),
      field("returnAmount", "Return Amount", true),
      field("netQty", "Net Qty", true),
    ],
  },
  {
    key: "netAmount",
    label: "Net Amount",
    width: "20%",
    value: (row) => f2(row.netAmount),
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  paddingVertical: 4,
  ...(column.fields
    ? {
        lines: (row) =>
          column.fields.map((item) => `${item.label}: ${item.value(row)}`),
      }
    : {}),
}));
export const periodSortFields = [
  {
    key: "id",
    label: "Period",
    value: (row) => row.periodKey || row.periodLabel,
  },
  ...periodColumns.flatMap(
    (column) =>
      column.fields || [
        {
          key: column.key,
          label: column.label,
          value: (row) => row.netAmount,
          numeric: true,
        },
      ],
  ),
];
export const periodExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries(
      periodColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((item) => [item.label, item.value(row)]),
    ),
  );
export const detailColumns = [
  ["salespointname", "Sales Point"],
  ["dealername", "Dealer"],
  ["productname", "Product"],
  ["batchNo", "Unit Batch No"],
  ["invoice_date", "Invoice Date"],
  ["spname", "Sales Person"],
  ["unitName", "Unit"],
  ["total_qty", "Qty"],
  ["salePrice", "Sale Price"],
  ["total_amount", "Amount"],
  ["return_qty", "Return Qty"],
  ["return_amount", "Return Amount"],
].map(([key, label], index) => ({
  key,
  label,
  fontSize: 6.5,
  headerFontSize: 6.5,
  weight: [9, 18, 22, 7, 8, 18, 4, 6, 6, 8, 7, 8][index],
  paddingHorizontal: 3,
  paddingVertical: 3,
  value: (row) =>
    key === "invoice_date"
      ? date(row[key])
      : key === "spname"
        ? text(row.spname || row.employeeName)
        : index >= 7
          ? f2(row[key])
          : text(row[key]),
}));
