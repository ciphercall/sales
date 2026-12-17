import { sectorLabel } from "@/services/SectorService";
import { date, money, number, text } from "@/pages/bank-ledger/ledgerHelpers";

const field = (key, label, value = (row) => text(row[key])) => ({
  key,
  label,
  value,
});
export const adjustmentQuantity = (row) => number(row.adjQty);
const quantity = (value) =>
  value == null || value === "" ? "—" : money(value);

export const adjustmentColumns = [
  {
    key: "identity",
    label: "Adjustment / Date",
    width: "18%",
    fields: [
      field("id", "ID"),
      field("adjId", "Adj ID"),
      field("date", "Date", (row) => date(row.date)),
    ],
  },
  {
    key: "stock",
    label: "Sector / Product",
    width: "24%",
    fields: [
      field("sector", "Sector", (row) => sectorLabel(row.sector)),
      field("product", "Product", (row) =>
        text(row.product?.shortName || row.product?.productName),
      ),
    ],
  },
  {
    key: "reason",
    label: "Adjustment",
    width: "22%",
    fields: [
      field("adjType", "Type"),
      field("adjCategory", "Category"),
      field("note", "Note"),
    ],
  },
  {
    key: "balance",
    label: "Stock Qty",
    width: "13%",
    fields: [
      field("initialQty", "Initial Qty", (row) => quantity(row.initialQty)),
      field("finalQty", "Final Qty", (row) => quantity(row.finalQty)),
    ],
  },
  field("adjQty", "Adj Qty", (row) => quantity(row.adjQty)),
  {
    key: "authorization",
    label: "Authorization",
    width: "15%",
    fields: [field("crBy", "Created By"), field("appBy", "Approved By")],
  },
];

export const adjustmentSortFields = [
  { ...field("id", "ID"), numeric: true },
  field("adjId", "Adj ID"),
  field("date", "Date", (row) => row.date),
  { ...field("adjQty", "Adj Qty", adjustmentQuantity), numeric: true },
];

export const adjustmentPrintColumns = [
  { ...field("status", "Status"), fixedWidthPercent: 8 },
  ...adjustmentColumns,
].map((column) => ({
  ...column,
  width: column.width || "8%",
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));
