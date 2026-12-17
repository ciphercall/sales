import { dateValue, money, text } from "@/pages/daily-price/priceColumns";
const field = (key, label, read = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(read(row)),
});
export const historyColumns = [
  {
    key: "product",
    label: "ID / Product",
    fields: [
      field("id", "ID"),
      field("productName", "Product", (row) => row.product?.productName),
      field("categoryName", "Category", (row) => row.category?.name),
    ],
  },
  {
    key: "date",
    label: "Date / Time",
    fields: [
      field("date", "Date", (row) => dateValue(row.date)),
      field("time", "Time"),
    ],
  },
  {
    key: "availableQty",
    label: "Available Qty",
    value: (row) => text(row.availableQty),
    render: (row) => text(row.availableQty),
  },
  {
    key: "price",
    label: "Old Price",
    value: (row) => money(row.price),
    render: (row) => money(row.price),
  },
  {
    key: "newPrice",
    label: "Current Price",
    value: (row) => money(row.newPrice),
    render: (row) => money(row.newPrice),
  },
  {
    key: "crBy",
    label: "Created By",
    value: (row) => text(row.crBy),
    render: (row) => text(row.crBy),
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
export const historySortFields = [
  { key: "id", label: "ID", numeric: true },
  {
    key: "product",
    label: "Product",
    value: (row) => row.product?.productName,
  },
  { key: "date", label: "Date", value: (row) => row.date },
  {
    key: "price",
    label: "Old Price",
    numeric: true,
    value: (row) => row.price,
  },
  {
    key: "newPrice",
    label: "Current Price",
    numeric: true,
    value: (row) => row.newPrice,
  },
];
