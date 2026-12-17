export const number = (value) =>
  Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });
const text = (value) => (value == null || value === "" ? "—" : String(value));
export const bagToTon = (value) => (Number(value || 0) * 50) / 1000;
const field = (key, label, read = (row) => row[key], numeric = true) => ({
  key,
  label,
  read,
  numeric,
  value: (row) => (numeric ? number(read(row)) : text(read(row))),
});
export const commissionColumns = [
  {
    key: "dealer",
    label: "Dealer / Load Point",
    width: "30%",
    fields: [
      field("tradeName", "Dealer", undefined, false),
      field("dealerCode", "Dealer Code", undefined, false),
      field("phone", "Contact", undefined, false),
      field("loadPoint", "Load Point", undefined, false),
      field(
        "salesPersons",
        "Sales Person",
        (row) =>
          (row.salesPersons || [])
            .map((person) =>
              String(person.employeeName || "")
                .replace(/\s*\(emp-[^)]+\)\s*$/i, "")
                .trim(),
            )
            .join(", "),
        false,
      ),
    ],
  },
  {
    key: "balances",
    label: "Balance",
    width: "13%",
    fields: [
      field("currentBalance", "Current"),
      {
        ...field("ledgerRunningBalance", "Ledger"),
        value: (row) =>
          row.ledgerRunningBalance == null
            ? "—"
            : number(row.ledgerRunningBalance),
      },
    ],
  },
  {
    key: "quantity",
    label: "Quantity / Commission",
    width: "13%",
    fields: [
      field("qtyTon", "Qty (Ton)", (row) => bagToTon(row.totalSaleQtyBag)),
      field("totalSaleQtyBag", "Qty (Bag)"),
      field("commissionTotal", "Commission"),
    ],
  },
  {
    key: "targets",
    label: "Targets",
    width: "10%",
    fields: [
      field("monthlyTargetQuantity", "MT"),
      field("yearlyTargetQuantity", "YT"),
      field(
        "remaining",
        "Remaining",
        (row) =>
          bagToTon(row.totalSaleQtyBag) - Number(row.yearlyTargetQuantity || 0),
      ),
    ],
  },
  {
    key: "sales",
    label: "Sales / Payment",
    width: "13%",
    fields: [
      field("totalSaleAmount", "Sale Amount"),
      field("companyWiseReceivedTotal", "Payment"),
    ],
  },
  {
    key: "due",
    label: "Due",
    width: "13%",
    fields: [field("dueLimit", "Due Limit"), field("dueAmount", "Due Amount")],
  },
  {
    key: "incentives",
    label: "IC / PC / Sale Details",
    width: "8%",
    fields: [field("incentiveCashBack", "IC"), field("productCount", "PC")],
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
export const commissionSortFields = [
  { key: "id", label: "SN", value: (row) => row.id, numeric: true },
  ...commissionColumns.flatMap((column) =>
    column.fields
      .filter((item) => item.key !== "salesPersons")
      .map((item) => ({ ...item, value: item.read })),
  ),
];
export const commissionTotals = (totals, rows) => {
  const keys = [
    "currentBalance",
    "ledgerRunningBalance",
    "totalSaleQtyBag",
    "commissionTotal",
    "monthlyTargetQuantity",
    "yearlyTargetQuantity",
    "totalSaleAmount",
    "companyWiseReceivedTotal",
    "dueAmount",
    "incentiveCashBack",
    "productCount",
  ];
  return {
    ...Object.fromEntries(
      keys.map((key) => [
        key,
        totals[key] ??
          (key === "ledgerRunningBalance" &&
          !rows.some((row) => row[key] != null)
            ? null
            : rows.reduce((sum, row) => sum + Number(row[key] || 0), 0)),
      ]),
    ),
    dueLimit:
      totals.dueLimitTotal ??
      rows.reduce(
        (sum, row) => sum + Number(row.dueLimit ?? row.due_limit ?? 0),
        0,
      ),
  };
};
export const commissionExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries(
      commissionColumns.flatMap((column) =>
        column.fields.map((item) => [item.label, item.value(row)]),
      ),
    ),
  );
