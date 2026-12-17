import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
const canReadItems = () =>
  new AuthorizationService().canShow(permissions.salesOrder.salesDetails);
import { sectorLabel } from "@/services/SectorService";
import { money, text, date } from "../sales-booking/bookingColumns";
export { money, text };
export const returnTotal = (row) =>
  (row.egg_returns || []).reduce(
    (sum, item) => sum + Number(item.return_amount || 0),
    0,
  );
export const orderTotal = (row) =>
  Number(row.totalAmount || 0) - returnTotal(row);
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
export const itemText = (row) =>
  !canReadItems()
    ? "—"
    : (row.sales_details || [])
        .map(
          (item) =>
            `${text(item.product?.productName)}: ${item.qty ?? 0} ${text(item.unit?.name)} × ${money(item.salePrice)} (DP: ${money(item.dailyPrice?.currentPrice)})`,
        )
        .join("; ");
export const orderColumns = [
  group(
    "order",
    "ID / Order / Dates",
    [
      f("id", "ID"),
      f("saleId", "Sale ID"),
      f("sector", "Sales Point", (row) =>
        typeof row.sector === "object" ? sectorLabel(row.sector) : row.sector,
      ),
      f("invoiceDate", "Invoice Date", (row) => date(row.invoiceDate)),
      f("dueDate", "Due Date", (row) => date(row.dueDate)),
    ],
    "15%",
  ),
  group(
    "dealer",
    "Dealer / Sales Person",
    [
      f(
        "dealerName",
        "Dealer",
        (row) => row.dealer?.tradeName || row.dealer?.name,
      ),
      f("dealerCode", "Dealer Code", (row) => row.dealer?.dealerCode),
      f("employeeName", "Sales Person"),
      f(
        "booking",
        "Booking",
        (row) => row.booking?.bookingId || row.booking?.name,
      ),
    ],
    "15%",
  ),
  group(
    "items",
    "Sales / Returns",
    [
      f("salesDetails", "Products / Qty / Price", itemText),
      f("returns", "Returns", (row) =>
        !canReadItems()
          ? "—"
          : (row.egg_returns || [])
              .map(
                (item) =>
                  `${text(item.product?.productName)}: ${item.return_qty ?? 0} × ${money(item.sale_price)} = ${money(item.return_amount)}`,
              )
              .join("; "),
      ),
    ],
    "20%",
  ),
  group(
    "payment",
    "Payment / Discount",
    [
      f("dueAmount", "Due Amount", (row) => money(row.dueAmount)),
      f("returnAmount", "Return Amount", (row) => money(returnTotal(row))),
      f("netDue", "Due after Returns", (row) =>
        money(Number(row.dueAmount || 0) - returnTotal(row)),
      ),
      f("paymentStatus", "Payment Status"),
      f(
        "discount",
        "Discount",
        (row) =>
          `${row.discount ?? 0}${row.discountType === "Discount" ? "%" : row.discountType === "Flat Discount" ? " (Flat)" : ""}`,
      ),
      f("fDiscount", "Flat Discount"),
      f("vat", "VAT (%)"),
    ],
    "14%",
  ),
  group(
    "transport",
    "Type / Transport / Cost",
    [
      f("saleType", "Sale Type"),
      f("transportType", "Transport Type"),
      f("transportCost", "Transport Cost", (row) => money(row.transportCost)),
      f("othersCost", "Other Cost", (row) =>
        typeof row.othersCost === "object"
          ? `${text(row.othersCost?.othersName)} ${money(row.othersCost?.othersMoney)}`
          : row.othersCost,
      ),
      f("depotCost", "Depot Cost", (row) => money(row.depotCost)),
      f("driver", "Driver", (row) =>
        typeof row.outTransportInfo === "object"
          ? [
              row.outTransportInfo?.driverName,
              row.outTransportInfo?.driverPhone,
              row.outTransportInfo?.driverPlace,
            ]
              .filter(Boolean)
              .join(", ")
          : row.outTransportInfo,
      ),
    ],
    "15%",
  ),
  group(
    "notes",
    "Address / Note / Authorization",
    [
      f("billingAddress", "Billing"),
      f("deliveryAddress", "Delivery"),
      f("note", "Note"),
      f("pOverRideBy", "Check Person"),
      f("crBy", "Created By"),
      f("appBy", "Approved By"),
    ],
    "14%",
  ),
  {
    key: "totalAmount",
    label: "Net Total",
    width: "7%",
    fontSize: 7,
    value: (row) => money(orderTotal(row)),
  },
];
export const orderSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  ...orderColumns
    .flatMap(
      (column) =>
        column.fields || [
          {
            key: column.key,
            label: column.label,
            value: orderTotal,
            numeric: true,
          },
        ],
    )
    .filter((item) => item.key !== "id"),
];
export const orderExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...orderColumns
        .flatMap(
          (column) =>
            column.fields || [{ label: column.label, value: column.value }],
        )
        .map((item) => [item.label, item.value(row)]),
      ["Gross Total", money(row.totalAmount)],
      ["Status", row.status],
    ]),
  );
