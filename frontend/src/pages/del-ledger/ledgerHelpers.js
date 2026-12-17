export const salesDetails = (row) =>
  (Array.isArray(row.salesOrderDetails) ? row.salesOrderDetails : [])
    .map(
      (item) =>
        `${item.productName || "—"}: ${item.qty ?? 0} × ${item.salePrice ?? 0} = ${money(Number(item.qty || 0) * Number(item.salePrice || 0))}`,
    )
    .join("; ");
import { money, text, date } from "../bank-ledger/ledgerHelpers";
export {
  money,
  text,
  date,
  prepareLedger,
  openingRow,
} from "../bank-ledger/ledgerHelpers";
const field = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const ledgerColumns = [
  {
    key: "serial",
    label: "SN",
    value: (row) => (row.isBF ? "—" : text(row.serial)),
    width: "5%",
  },
  {
    key: "company",
    label: "Company / Dealer",
    width: "27%",
    fields: [
      field("chartOfHeadId", "ID"),
      field("nameEn", "Company"),
      field("name", "D/B Name"),
      field("salesOrderDetails", "Sales Details", salesDetails),
    ],
  },
  {
    key: "voucher",
    label: "Voucher / Type / Date",
    width: "25%",
    fields: [
      field("voucherNo", "Voucher No"),
      field("voucherType", "Voucher Type"),
      field("voucherDate", "Voucher Date", (row) => date(row.voucherDate)),
    ],
  },
  {
    key: "debit",
    label: "Debit",
    width: "10%",
    value: (row) => money(row.debit),
  },
  {
    key: "credit",
    label: "Credit",
    width: "10%",
    value: (row) => money(row.credit),
  },
  {
    key: "balance",
    label: "Balance",
    width: "10%",
    value: (row) => money(row.balance),
  },
  { key: "note", label: "Note", width: "13%", fields: [field("note", "Note")] },
].map((column) => ({
  ...column,
  fontSize: 7,
  headerFontSize: 7.5,
  ...(column.fields
    ? {
        lines: (row) =>
          row.isBF
            ? column.key === "company"
              ? ["BF"]
              : []
            : column.fields.map((item) => `${item.label}: ${item.value(row)}`),
      }
    : {}),
}));
