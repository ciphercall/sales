import dayjs from "dayjs";
export const dateValue = (value) => {
  const date = Array.isArray(value) ? value[0] : value;
  return date && dayjs(date).isValid() ? dayjs(date).format("YYYY-MM-DD") : "";
};
export const text = (value) =>
  value == null || value === "" ? "—" : String(value);
export const money = (value) =>
  value == null || value === ""
    ? "—"
    : Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
const field = (key, label, value = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(value(row)),
});
export const priceColumns = [
  { key: "status", label: "Status", value: (row) => text(row.status) },
  {
    key: "product",
    label: "ID / Product",
    fields: [
      field("id", "ID"),
      field("productName", "Product", (row) => row.product?.productName),
      field("basePrice", "Base Price", (row) => money(row.product?.basePrice)),
      field("category", "Category", (row) => row.category?.name),
    ],
  },
  {
    key: "date",
    label: "Date",
    value: (row) => dateValue(row.date) || "—",
    render: (row) => dateValue(row.date) || "—",
  },
  {
    key: "availableQty",
    label: "Available Qty",
    value: (row) => text(row.availableQty),
    render: (row) => text(row.availableQty),
  },
  {
    key: "oldPrice",
    label: "Old Price",
    value: (row) => money(row.oldPrice),
    render: (row) => money(row.oldPrice),
  },
  {
    key: "currentPrice",
    label: "Current Price",
    value: (row) => money(row.currentPrice),
    render: (row) => money(row.currentPrice),
  },
  {
    key: "note",
    label: "Note / Authorization",
    fields: [
      field("note", "Note"),
      field("crBy", "Created By"),
      field("appBy", "Approved By"),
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
export const priceSortFields = [
  field("id", "ID"),
  field("product", "Product", (row) => row.product?.productName),
  field("date", "Date"),
  { ...field("currentPrice", "Current Price"), numeric: true },
];
