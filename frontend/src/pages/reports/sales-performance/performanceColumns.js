export const qty = (value) =>
  Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });
export const amt = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const performanceColumns = [
  { key: "serial", label: "SN", width: 3, value: (row) => row.serial || "" },
  { key: "type", label: "Type", width: 5, value: (row) => row.type || "—" },
  { key: "month", label: "Month", width: 12, value: (row) => row.month || "—" },
  ...[
    ["sale_qty", "Sale Qty"],
    ["return_qty", "Return Qty"],
    ["net_qty", "Net Qty"],
    ["production_qty", "Production Qty"],
  ].map(([key, label]) => ({
    key,
    label,
    width: 7,
    value: (row) =>
      `${qty(row[key])}${row.qty_unit ? ` (${row.qty_unit})` : ""}`,
  })),
  ...[
    ["sale_amount", "Sale Amount"],
    ["return_amount", "Return Amount"],
    ["net_amount", "Net Amount"],
    ["payment_amount", "Payment Amount"],
  ].map(([key, label]) => ({
    key,
    label,
    width: 8,
    value: (row) => (row[key] == null ? "—" : amt(row[key])),
  })),
  ...[
    ["qty_change_pct", "Qty Trend %"],
    ["amount_change_pct", "Amount Trend %"],
  ].map(([key, label]) => ({
    key,
    label,
    width: 7,
    value: (row) =>
      row[key] == null ? "—" : `${Number(row[key]).toFixed(2)}%`,
  })),
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7,
  paddingHorizontal: 3,
  paddingVertical: 4,
}));
export const performancePrintRows = (rows, totals) => [
  ...rows.map((row, index) => ({ ...row, serial: index + 1 })),
  ...(totals ? [{ ...totals, type: "TOTAL", month: "" }] : []),
];
