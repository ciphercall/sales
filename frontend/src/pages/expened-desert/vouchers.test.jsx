import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { VoucherActions } from "./VoucherControls";
import VoucherStatusModal from "./VoucherStatusModal";
import VoucherViewModal from "./VoucherViewModal";
import {
  voucherColumns,
  voucherSortFields,
  amount,
  money,
  status,
} from "./voucherColumns";
const { getOne } = vi.hoisted(() => ({ getOne: vi.fn() }));
vi.mock("@/services/ExpenditureVoucherService", () => ({
  default: class {
    getOne = getOne;
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const row = {
  id: 3,
  voucherNo: "EXP003",
  voucherDate: "2026-11-11",
  invoiceNo: "INV01",
  companyName: "Company",
  sectorName: "Office",
  partyType: "Employee",
  partyName: "Employee",
  purpose: "Travel",
  grossAmount: 540,
  discountAmount: 28,
  vatAmount: 95,
  taxAmount: 100,
  netAmount: 507,
  status: "approved",
  createdByName: "Creator",
  approvedByName: "Approver",
  items: [
    {
      id: 4,
      ledgerName: "Travel Ledger",
      qty: 27,
      rate: 20,
      amount: 540,
      vatAmount: 95,
      taxAmount: 100,
      netAmount: 535,
      employeeName: "Employee",
      departmentName: "Accounts",
    },
  ],
};
it("preserves voucher fields and totals voucher net instead of the item net", () => {
  render(
    <GroupedRecordsTable
      data={[row]}
      schema={voucherColumns}
      sortFields={voucherSortFields}
      totalValue={amount}
      totalKey="netAmount"
      formatMoney={money}
      readStatus={status}
    />,
  );
  const record = document.querySelector("tbody tr");
  for (const value of [
    "EXP003",
    "INV01",
    "11-11-2026",
    "Company",
    "Office",
    "Employee",
    "Travel",
    "540.00",
    "28.00",
    "95.00",
    "100.00",
    "507.00",
    "Creator",
    "Approver",
  ])
    expect(record).toHaveTextContent(value);
  expect(document.querySelector("tfoot")).toHaveTextContent("507.00");
  expect(document.querySelector("tfoot")).not.toHaveTextContent("535.00");
});
it("only offers edit and delete for draft vouchers and dispatches row actions", () => {
  const action = vi.fn();
  const { rerender } = render(<VoucherActions row={row} onAction={action} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  expect(
    screen.queryByRole("button", { name: "Edit" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Delete" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Status" }));
  expect(action).toHaveBeenCalledWith("status", row);
  const draft = { ...row, status: "draft" };
  rerender(<VoucherActions row={draft} onAction={action} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(action).toHaveBeenCalledWith("delete", draft);
});
it("offers the same draft, approved and declined statuses and disables unchanged updates", () => {
  const select = vi.fn(),
    confirm = vi.fn();
  const { rerender } = render(
    <VoucherStatusModal
      voucher={row}
      selectedStatus="approved"
      onSelect={select}
      onClose={() => {}}
      onConfirm={confirm}
      saving={false}
    />,
  );
  expect(screen.getByRole("button", { name: "Update Status" })).toBeDisabled();
  fireEvent.click(screen.getByRole("radio", { name: /declined/i }));
  expect(select).toHaveBeenCalledWith("declined");
  rerender(
    <VoucherStatusModal
      voucher={row}
      selectedStatus="declined"
      onSelect={select}
      onClose={() => {}}
      onConfirm={confirm}
      saving={false}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  expect(confirm).toHaveBeenCalledOnce();
});
it("loads voucher line items and uses shared print with permanent signatures", async () => {
  getOne.mockResolvedValue(row);
  render(<VoucherViewModal row={row} onClose={() => {}} />);
  expect(await screen.findByText("1. Travel Ledger")).toBeInTheDocument();
  expect(screen.getByText("Accounts")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
  expect(getOne).toHaveBeenCalledWith(3);
});
