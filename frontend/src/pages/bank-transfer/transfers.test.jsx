import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import BankTransferDetails from "@/components/encaps/bank-transfers/BankTransferDetails";
import {
  transferColumns,
  transferSortFields,
  amount,
  money,
  status,
} from "./transferColumns";
afterEach(cleanup);
const row = {
  id: 1,
  btrId: "BTR001",
  transactionDate: "2026-11-11",
  bankFrom: { bankName: "Source Bank", accountNo: "001" },
  bankTo: { bankName: "Destination Bank", accountNo: "002" },
  transferType: "Internal",
  modeOfTransfer: "Cash",
  transactionId: "TX123",
  chequeNo: "CH123",
  chequeDate: "2026-11-12",
  trPurpose: "Transfer purpose",
  note: "Transfer note",
  entryBy: "Creator",
  appBy: "Approver",
  amount: 150,
  status: "pending",
};
it("preserves transfer fields, pages records and totals all filtered amounts", () => {
  render(
    <GroupedRecordsTable
      data={Array.from({ length: 26 }, (_, i) => ({ ...row, id: i + 1 }))}
      schema={transferColumns}
      sortFields={transferSortFields}
      totalValue={amount}
      totalKey="amount"
      formatMoney={money}
      readStatus={status}
    />,
  );
  const first = document.querySelector("tbody tr");
  for (const value of [
    "BTR001",
    "11-11-2026",
    "Source Bank",
    "001",
    "Destination Bank",
    "002",
    "Internal",
    "Cash",
    "TX123",
    "CH123",
    "12-11-2026",
    "Transfer purpose",
    "Transfer note",
    "Creator",
    "Approver",
    "150.00",
  ])
    expect(first).toHaveTextContent(value);
  const headers = screen.getAllByRole("columnheader");
  expect(headers[0]).toHaveTextContent("Actions");
  expect(headers[1]).toHaveTextContent("Status");
  expect(document.querySelector("tfoot")).toHaveTextContent("3,900.00");
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("tfoot")).toHaveTextContent("3,900.00");
});
it("uses the global print header and permanent signature area for transfer details", () => {
  render(<BankTransferDetails details={row} />);
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Prepared By")).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
  expect(
    screen.getByText("Demo Trading Ltd."),
  ).toBeInTheDocument();
  expect(screen.getByText("Source Bank · 001")).toBeInTheDocument();
});
