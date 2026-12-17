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
import { MemoryRouter } from "react-router-dom";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import UpdateJournalEntryStatus from "@/components/encaps/journal-entries/UpdateJournalEntryStatus";
import JournalEntryIndex from "./JournalEntryIndex";
import JournalEntryView from "./JournalEntryView";
import {
  journalColumns,
  journalSortFields,
  amount,
  money,
  statusLabel,
} from "./journalColumns";
const { updateStatus, getAll } = vi.hoisted(() => ({
  updateStatus: vi.fn().mockResolvedValue({}),
  getAll: vi.fn(),
}));
vi.mock("@/services/JournalEntryService", () => ({
  default: class {
    updateStatus = updateStatus;
    getAll = getAll;
  },
}));
vi.mock("@/services/CompanyService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/AccountLedgerNameService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
vi.mock("react-flatpickr", () => ({
  default: () => <input aria-label="Journal date" />,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const row = {
  id: 1,
  voucherNo: "JRN001",
  voucherDate: "2026-11-12",
  company: { nameEn: "Company" },
  sector: { name: "Office" },
  debitSubGroup: { name: "Debit Group" },
  debitHead: { name: "Debit Ledger" },
  creditSubGroup: { name: "Credit Group" },
  creditHead: { name: "Credit Ledger" },
  debit: "1,200.50",
  credit: "1,200.50",
  trxId: "TX123",
  ref: "Reference",
  checkNo: "CH123",
  checkDate: "2026-11-13",
  note: "Journal note",
  createdBy: "Creator",
  appBy: "Approver",
  status: 0,
};
it("preserves journal information and totals debit amounts once across pages", () => {
  render(
    <GroupedRecordsTable
      data={Array.from({ length: 26 }, (_, index) => ({
        ...row,
        id: index + 1,
      }))}
      schema={journalColumns}
      sortFields={journalSortFields}
      totalValue={amount}
      totalKey="debit"
      formatMoney={money}
      readStatus={statusLabel}
    />,
  );
  const first = document.querySelector("tbody tr");
  for (const value of [
    "JRN001",
    "12-11-2026",
    "Company",
    "Office",
    "Debit Group",
    "Debit Ledger",
    "Credit Group",
    "Credit Ledger",
    "1,200.50",
    "TX123",
    "Reference",
    "CH123",
    "13-11-2026",
    "Journal note",
    "Creator",
    "Approver",
    "Pending",
  ])
    expect(first).toHaveTextContent(value);
  expect(document.querySelector("tfoot")).toHaveTextContent("31,213.00");
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("tfoot")).toHaveTextContent("31,213.00");
});
it("initializes pending zero correctly and preserves the journalId status payload", async () => {
  render(
    <UpdateJournalEntryStatus
      open
      hideTrigger
      details={row}
      label="Pending"
      setOpen={() => {}}
    />,
  );
  expect(screen.getByRole("radio", { name: "Pending" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Approved" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() =>
    expect(updateStatus).toHaveBeenCalledWith({ journalId: 1, status: 1 }),
  );
});
it("uses shared detail printing with the voucher date and signatures", () => {
  render(<JournalEntryView details={row} />);
  expect(screen.getAllByText("12-11-2026").length).toBeGreaterThan(0);
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
it("resets filters and reloads entries without an undefined pagination setter", async () => {
  getAll.mockResolvedValue([row]);
  const store = configureStore({
    reducer: () => ({
      layout: { darkMode: false },
      auth: { isAuth: true, user: { isSuperAdmin: 1 } },
    }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <JournalEntryIndex />
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByText("JRN001");
  fireEvent.change(screen.getByPlaceholderText("Journal No"), {
    target: { value: "JRN" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() => expect(getAll).toHaveBeenCalledTimes(2));
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(getAll).toHaveBeenCalledTimes(3));
  expect(getAll.mock.calls[2].slice(0, 6)).toEqual(["", "", "", "", "", ""]);
  expect(screen.getByPlaceholderText("Journal No")).toHaveValue("");
});
