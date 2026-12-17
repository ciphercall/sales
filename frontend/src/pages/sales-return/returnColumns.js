import { money, text, date } from "../sales-booking/bookingColumns";
export { money, text };
export const returnItems = (row) =>
  Array.isArray(row.sales_return_details) ? row.sales_return_details : [];
export const returnAmount = (row) => Number(row.totalReturnAmount || 0);
const f = (key, label, value = (row) => row[key]) => ({
  key,
  label,
  value: (row) => text(value(row)),
});
const group = (key, label, fields, width) => ({
  key,
  label,
  fields,
  width,
  fontSize: 7,
  headerFontSize: 7.5,
  lines: (row) => fields.map((item) => `${item.label}: ${item.value(row)}`),
});
export const returnColumns = [
  group(
    "return",
    "ID / Return / Dates",
    [
      f("id", "ID"),
      f("saleReturnId", "Return ID"),
      f("returnDate", "Return Date", (row) => date(row.returnDate)),
      f("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
    ],
    "17%",
  ),
  group(
    "dealer",
    "Sales Order / Dealer",
    [
      f("saleId", "Sales Order", (row) => row.sale?.saleId || row.sale?.name),
      f(
        "dealerName",
        "Dealer",
        (row) =>
          row.dealer?.tradeName || row.dealer?.name || row.sale?.tradeName,
      ),
      f(
        "dealerCode",
        "Dealer Code",
        (row) => row.dealer?.dealerCode || row.sale?.dealerCode,
      ),
      f("phone", "Phone", (row) => row.dealer?.phone || row.sale?.phone),
      f(
        "zoneName",
        "Zone",
        (row) => row.dealer?.zoneName || row.sale?.zoneName,
      ),
    ],
    "21%",
  ),
  group(
    "items",
    "Return Items",
    [
      f("products", "Products / Quantities / Prices", (row) =>
        returnItems(row)
          .map(
            (item) =>
              `${text(item.product?.productName)} (${text(item.unit?.name)}): Sold ${item.qty ?? 0}, Returned ${item.rQty ?? 0}; Trade ${money(item.tradePrice)}, Sale ${money(item.salePrice)}, Total ${money(Number(item.rQty || 0) * Number(item.salePrice || 0))}${item.note ? `; Note: ${item.note}` : ""}`,
          )
          .join("; "),
      ),
    ],
    "27%",
  ),
  group(
    "notes",
    "Purpose / Discount / Authorization",
    [
      f("returnPurpose", "Return Purpose"),
      f("discount", "Discount (Received)", (row) => money(row.discount)),
      f("note", "Note"),
      f("crBy", "Created By"),
      f("appBy", "Approved By"),
    ],
    "23%",
  ),
  {
    key: "totalReturnAmount",
    label: "Total Return Amount",
    width: "12%",
    fontSize: 7,
    value: (row) => money(returnAmount(row)),
  },
];
export const returnSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  ...returnColumns
    .flatMap(
      (column) =>
        column.fields || [
          {
            key: column.key,
            label: column.label,
            value: returnAmount,
            numeric: true,
          },
        ],
    )
    .filter((item) => item.key !== "id"),
];
export const returnExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...returnColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((item) => [item.label, item.value(row)]),
      ["Status", row.status],
    ]),
  );
