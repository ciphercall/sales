import dayjs from "dayjs";

const text = (value) => value ?? "—";
const storeName = (store) =>
  typeof store === "string" ? store : store?.name || "—";
const productName = (item) =>
  item.product?.productName || item.product?.shortName || "—";

export const receiveQuantity = (row) =>
  (row.details || []).reduce(
    (total, item) => total + Number(item.rQty || 0),
    0,
  );

export const itemFields = [
  { key: "product", label: "Product", value: productName },
  { key: "trQty", label: "Transfer Qty", value: (item) => text(item.trQty) },
  { key: "rQty", label: "Received Qty", value: (item) => text(item.rQty) },
  {
    key: "deviationQty",
    label: "Deviation Qty",
    value: (item) => text(item.deviationQty),
  },
  { key: "batchNo", label: "Batch No", value: (item) => text(item.batchNo) },
  { key: "note", label: "Note", value: (item) => text(item.note) },
];

export const quantityFields = ["trQty", "rQty", "deviationQty"];
const quantityFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatItemTotal = (items, key) =>
  quantityFormat.format(
    items.reduce((sum, item) => sum + Number(item[key] || 0), 0),
  );

export const receivePrintDetails = [
  {
    key: "receiveItems",
    label: "Egg Receive Details",
    showHeading: false,
    rows: (row) => row.details || [],
    footerValue: (items, key) =>
      key === "product"
        ? "Total"
        : quantityFields.includes(key)
          ? formatItemTotal(items, key)
          : "",
    columns: itemFields.map((field, index) => ({
      ...field,
      weight: [30, 14, 14, 14, 12, 16][index],
      paddingHorizontal: 4,
      paddingVertical: 3,
    })),
  },
];

export const receiveColumns = [
  {
    key: "identity",
    width: "16%",
    label: "Receive / Date",
    fields: [
      { key: "id", label: "ID", value: (row) => row.id },
      { key: "recId", label: "Receive ID", value: (row) => text(row.recId) },
      {
        key: "date",
        label: "Date",
        value: (row) => (row.date ? dayjs(row.date).format("DD-MM-YYYY") : "—"),
      },
    ],
  },
  {
    key: "route",
    width: "21%",
    label: "Transfer / Store",
    fields: [
      {
        key: "transfer",
        label: "Transfer",
        value: (row) => {
          const transfer = row.eggTransfers;
          if (!transfer) return "—";
          return (
            [
              transfer.trId,
              transfer.fromStore?.name,
              transfer.fromStore?.salesPointName,
            ]
              .filter(Boolean)
              .join(" ") || "—"
          );
        },
      },
      {
        key: "from",
        label: "Transfer From",
        value: (row) => storeName(row.transferFrom),
      },
      { key: "head", label: "Receive Head", value: (row) => text(row.recHead) },
      {
        key: "store",
        label: "Receive Store",
        value: (row) => storeName(row.recStore),
      },
    ],
  },
  {
    key: "handling",
    width: "16%",
    label: "Challan / Remarks",
    fields: [
      {
        key: "challan",
        label: "Challan No",
        value: (row) => text(row.chalanNo),
      },
      { key: "unload", label: "Unload By", value: (row) => text(row.unLoadBy) },
      { key: "remarks", label: "Remarks", value: (row) => text(row.remarks) },
    ],
  },
  {
    key: "products",
    width: "16%",
    label: "Products / Authorization",
    fields: [
      {
        key: "items",
        label: "Items",
        value: (row) =>
          (row.details || [])
            .map((item) => `${productName(item)}: ${text(item.rQty)}`)
            .join(", ") || "—",
      },
      { key: "created", label: "Created By", value: (row) => text(row.crBy) },
      {
        key: "approved",
        label: "Approved By",
        value: (row) => text(row.appBy),
      },
    ],
  },
  {
    key: "quantity",
    width: "10%",
    label: "Received Qty",
    value: (row) => receiveQuantity(row).toLocaleString(),
  },
];

const authorizationColumn = receiveColumns.find(
  (column) => column.key === "products",
);

export const receiveTableColumns = [
  ...receiveColumns
    .filter((column) => column !== authorizationColumn)
    .flatMap((column) =>
      column.key === "route"
        ? [
            {
              ...column,
              label: "Transfer",
              fields: column.fields.filter((field) => field.key !== "store"),
            },
            {
              key: "receiveStore",
              label: "Receive Store",
              width: "13%",
              value: (row) => storeName(row.recStore),
              render: (row) => storeName(row.recStore),
            },
          ]
        : [column],
    ),
  {
    ...authorizationColumn,
    label: "Authorization",
    fields: authorizationColumn.fields.filter((field) => field.key !== "items"),
  },
];

export const receivePrintColumns = [
  {
    key: "status",
    label: "Status",
    width: "8%",
    fixedWidthPercent: 8,
    value: (row) => row.status,
  },
  ...receiveTableColumns,
].map((column) => ({
  ...column,
  fontSize: 8,
  headerFontSize: 8,
  paddingHorizontal: 4,
  paddingVertical: 4,
}));

export const receiveSortFields = [
  { key: "id", label: "ID", numeric: true, value: (row) => row.id },
  { key: "recId", label: "Receive ID", value: (row) => row.recId },
  { key: "date", label: "Date", value: (row) => row.date },
  {
    key: "quantity",
    label: "Received Qty",
    numeric: true,
    value: receiveQuantity,
  },
];

export const receiveExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...receiveColumns.flatMap((column) =>
        (column.fields || [column]).map((field) => [
          field.label,
          field.value(row),
        ]),
      ),
      ["Status", row.status],
    ]),
  );
