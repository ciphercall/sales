export const number = (value) =>
  Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const salesPeople = (row) =>
  (row.salesPersons || [])
    .map((person) =>
      text(person.employeeName)
        .replace(/\s*\(emp-[^)]+\)\s*$/i, "")
        .trim(),
    )
    .join(", ") || "—";
const field = (key, label, value = (row) => number(row[key])) => ({
  key,
  label,
  value,
});
export const reportColumns = [
  {
    key: "dealer",
    label: "Dealer / Sales Person",
    width: "30%",
    fields: [
      field("tradeName", "Dealer", (row) => text(row.tradeName)),
      field("salesPersons", "Sales Person", salesPeople),
    ],
  },
  {
    key: "balances",
    label: "Balance",
    width: "15%",
    fields: [
      field("currentBalance", "Current"),
      field("ledgerRunningBalance", "Ledger", (row) =>
        row.ledgerRunningBalance == null
          ? "—"
          : number(row.ledgerRunningBalance),
      ),
    ],
  },
  {
    key: "sales",
    label: "Sales",
    width: "15%",
    fields: [
      field("totalSaleQty", "Sale Qty (KG)"),
      field("totalSalePcs", "Sale Qty (PCS)"),
      field("totalSaleAmount", "Sale Amount"),
    ],
  },
  {
    key: "received",
    label: "Received",
    width: "25%",
    fields: [
      field("companyWiseReceivedTotal", "PR Total"),
      field(
        "companyWiseReceived",
        "Company Wise Received",
        (row) =>
          (row.companyWiseReceived || [])
            .map(
              (company) => `${company.companyName}: ${number(company.amount)}`,
            )
            .join("; ") || "—",
      ),
    ],
  },
  {
    key: "credit",
    label: "Due",
    width: "15%",
    fields: [field("dueLimit", "Due Limit"), field("dueAmount", "Due Amount")],
  },
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  lines: (row) =>
    column.fields.map((item) => `${item.label}: ${item.value(row)}`),
}));
export const sortFields = [
  { key: "id", label: "SN", value: (row) => row.id, numeric: true },
  ...reportColumns.flatMap((column) =>
    column.fields
      .filter(
        (item) => !["salesPersons", "companyWiseReceived"].includes(item.key),
      )
      .map((item) => ({
        ...item,
        numeric: item.key !== "tradeName",
        value:
          item.key === "tradeName"
            ? item.value
            : (row) => Number(row[item.key] || 0),
      })),
  ),
];
export const totalFields = [
  ["currentBalance", "Current Balance"],
  ["ledgerRunningBalance", "Ledger Balance"],
  ["totalSaleQty", "Sale Qty (KG)"],
  ["totalSalePcs", "Sale Qty (PCS)"],
  ["totalSaleAmount", "Sale Amount"],
  ["companyWiseReceivedTotal", "PR Total"],
  ["dueLimitTotal", "Due Limit"],
  ["dueAmount", "Due Amount"],
];
export const reportTotal = (totals, rows, key) =>
  totals[key] ??
  rows.reduce(
    (sum, row) =>
      sum + Number(row[key === "dueLimitTotal" ? "dueLimit" : key] || 0),
    0,
  );
export const exportRows = (rows) =>
  rows.map((row) =>
    Object.fromEntries(
      reportColumns.flatMap((column) =>
        column.fields.map((item) => [item.label, item.value(row)]),
      ),
    ),
  );
