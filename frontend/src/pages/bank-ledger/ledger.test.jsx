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
import BankLedgerIndex from "./BankLedgerIndex";
import BankLedgerTable from "./BankLedgerTable";
import { prepareLedger } from "./ledgerHelpers";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/BankLedgerService", () => ({
  default: class {
    bankLedgerReport = report;
  },
}));
vi.mock("@/services/AccountLedgerNameService", () => ({
  default: class {
    getAll = async () => [
      { id: 7, name: "Bank Head", partyType: "B" },
      { id: 8, name: "Other Head", partyType: "D" },
    ];
  },
}));
vi.mock("@/services/CompanyService", () => ({
  default: class {
    getAll = async () => [{ id: 3, nameEn: "Company" }];
  },
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("react-select", () => ({
  default: ({ inputId, options, value, onChange }) => (
    <select
      id={inputId}
      value={value?.value || ""}
      onChange={(event) =>
        onChange(
          options.find((item) => String(item.value) === event.target.value) ||
            null,
        )
      }
    >
      <option value="">Select</option>
      {options.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  ),
}));
vi.mock("react-flatpickr", () => ({ default: ({ id }) => <input id={id} /> }));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data }) => (
    <div data-testid="ledger-print">
      {data.length} rows · BF {data[0].balance} · Closing {data.at(-1).balance}
    </div>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const item = {
  id: 9,
  bankcode: "B01",
  bankname: "Bank",
  companyname: "Company",
  voucherNo: "V001",
  voucherType: "Receipt",
  voucherDate: "2026-11-12",
  debit: 10,
  credit: 4,
  note: "Note",
};
it("keeps transaction order and calculates running balances from the previous balance", () => {
  const source = {
    previousBalance: "1,000.00",
    reportData: [
      { ...item, id: 90, debit: "200.50", credit: "50.25" },
      { ...item, id: 2, debit: 0, credit: 1500 },
    ],
  };
  const ledger = prepareLedger(source);
  expect(ledger.rows.map((row) => row.id)).toEqual([90, 2]);
  expect(ledger.rows[0].openingBalance).toBe(1000);
  expect(ledger.rows[0].balance).toBe(1150.25);
  expect(ledger.closingBalance).toBe(-349.75);
  expect(ledger.totalDebit).toBe(200.5);
  expect(ledger.totalCredit).toBe(1550.25);
  expect(source.reportData[0]).not.toHaveProperty("balance");
});
it("uses page-opening BF without resetting balances or totals on page changes", () => {
  const ledger = prepareLedger({
    previousBalance: 100,
    reportData: Array.from({ length: 26 }, (_, i) => ({ ...item, id: i + 1 })),
  });
  render(<BankLedgerTable ledger={ledger} />);
  expect(document.querySelectorAll("tbody tr")).toHaveLength(26);
  expect(document.querySelector("tbody tr")).toHaveTextContent("100.00");
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  const rows = document.querySelectorAll("tbody tr");
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent("BF (page opening)");
  expect(rows[0]).toHaveTextContent("250.00");
  expect(rows[1]).toHaveTextContent("256.00");
  const footer = document.querySelector("tfoot");
  expect(footer).toHaveTextContent("260.00");
  expect(footer).toHaveTextContent("104.00");
  expect(footer).toHaveTextContent("256.00");
});
it("keeps opening balance when the report has no transactions", () => {
  expect(prepareLedger({ previousBalance: 750, reportData: [] })).toMatchObject(
    { rows: [], totalDebit: 0, totalCredit: 0, closingBalance: 750 },
  );
});
it("preserves bank-head filtering and the report payload and prints BF plus every transaction", async () => {
  report.mockResolvedValue({ previousBalance: 100, reportData: [item] });
  const store = configureStore({ reducer: () => ({}) });
  render(
    <Provider store={store}>
      <BankLedgerIndex />
    </Provider>,
  );
  await screen.findByRole("option", { name: "Bank Head" });
  expect(
    screen.queryByRole("option", { name: "Other Head" }),
  ).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Select Chart Of Head"), {
    target: { value: "7" },
  });
  fireEvent.change(screen.getByLabelText("Select Company"), {
    target: { value: "3" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Load Data" }));
  await waitFor(() =>
    expect(report).toHaveBeenCalledWith(
      expect.objectContaining({ chartOfHeadId: 7, companyId: 3, fromDate: "" }),
    ),
  );
  await screen.findByText("V001");
  fireEvent.click(screen.getByRole("button", { name: "Print Bank Ledger" }));
  expect(await screen.findByTestId("ledger-print")).toHaveTextContent(
    "2 rows · BF 100 · Closing 106",
  );
});
