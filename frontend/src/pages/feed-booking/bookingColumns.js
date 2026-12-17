import { date, money, number, text } from "../bank-ledger/ledgerHelpers.js";

const field = (key, label, value = (row) => text(row[key])) => ({
  key,
  label,
  value,
});
const amount = (value) => (value == null || value === "" ? "—" : money(value));
const bookingItems = (row) => row.feed_bookings || [];
const productName = (row) => text(row.product?.productName);
const dealerName = (row) => {
  const dealer = row.dealer;
  if (!dealer) return "—";
  return (
    [
      dealer.dealerCode && `(${dealer.dealerCode})`,
      dealer.tradeName,
      dealer.phone,
      dealer.zoneName,
    ]
      .filter(Boolean)
      .join(" ") || "—"
  );
};

export const bookingAmount = (row) => number(row.totalAmount);

export const bookingItemFields = [
  field("product", "Product", productName),
  field("unit", "Unit", (row) => text(row.unit?.name)),
  field("bagQty", "Bag Qty"),
  field("bookingQty", "Booking Qty"),
  field("bookingPrice", "Booking Price", (row) => amount(row.bookingPrice)),
  field("noteDetails", "Note"),
];

export const bookingColumns = [
  {
    key: "identity",
    label: "Booking / Dates",
    width: "21%",
    fields: [
      field("id", "ID"),
      field("bookingId", "Booking ID"),
      field("bookingPoint", "Booking Point", (row) =>
        text(row.bookingPoint?.name),
      ),
      field("bookingDate", "Booking Date", (row) => date(row.bookingDate)),
      field("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
    ],
  },
  {
    key: "dealer",
    label: "Dealer / Booking",
    width: "23%",
    fields: [
      field("dealer", "Dealer", dealerName),
      field("employeeName", "Sales Person"),
      field("bookingType", "Booking Type"),
      field("isBookingMoney", "Booking Money", (row) =>
        ["true", "yes", "1"].includes(String(row.isBookingMoney).toLowerCase())
          ? "Yes"
          : "No",
      ),
    ],
  },
  {
    key: "amounts",
    label: "Advance / Discount",
    width: "20%",
    fields: [
      field("advanceAmount", "Advance Amount", (row) =>
        amount(row.advanceAmount),
      ),
      field("discount", "Discount"),
    ],
  },
  {
    ...field("totalAmount", "Total Amount", (row) => amount(row.totalAmount)),
    width: "10%",
  },
  {
    key: "authorization",
    label: "Note / Authorization",
    width: "18%",
    fields: [
      field("note", "Note"),
      field("crBy", "Created By"),
      field("appBy", "Approved By"),
    ],
  },
];

export const bookingSortFields = [
  { ...field("id", "ID"), numeric: true },
  field("bookingId", "Booking ID"),
  field("bookingDate", "Booking Date", (row) => row.bookingDate),
  { ...field("totalAmount", "Total Amount", bookingAmount), numeric: true },
];

export const bookingPrintColumns = [
  { ...field("status", "Status"), fixedWidthPercent: 8, width: "8%" },
  ...bookingColumns,
].map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));

export const bookingPrintDetails = [
  {
    key: "bookingItems",
    label: "Feed Booking Details",
    showHeading: false,
    rows: bookingItems,
    columns: bookingItemFields.map((field, index) => ({
      ...field,
      weight: [30, 12, 12, 14, 14, 18][index],
      paddingVertical: 3,
      paddingHorizontal: 4,
    })),
  },
];
