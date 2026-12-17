import { sectorLabel } from "@/services/SectorService";
import { date, money, number, text } from "../bank-ledger/ledgerHelpers.js";

const field = (key, label, value = (row) => text(row[key])) => ({
  key,
  label,
  value,
});
export const salesPoint = (row) => sectorLabel(row.sector);
export const dealerName = (row) => {
  const dealer = row.dealer;
  if (!dealer) return "—";
  return (
    [
      dealer.tradeName,
      dealer.dealerCode && `(${dealer.dealerCode})`,
      dealer.zoneName || dealer.zone?.zoneName,
    ]
      .filter(Boolean)
      .join(" ") || "—"
  );
};
export const driverInfo = (row) => {
  const driver = row.outTransportInfo;
  return typeof driver === "string"
    ? driver
    : [driver?.driverName, driver?.driverPhone, driver?.driverPlace]
        .filter(Boolean)
        .join(", ");
};
const returns = (row) => row.feed_returns || [];
const returnAmount = (row) =>
  returns(row).reduce(
    (sum, item) => sum + number(item.return_amount ?? item.returnAmount),
    0,
  );
export const orderAmount = (row) => number(row.totalAmount) - returnAmount(row);
const amountAfterReturns = (row, amount) => {
  const total = returnAmount(row);
  return total
    ? `${money(amount)} − ${money(total)} = ${money(number(amount) - total)}`
    : money(amount);
};
const itemProduct = (row) => text(row.product?.productName);
const orderFields = [
  field("product", "Product", itemProduct),
  field("unit", "Unit", (row) => text(row.unit?.name)),
  field("bagQty", "Bag Qty"),
  field("qty", "Quantity"),
  field("salePrice", "Sale Price", (row) => money(row.salePrice)),
  field("unitBatchNo", "Batch No"),
];
const returnFields = [
  field("product", "Product", itemProduct),
  field("bagQty", "Returned Bags", (row) =>
    text(row.return_bag_qty ?? row.returnBagQty),
  ),
  field("salePrice", "Sale Price", (row) =>
    money(row.sale_price ?? row.salePrice),
  ),
  field("returnAmount", "Return Amount", (row) =>
    money(row.return_amount ?? row.returnAmount),
  ),
];

export const orderPrintDetails = [
  {
    key: "sales",
    label: "Sales Details",
    rows: (row) => row.feed_details || [],
    columns: orderFields,
  },
  { key: "returns", label: "Returns", rows: returns, columns: returnFields },
].map((table) => ({
  ...table,
  columns: table.columns.map((column) => ({
    ...column,
    weight: column.key === "product" ? 2 : 1,
    paddingHorizontal: 4,
    paddingVertical: 3,
  })),
}));

export const orderColumns = [
  {
    key: "identity",
    label: "Order / Dates",
    width: "15%",
    fields: [
      field("id", "ID"),
      field("feedId", "Feed ID"),
      field("sector", "Sales Point", salesPoint),
      field("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
      field("dueDate", "Due Date", (row) => date(row.dueDate)),
    ],
  },
  {
    key: "dealer",
    label: "Dealer / Payment",
    width: "15%",
    fields: [
      field("dealer", "Dealer", dealerName),
      field("employeeName", "Sales Person"),
      field("paymentStatus", "Payment Status"),
      field("dueAmount", "Due Amount", (row) =>
        amountAfterReturns(row, row.dueAmount),
      ),
    ],
  },
  {
    key: "sale",
    label: "Sale / Costs",
    width: "16%",
    fields: [
      field("saleType", "Sale Type"),
      field("transportType", "Transport Type"),
      field("discount", "Discount", (row) =>
        row.discount == null
          ? "—"
          : `${row.discount}${row.discountType === "Discount" ? "%" : row.discountType === "Flat Discount" ? " (F)" : ""}`,
      ),
      field("fDiscount", "Flat Discount"),
      field("vat", "VAT (%)"),
      field("transportCost", "Transport Cost"),
      field("depotCost", "Depot Cost"),
      field("othersCost", "Other Cost", (row) =>
        text(
          typeof row.othersCost === "object"
            ? [row.othersCost?.othersName, row.othersCost?.othersMoney]
                .filter((value) => value != null && value !== "")
                .join(" ")
            : row.othersCost,
        ),
      ),
    ],
  },
  {
    key: "delivery",
    label: "Delivery",
    width: "20%",
    fields: [
      field("driver", "Driver", (row) => text(driverInfo(row))),
      field("billingAddress", "Billing Address"),
      field("deliveryAddress", "Delivery Address"),
      field("loadBy", "Load By", (row) =>
        text(
          [row.labInfo?.labourName, row.labInfo?.name]
            .filter(Boolean)
            .join(" - "),
        ),
      ),
      field("transportBy", "Transport By"),
    ],
  },
  {
    ...field("totalAmount", "Total Amount", (row) =>
      amountAfterReturns(row, row.totalAmount),
    ),
    width: "13%",
  },
  {
    key: "authorization",
    label: "Note / Authorization",
    width: "13%",
    fields: [
      field("note", "Note"),
      field("pOverRideBy", "Check Person"),
      field("crBy", "Created By"),
      field("appBy", "Approved By"),
    ],
  },
];

const salesSummaryColumn = {
  key: "salesSummary",
  label: "Sales Details",
  fields: [
    field("salesItems", "Items", (row) => {
      const items = row.feed_details || [];
      const visible = items
        .slice(0, 2)
        .map(
          (item) =>
            `${itemProduct(item)} · ${text(item.bagQty)} bag (${text(item.qty)} ${text(item.unit?.name)})`,
        );
      if (items.length > 2) visible.push(`+${items.length - 2} more`);
      return visible.join("; ") || "—";
    }),
  ],
};

const expandedFields = new Set([
  "dueDate",
  "employeeName",
  "note",
  "pOverRideBy",
]);

const expandedGroups = new Set(["sale", "delivery"]);

const compactOrderColumns = orderColumns
  .filter((column) => !expandedGroups.has(column.key))
  .map((column) =>
    column.fields
      ? {
          ...column,
          label:
            column.key === "authorization" ? "Authorization" : column.label,
          fields: column.fields.filter((item) => !expandedFields.has(item.key)),
        }
      : column,
  );

export const expandedOrderGroups = [
  ...orderColumns.filter((column) => expandedGroups.has(column.key)),
  {
    key: "other",
    label: "Other Order Details",
    fields: orderColumns.flatMap((column) =>
      (column.fields || []).filter((item) => expandedFields.has(item.key)),
    ),
  },
];

export const orderTableColumns = [
  ...compactOrderColumns.slice(0, 2),
  ...expandedOrderGroups,
  ...compactOrderColumns.slice(2),
];
export const orderTableColumnsWithSales = [
  ...orderTableColumns.slice(0, 2),
  salesSummaryColumn,
  ...orderTableColumns.slice(2),
];

export const orderSortFields = [
  { ...field("id", "ID"), numeric: true },
  field("feedId", "Feed ID"),
  field("invoiceDate", "Invoice Date", (row) => row.invoiceDate),
  { ...field("totalAmount", "Total Amount", orderAmount), numeric: true },
];

export const orderPrintColumns = [
  { ...field("status", "Status"), width: "8%", fixedWidthPercent: 8 },
  ...orderColumns,
].map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
