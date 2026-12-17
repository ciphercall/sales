import dayjs from "dayjs";
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const number = (value) => {
  const n = Number(String(value ?? 0).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};
export const amount = (row) => number(row.netAmount);
export const money = (value) =>
  number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "—";
export const status = (row) => String(row.status || "draft").toLowerCase();
const f = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const voucherColumns = [
  { key: "status", label: "Status", value: status },
  {
    key: "voucher",
    label: "ID / Voucher / Date",
    fields: [
      f("id", "ID"),
      f("voucherNo", "Voucher"),
      f("voucherDate", "Voucher Date", (row) => date(row.voucherDate)),
      f("invoiceNo", "Invoice No"),
      f("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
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
            alt={row.voucherNo || "Expenditure"}
            loading="lazy"
            className="h-12 w-12 rounded border border-slate-300 object-cover"
          />
        </a>
      ) : (
        <span className="text-xs text-slate-400">No Image</span>
      ),
  },
  {
    key: "company",
    label: "Company / Sector / Party",
    fields: [
      f(
        "companyName",
        "Company",
        (row) =>
          row.companyName ||
          row.company?.nameEn ||
          (row.companyId ? `Company #${row.companyId}` : ""),
      ),
      f(
        "sectorName",
        "Sector",
        (row) =>
          row.sectorName || (row.sectorId ? `Sector #${row.sectorId}` : ""),
      ),
      f("partyType", "Party Type"),
      f(
        "partyName",
        "Party",
        (row) => row.partyName || (row.partyId ? `Party #${row.partyId}` : ""),
      ),
      f("dealerCode", "Dealer Code"),
    ],
  },
  {
    key: "payment",
    label: "Payment / Purpose",
    fields: [
      f("paymentType", "Payment Type"),
      f("purpose", "Purpose"),
      f("remarks", "Remarks"),
    ],
  },
  {
    key: "amounts",
    label: "Gross / Discount / VAT / Tax",
    fields: [
      f("grossAmount", "Gross", (row) => money(row.grossAmount)),
      f("discountAmount", "Discount", (row) => money(row.discountAmount)),
      f("vatAmount", "VAT (+)", (row) => money(row.vatAmount)),
      f("taxAmount", "Tax (−)", (row) => money(row.taxAmount)),
    ],
  },
  {
    key: "netAmount",
    label: "Net Amount",
    value: (row) => money(row.netAmount),
  },
  {
    key: "authorization",
    label: "Authorization",
    fields: [
      f(
        "createdByName",
        "Created By",
        (row) => row.createdByName || row.createdBy,
      ),
      f(
        "approvedByName",
        "Approved By",
        (row) => row.approvedByName || row.approvedBy,
      ),
      f("approvedAt", "Approved At"),
      f("transactionId", "Transaction ID"),
      f("created_at", "Created At"),
      f("updated_at", "Updated At"),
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
export const voucherSortFields = voucherColumns.flatMap(
  (column) =>
    column.fields || [
      {
        key: column.key,
        label: column.label,
        value: column.key === "netAmount" ? amount : column.value,
      },
    ],
);
