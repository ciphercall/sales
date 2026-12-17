import { expect, it } from "vitest";
import { mapItemToRow } from "./from/SettlementExp";

it("uses the voucher net after discount, independently of item net amounts", () => {
  const raw = {
    id: 3,
    voucherNo: "EXP26110003",
    voucherDate: "1973-09-08",
    paymentType: "Cash",
    netAmount: 507,
    grossAmount: 540,
    discountAmount: 28,
    vatAmount: 95,
    taxAmount: 100,
    remarks: "Voucher note",
    items: [{ ledgerId: 2139, qty: 27, rate: 20, netAmount: 535 }],
  };
  const row = mapItemToRow(raw);
  expect(row).toMatchObject({
    amount: 507,
    paymentMethod: "Cash",
    expenseHead: 2139,
    voucherNumber: "EXP26110003",
    date: "1973-09-08",
    note: "Voucher note",
  });
  expect(row.items[0].netAmount).toBe(535);
  expect(raw.items[0].netAmount).toBe(535);
});

it("preserves zero voucher totals and reads canonical payment head IDs", () => {
  expect(
    mapItemToRow({ netAmount: 0, amount: 500, paymentHeadId: 34 }),
  ).toMatchObject({ amount: 0, paymentHead_id: 34 });
});
