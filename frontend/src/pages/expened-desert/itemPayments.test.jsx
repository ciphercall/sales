import { expect, it } from "vitest";
import {
  buildExpenditureFormData,
  emptyItem,
  emptyVoucher,
  normalizeVoucher,
} from "./ExpenedDesertForm";

it("keeps each expense item's employee and payment details separate", () => {
  const payload = buildExpenditureFormData({
    ...emptyVoucher(),
    paymentType: "Cash",
    items: [
      {
        ...emptyItem(),
        employeeId: 125,
        payment_method: "cash",
        payment_head_id: 1197,
      },
      {
        ...emptyItem(),
        employeeId: 29,
        payment_method: "employee suspense",
        payment_head_id: 2136,
      },
    ],
  });
  expect(payload.get("paymentType")).toBe("Cash");
  expect(payload.get("items[0][employeeId]")).toBe("125");
  expect(payload.get("items[0][payment_method]")).toBe("cash");
  expect(payload.get("items[0][payment_head_id]")).toBe("1197");
  expect(payload.get("items[1][employeeId]")).toBe("29");
  expect(payload.get("items[1][payment_head_id]")).toBe("2136");
});

it("preserves item payment fields when editing a saved voucher", () => {
  const voucher = normalizeVoucher({
    items: [
      {
        employeeId: 125,
        payment_method: "online banking",
        payment_head_id: 1197,
      },
    ],
  });
  expect(voucher.items[0]).toMatchObject({
    employeeId: 125,
    payment_method: "online banking",
    payment_head_id: 1197,
  });
  expect(
    normalizeVoucher({ items: [{ employeeId: 29 }] }).items[0],
  ).toMatchObject({ payment_method: "", payment_head_id: "" });
});
