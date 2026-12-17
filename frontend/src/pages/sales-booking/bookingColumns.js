import dayjs from "dayjs";
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const date = (value) =>
  value && dayjs(value).isValid() ? dayjs(value).format("DD-MM-YYYY") : "—";
export const bookingAmount = (row) => Number(row.totalAmount || 0);
const field = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const bookingItems = (row) =>
  Array.isArray(row.sales_bookings) ? row.sales_bookings : [];
export const bookingColumns = [
  {
    key: "booking",
    label: "ID / Booking / Dates",
    width: "16%",
    fields: [
      field("id", "ID"),
      field("bookingId", "Booking ID"),
      field(
        "bookingPoint",
        "Booking Point",
        (row) => row.bookingPoint?.name || row.bookingPoint,
      ),
      field("bookingDate", "Booking Date", (row) => date(row.bookingDate)),
      field("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
    ],
  },
  {
    key: "dealer",
    label: "Dealer / Sales Person",
    width: "21%",
    fields: [
      field(
        "dealerName",
        "Dealer",
        (row) => row.dealer?.tradeName || row.dealer?.name,
      ),
      field("dealerCode", "Dealer Code", (row) => row.dealer?.dealerCode),
      field("phone", "Phone", (row) => row.dealer?.phone),
      field("zoneName", "Zone", (row) => row.dealer?.zoneName),
      field("employeeName", "Sales Person"),
    ],
  },
  {
    key: "items",
    label: "Booking Items",
    width: "24%",
    fields: [
      field("products", "Products / Qty / Price", (row) =>
        bookingItems(row)
          .map(
            (item) =>
              `${text(item.product?.productName)}: ${item.bookingQty ?? 0} ${text(item.unit?.name)} × ${money(item.bookingPrice)}${item.noteDetails ? ` (${item.noteDetails})` : ""}`,
          )
          .join("; "),
      ),
    ],
  },
  {
    key: "terms",
    label: "Booking / Advance / Discount",
    width: "17%",
    fields: [
      field("bookingType", "Booking Type"),
      field("isBookingMoney", "Booking Money", (row) =>
        [true, 1, "1", "true", "yes"].includes(
          typeof row.isBookingMoney === "string"
            ? row.isBookingMoney.toLowerCase()
            : row.isBookingMoney,
        )
          ? "Yes"
          : "No",
      ),
      field("advanceAmount", "Advance", (row) => money(row.advanceAmount)),
      field("discount", "Discount"),
      field("discountType", "Discount Type"),
    ],
  },
  {
    key: "notes",
    label: "Note / Authorization",
    width: "13%",
    fields: [
      field("note", "Note"),
      field("crBy", "Created By"),
      field("appBy", "Approved By"),
    ],
  },
  {
    key: "totalAmount",
    label: "Total Amount",
    width: "9%",
    value: (row) => money(bookingAmount(row)),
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
export const bookingPrintColumns = [
  ...bookingColumns,
  {
    key: "status",
    label: "Status",
    width: "7%",
    fontSize: 7,
    headerFontSize: 7.5,
    value: (row) => text(row.status),
  },
];
export const bookingSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  ...bookingColumns
    .flatMap(
      (column) =>
        column.fields || [
          {
            key: column.key,
            label: column.label,
            value: bookingAmount,
            numeric: true,
          },
        ],
    )
    .filter((item) => item.key !== "id"),
];
export const bookingExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...bookingColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((item) => [item.label, item.value(row)]),
      ["Status", row.status],
    ]),
  );
