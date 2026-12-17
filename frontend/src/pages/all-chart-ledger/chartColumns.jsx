import { text, number, money, date } from "@/pages/bank-ledger/ledgerHelpers";
export const salesLines = (row) =>
  (row.salesOrderDetails || []).map(
    (item) =>
      `${text(item.productName)} - ${text(item.qty)} × ${money(item.salePrice)} = ${money(number(item.qty) * number(item.salePrice))}`,
  );
const column = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => (row.isBF ? (key === "name" ? "BF" : "—") : text(read(row))),
});
export const chartColumns = [
  column("serial", "SN"),
  {
    key: "party",
    label: "ID / Company / D/B Name",
    fields: [
      column("chartOfHeadId", "ID"),
      column("companyname", "Company"),
      column("name", "D/B Name"),
    ],
  },
  {
    key: "voucher",
    label: "Voucher / Type / Date",
    fields: [
      column("voucherNo", "Voucher No"),
      column("voucherType", "Voucher Type"),
      column("voucherDate", "Voucher Date", (row) => date(row.voucherDate)),
    ],
  },
  {
    key: "salesOrderDetails",
    label: "Sales Details",
    lines: (row) => (row.isBF ? [] : salesLines(row)),
    render: (row) => (
      <div className="min-w-[180px] space-y-1">
        {salesLines(row).length
          ? salesLines(row).map((line, index) => <p key={index}>{line}</p>)
          : "—"}
      </div>
    ),
  },
  ...["debit", "credit", "balance"].map((key) => ({
    key,
    label: key[0].toUpperCase() + key.slice(1),
    value: (row) => money(row[key]),
  })),
  column("note", "Note"),
].map((item) => ({
  ...item,
  fontSize: 7,
  headerFontSize: 7.5,
  paddingHorizontal: 4,
  paddingVertical: 4,
  ...(item.fields
    ? {
        lines: (row) =>
          row.isBF
            ? item.key === "party"
              ? ["BF"]
              : []
            : item.fields.map((field) => `${field.label}: ${field.value(row)}`),
      }
    : {}),
}));
