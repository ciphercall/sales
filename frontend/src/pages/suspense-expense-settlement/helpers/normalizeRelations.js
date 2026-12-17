// A single related record may be returned as an object instead of an array.
const records = (value) => {
  if (Array.isArray(value))
    return value.filter((item) => item && typeof item === "object");
  return value && typeof value === "object" && Object.keys(value).length
    ? [value]
    : [];
};

export const normalizeSettlementRelations = (row) => ({
  ...row,
  suspense: records(row.suspenseDetails ?? row.suspense).map((item) => ({
    ...item,
    advance_amount:
      item.amount ?? item.approved_amount ?? item.advance_amount ?? 0,
  })),
  expense: records(row.expenses ?? row.expense).map((item) => ({
    ...item,
    date: item.voucherDate ?? item.date,
    voucher_number: item.voucherNo ?? item.voucher_number,
    amount: item.netAmount ?? item.amount ?? 0,
    payment_method: item.paymentType ?? item.payment_method,
    note: item.remarks ?? item.purpose ?? item.note,
  })),
  fuel_details: [],
});
