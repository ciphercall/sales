import dayjs from "dayjs";

export const transferQuantity = (row) =>
  (row.details || []).reduce((total, item) => total + Number(item.qty || 0), 0);

export function storeLabel(store) {
  if (typeof store === "string") return store || "—";
  if (!store?.name) return "—";
  return store.description
    ? `${store.name} (${store.description})`
    : store.name;
}

export const transferColumns = [
  {
    key: "identity",
    label: "Transfer / Date",
    fields: [
      { key: "id", label: "ID", value: (r) => r.id },
      { key: "trId", label: "Transfer ID", value: (r) => r.trId || "—" },
      {
        key: "date",
        label: "Date",
        value: (r) => (r.date ? dayjs(r.date).format("DD-MM-YYYY") : "—"),
      },
    ],
  },
  {
    key: "route",
    label: "Transfer",
    fields: [
      {
        key: "head",
        label: "Head / Type",
        value: (r) => `${r.transferHead || "—"} / ${r.trType || "—"}`,
      },
      { key: "from", label: "From", value: (r) => storeLabel(r.fromStore) },
      { key: "to", label: "To", value: (r) => storeLabel(r.tStore) },
    ],
  },
  {
    key: "details",
    label: "Products / Quantity",
    fields: [
      {
        key: "items",
        label: "Items",
        value: (r) =>
          (r.details || [])
            .map(
              (d) =>
                `${d.product?.shortName || d.product?.productName || "Item"}: ${d.qty || 0} ${d.product?.unitName || ""}`,
            )
            .join(", ") || "—",
      },
      {
        key: "transport",
        label: "Transport / Driver",
        value: (r) =>
          `${r.transportType || "—"} · ${r.vehicleNo || "—"} · ${r.driverName || "—"} · ${r.mobile || "—"}`,
      },
    ],
  },
  {
    key: "authorization",
    label: "Note / Authorization",
    fields: [
      { key: "note", label: "Note", value: (r) => r.note || "—" },
      { key: "created", label: "Created By", value: (r) => r.crBy || "—" },
      { key: "approved", label: "Approved By", value: (r) => r.appBy || "—" },
    ],
  },
  {
    key: "quantity",
    label: "Quantity",
    value: (r) => transferQuantity(r).toLocaleString(),
  },
];
export const transferSortFields = [
  { key: "id", label: "ID", numeric: true, value: (r) => r.id },
  { key: "trId", label: "Transfer ID", value: (r) => r.trId },
  { key: "date", label: "Date", value: (r) => r.date },
  {
    key: "quantity",
    label: "Quantity",
    numeric: true,
    value: (r) => transferQuantity(r),
  },
];

export const transferExport = (rows) =>
  rows.map((row) =>
    Object.fromEntries([
      ...transferColumns.flatMap((column) =>
        (column.fields || [column]).map((field) => [
          field.label,
          field.value(row),
        ]),
      ),
      ["Status", row.status],
    ]),
  );
