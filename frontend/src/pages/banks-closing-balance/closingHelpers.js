export const number = (value) => {
  const n = Number(String(value ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const balance = (row) => number(row.current_balance);
export const money = (value) =>
  number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const totals = (rows) =>
  rows.reduce(
    (sum, row) => {
      const value = balance(row);
      return {
        positive: sum.positive + Math.max(value, 0),
        due: sum.due + Math.max(-value, 0),
        net: sum.net + value,
      };
    },
    { positive: 0, due: 0, net: 0 },
  );
const f = (key, label) => ({ key, label, value: (row) => text(row[key]) });
export const closingDetailColumns = [
  {
    key: "company",
    label: "ID / Company",
    fields: [f("bankListId", "Bank ID"), f("companyNameEn", "Company")],
  },
  {
    key: "account",
    label: "Bank / Account",
    fields: [
      f("shortName", "Bank"),
      f("accountNo", "Account Number"),
      f("bankaAccountType", "Account Type"),
    ],
  },
  {
    key: "balance",
    label: "Current Balance",
    value: (row) => money(balance(row)),
  },
].map((column) => ({
  ...column,
  ...(column.fields
    ? {
        lines: (row) =>
          column.fields.map((field) => `${field.label}: ${field.value(row)}`),
      }
    : {}),
}));
export const closingColumns = [
  f("bankListId", "Bank ID"),
  f("shortName", "Bank"),
  f("companyNameEn", "Company"),
  f("accountNo", "Account Number"),
  f("bankaAccountType", "Account Type"),
  {
    key: "balance",
    label: "Current Balance",
    value: (row) => money(balance(row)),
  },
].map((column) => ({
  ...column,
  ...(column.key !== "balance" ? { render: (row) => column.value(row) } : {}),
}));
const printWidths = ["5%", "25%", "23%", "18%", "14%", "15%"];
export const closingPrintColumns = closingColumns.map((column, index) => ({
  ...column,
  width: printWidths[index],
  fontSize: 8,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 3,
  singleLine: true,
}));
export const closingSortFields = closingColumns.map((column) => ({
  key: column.key,
  label: column.label,
  value: column.key === "balance" ? balance : column.value,
}));
