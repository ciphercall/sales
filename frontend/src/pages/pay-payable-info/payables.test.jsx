import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import UpdatePaymentPayableStatus from "@/components/encaps/payment-payables/UpdatePaymentPayableStatus";
import permissions from "@/constant/permissions";
import DeletePaymentPayableDialog from "@/components/encaps/payment-payables/DeletePaymentPayableDialog";
import {
  payableColumns,
  payableSortFields,
  amount,
  money,
  statusLabel,
  receiver,
} from "./payableColumns";
const { updateStatus, deletePayable } = vi.hoisted(() => ({
  updateStatus: vi.fn().mockResolvedValue({ message: "Updated" }),
  deletePayable: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/services/PaymentPayableInfoService", () => ({
  default: class {
    updateStatus = updateStatus;
    delete = deletePayable;
  },
}));
vi.mock("@/services/PaymentReceiveInfoService", () => ({
  default: class {
    delete() {
      throw new Error("Wrong service");
    }
  },
}));
vi.mock("@/components/ui/DeleteDialog", () => ({
  default: ({ onConfirm }) => (
    <button onClick={onConfirm}>Confirm Delete</button>
  ),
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
  id: 26,
  voucherNo: "PR001",
  paidDate: "2026-11-11",
  status: 3,
  company: { nameEn: "Company" },
  dealer: { tradeName: "Dealer", dealerCode: "D01" },
  pFor: { name: "Feed" },
  bank: { bankName: "ABL", accountNo: "001" },
  amount: "1,500.50",
  recType: "Cash",
  invoiceType: "Invoice",
  trxId: "TX123",
  ref: "Reference",
  checkNo: "CH123",
  checkDate: "2026-11-12",
  note: "Note",
  createdBy: "Creator",
  appBy: "Approver",
  authBy: 7,
};
it("preserves payment information and uses server page numbers without slicing the page again", () => {
  const load = vi.fn(),
    select = vi.fn();
  render(
    <GroupedRecordsTable
      data={[row]}
      schema={payableColumns}
      sortFields={payableSortFields}
      totalValue={amount}
      formatMoney={money}
      readStatus={statusLabel}
      totalKey="amount"
      totalLabel="Total (this page)"
      pagination={{ page: 1, first: 25, rows: 25, totalRecords: 60 }}
      onPageChange={load}
      selectedIds={[]}
      onSelectionChange={select}
    />,
  );
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  const record = document.querySelector("tbody tr");
  for (const value of [
    "PR001",
    "11-11-2026",
    "Authorized",
    "Company",
    "Dealer",
    "D01",
    "Feed",
    "ABL",
    "TX123",
    "Reference",
    "CH123",
    "12-11-2026",
    "Creator",
    "Approver",
  ])
    expect(record).toHaveTextContent(value);
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Total (this page)1,500.50",
  );
  fireEvent.click(screen.getByLabelText("Select record 26"));
  expect(select).toHaveBeenCalledWith([26]);
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(load).toHaveBeenCalledWith(3, 25);
});
function renderStatus(user, permissionNames = []) {
  const store = configureStore({
    reducer: () => ({ auth: { user, permissions: permissionNames } }),
  });
  return render(
    <Provider store={store}>
      <UpdatePaymentPayableStatus
        open
        hideTrigger
        details={row}
        label="Authorized"
        setOpen={() => {}}
      />
    </Provider>,
  );
}
it("keeps final approval disabled for the same authorizer", () => {
  renderStatus({ id: 7, isSuperAdmin: 0 }, [
    permissions.ppInfo.authorized,
    permissions.ppInfo.finalApproved,
  ]);
  expect(screen.getByRole("radio", { name: "Approved" })).toBeDisabled();
  expect(
    screen.getByText(
      "You authorized this Payment Payable. Another user must approve it.",
    ),
  ).toBeInTheDocument();
});
it("keeps numeric pending status in the existing update payload", async () => {
  renderStatus({ id: 9, isSuperAdmin: 1 });
  fireEvent.click(screen.getByRole("radio", { name: "Pending" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(updateStatus).toHaveBeenCalledWith(26, 0));
});
it("hides authorize and approve options without their permissions", () => {
  renderStatus({ id: 9, isSuperAdmin: 0 });
  expect(
    screen.queryByRole("radio", { name: "Authorized" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("radio", { name: "Approved" }),
  ).not.toBeInTheDocument();
});

it("deletes through the Payment Payable service and refreshes the table", async () => {
  const reload = vi.fn();
  render(<DeletePaymentPayableDialog id={26} onSuccess={reload} />);
  fireEvent.click(screen.getByRole("button", { name: "Confirm Delete" }));
  await waitFor(() => expect(deletePayable).toHaveBeenCalledWith(26));
  expect(reload).toHaveBeenCalledOnce();
});

it.each([
  [
    {
      paidType: "Vendor",
      vendor: { legalName: "Vendor Name", vendorCode: "V01" },
    },
    "Vendor Name · V01",
  ],
  [
    {
      paidType: "Dealer",
      dealer: { tradeName: "Dealer Name", dealerCode: "D01" },
    },
    "Dealer Name · D01",
  ],
  [
    { paidType: "Employee", employee: { name: "Employee Name", code: "E01" } },
    "Employee Name · E01",
  ],
])("shows the correct receiver for each paid type", (item, expected) => {
  expect(receiver(item)).toBe(expected);
});
