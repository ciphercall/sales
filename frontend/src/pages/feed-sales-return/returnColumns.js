import { date, money, number, text } from "../bank-ledger/ledgerHelpers.js";

const field = (key, label, value = (row) => text(row[key])) => ({
  key,
  label,
  value,
});
const items = (row) => row.sales_return_details || [];
const product = (item) => text(item.product?.productName);
const amount = (value) => (value == null || value === "" ? "—" : money(value));
export const returnAmount = (row) => number(row.totalReturnAmount);

export const returnItemFields = [
  field("product", "Product", product),
  field("unit", "Unit", (item) => text(item.unit?.name)),
  field("tradePrice", "Trade Price", (item) => amount(item.tradePrice)),
  field("salePrice", "Sale Price", (item) => amount(item.salePrice)),
  field(
    "soldQty",
    "Sold Qty",
    (item) => `${text(item.bagQty)} bag (${text(item.qty)})`,
  ),
  field(
    "returnedQty",
    "Returned Qty",
    (item) => `${text(item.rBagQty)} bag (${text(item.rQty)})`,
  ),
  field("note", "Note"),
];

export const returnColumns = [
  {
    key: "identity",
    label: "Return / Dates",
    width: "19%",
    fields: [
      field("id", "ID"),
      field("saleReturnId", "Return ID"),
      field("returnDate", "Return Date", (row) => date(row.returnDate)),
      field("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
    ],
  },
  {
    key: "order",
    label: "Feed Order / Dealer",
    width: "25%",
    fields: [
      field("feed", "Feed Order", (row) => text(row.feed?.feedId)),
      field("dealer", "Dealer", (row) =>
        text(
          [
            row.dealer?.tradeName,
            row.dealer?.dealerCode && `(${row.dealer.dealerCode})`,
          ]
            .filter(Boolean)
            .join(" "),
        ),
      ),
    ],
  },
  {
    key: "return",
    label: "Return Details",
    width: "19%",
    fields: [
      field("items", "Items", (row) => {
        const products = items(row);
        return (
          [
            ...products
              .slice(0, 2)
              .map(
                (item) =>
                  `${product(item)} · ${text(item.rBagQty)} bag (${text(item.rQty)} ${text(item.unit?.name)})`,
              ),
            ...(products.length > 2 ? [`+${products.length - 2} more`] : []),
          ].join("; ") || "—"
        );
      }),
      field("returnPurpose", "Purpose"),
      field("discount", "Discount Recovered"),
      field("isLabourBill", "Labour Bill"),
    ],
  },
  {
    ...field("totalReturnAmount", "Total Return Amount", (row) =>
      amount(row.totalReturnAmount),
    ),
    width: "12%",
  },
  {
    key: "authorization",
    label: "Note / Authorization",
    width: "17%",
    fields: [
      field("note", "Note"),
      field("crBy", "Created By"),
      field("appBy", "Approved By"),
    ],
  },
];

export const returnSortFields = [
  { ...field("id", "ID"), numeric: true },
  field("saleReturnId", "Return ID"),
  field("returnDate", "Return Date", (row) => row.returnDate),
  {
    ...field("totalReturnAmount", "Total Return Amount", returnAmount),
    numeric: true,
  },
];

export const returnPrintColumns = [
  { ...field("status", "Status"), width: "8%", fixedWidthPercent: 8 },
  ...returnColumns.map((column) =>
    column.key === "return"
      ? {
          ...column,
          fields: column.fields.filter((item) => item.key !== "items"),
        }
      : column,
  ),
].map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));

export const returnPrintDetails = [
  {
    key: "returnItems",
    label: "Returned Products",
    showHeading: false,
    rows: items,
    columns: returnItemFields.map((column) => ({
      ...column,
      weight: column.key === "product" ? 2 : 1,
      paddingHorizontal: 4,
      paddingVertical: 3,
    })),
  },
];
