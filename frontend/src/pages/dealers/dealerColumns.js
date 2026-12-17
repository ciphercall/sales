export function dealerValue(row, key) {
  const value = row?.[key];
  if (value == null || value === "") return "—";
  if (key === "isDueable")
    return [true, 1, "1", "Yes", "yes"].includes(value) ? "Yes" : "No";
  if (["openingBalance", "chicksOpeningBalance", "dueLimit"].includes(key))
    return Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  if (typeof value === "object")
    return (
      value.zoneName ||
      value.name ||
      [value.checkNumber, value.bankName].filter(Boolean).join(", ") ||
      "—"
    );
  return value;
}
export const dealerColumns = [
  {
    key: "identity",
    label: "Dealer",
    fields: [
      { label: "ID", value: (row) => dealerValue(row, "id") },
      { label: "Dealer Code", value: (row) => dealerValue(row, "dealerCode") },
      { label: "Trade Name", value: (row) => dealerValue(row, "tradeName") },
      {
        label: "Trade Name Bn",
        value: (row) => dealerValue(row, "tradeNameBn"),
      },
      { label: "Group", value: (row) => dealerValue(row, "dealerGroup") },
      { label: "Type", value: (row) => dealerValue(row, "dealerType") },
    ],
  },
  {
    key: "location",
    label: "Location",
    fields: [
      { label: "Zone", value: (row) => dealerValue(row, "zone") },
      { label: "Division", value: (row) => dealerValue(row, "division") },
      { label: "District", value: (row) => dealerValue(row, "district") },
      { label: "Upazila", value: (row) => dealerValue(row, "upazila") },
      { label: "Address", value: (row) => dealerValue(row, "address") },
      { label: "Address Bn", value: (row) => dealerValue(row, "addressBn") },
      {
        label: "Shipping Address",
        value: (row) => dealerValue(row, "shippingAddress"),
      },
    ],
  },
  {
    key: "contact",
    label: "Contact / Sales",
    fields: [
      {
        label: "Contact Person",
        value: (row) => dealerValue(row, "contactPerson"),
      },
      { label: "Phone", value: (row) => dealerValue(row, "phone") },
      {
        label: "Alternate Phone",
        value: (row) => dealerValue(row, "alterPhone"),
      },
      { label: "Email", value: (row) => dealerValue(row, "email") },
      {
        label: "Sales Person",
        value: (row) => dealerValue(row, "employeeName"),
      },
    ],
  },
  {
    key: "credit",
    label: "Balances / Credit",
    fields: [
      {
        label: "Opening Balance",
        value: (row) => dealerValue(row, "openingBalance"),
      },
      {
        label: "Chicks Opening Balance",
        value: (row) => dealerValue(row, "chicksOpeningBalance"),
      },
      { label: "Is Due Able", value: (row) => dealerValue(row, "isDueable") },
      { label: "Due Limit", value: (row) => dealerValue(row, "dueLimit") },
    ],
  },
  {
    key: "reference",
    label: "License / Guarantee",
    fields: [
      {
        label: "Trade License",
        value: (row) => dealerValue(row, "tradeLicenseNo"),
      },
      {
        label: "Reference By",
        value: (row) => dealerValue(row, "referenceBy"),
      },
      { label: "Guarantor", value: (row) => dealerValue(row, "guarantor") },
      {
        label: "Guarantor Person",
        value: (row) => dealerValue(row, "guarantorPerson"),
      },
      {
        label: "Guarantor Check",
        value: (row) => dealerValue(row, "guarantorByCheck"),
      },
    ],
  },
  {
    key: "authorization",
    label: "Authorization",
    fields: [
      { label: "Created By", value: (row) => dealerValue(row, "crBy") },
      { label: "Approved By", value: (row) => dealerValue(row, "appBy") },
    ],
  },
].map((column) => ({
  ...column,
  fields: column.fields.map((field, index) => ({
    ...field,
    key: `${column.key}-${index}`,
  })),
}));
export const dealerSortFields = [
  { key: "id", label: "ID", numeric: true },
  { key: "dealerCode", label: "Dealer Code" },
  { key: "tradeName", label: "Trade Name" },
  { key: "openingBalance", label: "Opening Balance", numeric: true },
];
