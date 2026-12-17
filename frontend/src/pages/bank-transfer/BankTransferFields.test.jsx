import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import BankTransferFields from "./BankTransferFields";

afterEach(cleanup);
const fields = {
  btrId: "BTR001",
  transactionDate: "2026-11-23",
  banklists: [
    { value: 1, label: "Source" },
    { value: 2, label: "Destination" },
  ],
  bankIdFrom: 1,
  bankIdTo: 2,
  bankToOptions: [{ value: 2, label: "Destination" }],
  fromBankBalance: 500,
  toBankBalance: 100,
  trPurpose: "Salary",
  modeOfTransfer: "Cash",
  transferType: "Salary Transfer",
  note: "Transfer note",
  chequeNo: "CH01",
  chequeDate: "2026-11-24",
  transactionId: "TX01",
  amount: 200,
};
it("keeps create's cash fields and Add action", () => {
  const onAdd = vi.fn();
  const setAmount = vi.fn();
  render(
    <BankTransferFields {...fields} onAdd={onAdd} setAmount={setAmount} />,
  );
  expect(screen.queryByPlaceholderText("Enter check number")).toBeNull();
  expect(screen.queryByPlaceholderText("Enter transaction ID")).toBeNull();
  fireEvent.change(screen.getByPlaceholderText("Enter amount"), {
    target: { value: "350" },
  });
  expect(setAmount).toHaveBeenCalledWith("350");
  fireEvent.click(screen.getByRole("button", { name: "ADD" }));
  expect(onAdd).toHaveBeenCalledOnce();
});
it("keeps edit's existing transaction and cheque values without an Add action", () => {
  const setTransactionId = vi.fn();
  const { container } = render(
    <BankTransferFields
      {...fields}
      isEdit
      setTransactionId={setTransactionId}
    />,
  );
  expect(screen.queryByRole("button", { name: "ADD" })).toBeNull();
  expect(screen.getByPlaceholderText("Enter check number")).toHaveValue("CH01");
  expect(screen.getByPlaceholderText("Enter transaction ID")).toHaveValue(
    "TX01",
  );
  expect(
    container.querySelector('input[placeholder="Transfer Date"]'),
  ).toBeRequired();
  fireEvent.change(screen.getByPlaceholderText("Enter transaction ID"), {
    target: { value: "TX02" },
  });
  expect(setTransactionId).toHaveBeenCalledWith("TX02");
});
