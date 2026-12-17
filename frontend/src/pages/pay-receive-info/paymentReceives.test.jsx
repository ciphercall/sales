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
import UpdatePaymentReceiveStatus from "@/components/encaps/payment-receives/UpdatePaymentReceiveStatus";
import permissions from "@/constant/permissions";
import {
  paymentReceiveColumns,
  paymentSortFields,
  amount,
  money,
  statusLabel,
} from "./paymentReceiveColumns";
const { updateStatus } = vi.hoisted(() => ({
  updateStatus: vi.fn().mockResolvedValue({ message: "Updated" }),
}));
vi.mock("@/services/PaymentReceiveInfoService", () => ({
  default: class {
    updateStatus = updateStatus;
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
  id: 26,
  voucherNo: "PR001",
  recDate: "2026-11-11",
  status: 3,
  company: { nameEn: "Company" },
  dealer: { tradeName: "Dealer", dealerCode: "D01" },
  pFor: { name: "Feed" },
  bank: { shortName: "ABL" },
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
      schema={paymentReceiveColumns}
      sortFields={paymentSortFields}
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
      <UpdatePaymentReceiveStatus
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
    permissions.prInfo.authorized,
    permissions.prInfo.finalApproved,
  ]);
  expect(screen.getByRole("radio", { name: "Approved" })).toBeDisabled();
  expect(
    screen.getByText(
      "You authorized this Payment Receive. Another user must approve it.",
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
