export const bankValue = (value) =>
  value == null || value === "" ? "—" : String(value);
export const bankYes = (value) =>
  value === true ||
  value === 1 ||
  ["yes", "true", "1"].includes(String(value).toLowerCase());
export const bankBalance = (row) =>
  Number.isFinite(Number(row.partyCurrentBalance))
    ? Number(row.partyCurrentBalance)
    : 0;
export const bankMoney = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const bankCompany = (row) =>
  typeof row.company === "string"
    ? row.company
    : row.company?.nameEn || row.company?.name || row.companyName;
export const bankStatus = (row) =>
  typeof row.status === "object" ? row.status?.status : row.status;
const field = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => bankValue(read(row)),
});
export const bankListColumns = [
  {
    key: "status",
    label: "Status",
    width: "7%",
    value: (row) => bankValue(bankStatus(row)),
  },
  {
    key: "company",
    label: "ID / Company",
    width: "12%",
    fields: [field("id", "ID"), field("company", "Company", bankCompany)],
  },
  {
    key: "bank",
    label: "Bank / Account",
    width: "17%",
    fields: [
      field("shortName", "Short Name"),
      field("bankName", "Bank Name"),
      field("accountNo", "Account Number"),
    ],
  },
  {
    key: "account",
    label: "Account Details",
    width: "15%",
    fields: [
      field("bankaAccountType", "Account Type"),
      field("accountHolder", "Account Holder"),
      field("routingNo", "Routing No"),
    ],
  },
  {
    key: "contact",
    label: "Branch / Contact",
    width: "17%",
    fields: [
      field("bankBranch", "Branch"),
      field("contactNo", "Phone"),
      field("bankAddress", "Address"),
    ],
  },
  {
    key: "type",
    label: "Payment Type",
    width: "9%",
    fields: [
      field("isCash", "Is Cash", (row) => (bankYes(row.isCash) ? "Yes" : "No")),
      field("isMobileBanking", "Is Mobile Banking", (row) =>
        bankYes(row.isMobileBanking) ? "Yes" : "No",
      ),
    ],
  },
  {
    key: "balance",
    label: "Balance",
    width: "9%",
    value: (row) => bankMoney(bankBalance(row)),
  },
  {
    key: "authorization",
    label: "Authorization / Note",
    width: "14%",
    fields: [
      field("crBy", "Created By", (row) => row.crByName || row.crBy),
      field("note", "Note"),
    ],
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
          column.fields.map((item) => `${item.label}: ${item.value(row)}`),
      }
    : {}),
}));
export const bankSortFields = bankListColumns.flatMap(
  (column) =>
    column.fields || [
      {
        key: column.key,
        label: column.label,
        value: column.key === "balance" ? bankBalance : column.value,
      },
    ],
);
