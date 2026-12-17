import dayjs from "dayjs";
import { paymentModeMapping } from "@/util/data";
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const amount = (row) => {
  const n = Number(String(row.amount ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "—";
export const statusCode = (row) =>
  typeof row.status === "object" ? row.status?.status : row.status;
export const statusLabel = (row) =>
  ({ 0: "Pending", 1: "Approved", 2: "Rejected", 3: "Authorized" })[
    statusCode(row)
  ] || "Unknown";
const name = (item, key) =>
  typeof item === "object" && item !== null ? item[key] : item;
const f = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export function receiver(row) {
  const party =
    row.paidType === "Vendor"
      ? row.vendor
      : row.paidType === "Employee"
        ? row.employee
        : row.dealer;
  if (!party || typeof party !== "object")
    return typeof row.dealer === "string" ? row.dealer : "";
  return [
    party?.legalName || party?.vendorName || party?.tradeName || party?.name,
    party?.vendorCode || party?.dealerCode || party?.code,
  ]
    .filter(Boolean)
    .join(" · ");
}
export const payableColumns = [
  { key: "status", label: "Status", value: statusLabel },
  {
    key: "voucher",
    label: "ID / Voucher",
    fields: [
      f("id", "ID"),
      f("voucherNo", "Voucher No"),
      f("paidDate", "Paid Date", (row) => date(row.paidDate)),
    ],
  },
  {
    key: "image",
    label: "Image",
    value: (row) => (row.trImage?.imageUrl ? "Attached" : "No Image"),
    render: (row) =>
      row.trImage?.imageUrl ? (
        <a href={row.trImage.imageUrl} target="_blank" rel="noreferrer">
          <img
            src={row.trImage.imageUrl}
            alt={row.trImage.image || "Payment Payable"}
            className="h-12 w-12 rounded border border-slate-300 object-cover"
            loading="lazy"
          />
        </a>
      ) : (
        <span className="text-xs text-slate-400">No Image</span>
      ),
  },
  {
    key: "party",
    label: "Company / Receiver",
    fields: [
      f("company", "Company", (row) => name(row.company, "nameEn")),
      f("paidType", "Paid Type"),
      f("receiver", "Receiver", receiver),
    ],
  },
  {
    key: "transaction",
    label: "Payment Details",
    fields: [
      f("bank", "Bank", (row) =>
        typeof row.bank === "string"
          ? row.bank
          : [row.bank?.bankName, row.bank?.accountNo]
              .filter(Boolean)
              .join(" · "),
      ),
      f(
        "paymentMode",
        "Payment Mode",
        (row) => paymentModeMapping[row.paymentMode] || row.paymentMode,
      ),
      f("pFor", "Payment For", (row) => name(row.pFor, "name")),
      f("invoiceType", "Invoice Type"),
    ],
  },
  {
    key: "reference",
    label: "Payment References",
    fields: [
      f("trxId", "Transaction No"),
      f("ref", "Reference"),
      f("checkNo", "Cheque No"),
      f("checkDate", "Cheque Date", (row) => date(row.checkDate)),
    ],
  },
  { key: "note", label: "Note", fields: [f("note", "Note")] },
  { key: "amount", label: "Amount", value: (row) => money(amount(row)) },
  {
    key: "authorization",
    label: "Authorization",
    fields: [
      f("createdBy", "Created By"),
      f("appBy", "Approved By"),
      f("authBy", "Authorized By"),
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
          column.fields.map((field) => `${field.label}: ${field.value(row)}`),
      }
    : {}),
}));
export const payableSortFields = payableColumns.flatMap(
  (column) =>
    column.fields || [
      {
        key: column.key,
        label: column.label,
        value: column.key === "amount" ? amount : column.value,
      },
    ],
);
