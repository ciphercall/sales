import { number, money, text } from "../bank-ledger/ledgerHelpers";
export { money, text };
export const balance = (row) => number(row.current_balance);
const f = (key, label) => ({ key, label, value: (row) => text(row[key]) });
export const balanceColumns = [
  {
    key: "dealer",
    label: "Dealer / Code",
    width: "38%",
    fields: [
      f("dealerId", "Dealer ID"),
      f("tradeName", "Trade Name"),
      f("dealerCode", "Dealer Code"),
    ],
  },
  {
    key: "classification",
    label: "Type / Zone / Group",
    width: "32%",
    fields: [
      f("dealerType", "Dealer Type"),
      f("zoneName", "Zone"),
      f("dealerGroup", "Dealer Group"),
      f("chartOfHeadId", "Chart of Head ID"),
    ],
  },
  {
    key: "current_balance",
    label: "Current Balance",
    width: "30%",
    value: (row) => money(balance(row)),
  },
].map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8.5,
  ...(column.fields
    ? {
        lines: (row) =>
          column.fields.map((item) => `${item.label}: ${item.value(row)}`),
      }
    : {}),
}));
export const balanceTableColumns = balanceColumns.flatMap((column) =>
  column.fields
    ? column.fields.map((item) => ({
        ...item,
        render: item.value,
        fontSize: 8,
        headerFontSize: 8.5,
      }))
    : [column],
);

export const sortFields = [
  {
    key: "id",
    label: "Dealer ID",
    numeric: true,
    value: (row) => row.dealerId,
  },
  ...balanceColumns
    .flatMap(
      (column) =>
        column.fields || [
          {
            key: column.key,
            label: column.label,
            value: balance,
            numeric: true,
          },
        ],
    )
    .filter((item) => item.key !== "dealerId"),
];
export const balanceExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries(
      balanceColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((item) => [item.label, item.value(row)]),
    ),
  );
export const filterBalances = (rows, mode) =>
  rows.filter((row) =>
    mode === "zero"
      ? balance(row) === 0
      : mode === "positive"
        ? balance(row) > 0
        : mode === "negative"
          ? balance(row) < 0
          : true,
  );
export const balanceTotals = (rows) =>
  rows.reduce(
    (totals, row) => {
      const value = balance(row);
      totals.positive += Math.max(value, 0);
      totals.due += Math.max(-value, 0);
      totals.net += value;
      return totals;
    },
    { positive: 0, due: 0, net: 0 },
  );
