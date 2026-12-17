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
import BankLedgerTable from "@/pages/bank-ledger/BankLedgerTable";
import { prepareLedger } from "@/pages/bank-ledger/ledgerHelpers";
import AllChartHeadLedgerIndex from "./AllChartHeadLedgerIndex";
import ChartLedgerView from "./ChartLedgerView";
import { chartColumns, salesLines } from "./chartColumns";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/DealerLedgerService", () => ({
  default: class {
    chartOfHeadLedgerReport = report;
  },
}));
vi.mock("@/services/AccountLedgerNameService", () => ({
  default: class {
    getAll = async () => [
      { id: 7, name: "Bank Head", partyType: "B" },
      { id: 8, name: "Dealer Head", partyType: "D" },
    ];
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
      <option value="">All</option>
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
  default: ({ title, data }) => (
    <div data-testid="chart-print">
      {title} · {data.length} rows · BF {data[0].balance} · Closing{" "}
      {data.at(-1).balance}
    </div>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const row = {
  id: 10,
  chartOfHeadId: 8,
  companyname: "Company",
  name: "Dealer Name",
  voucherNo: "V001",
  voucherType: "Sale",
  voucherDate: "2026-11-14",
  debit: 20,
  credit: 5,
  note: "Note",
  salesOrderDetails: [{ productName: "Product", qty: 3, salePrice: "12.50" }],
};
it("groups related chart columns and sales details with correct page-opening balances and totals", () => {
  const ledger = prepareLedger({
    previousBalance: 100,
    reportData: Array.from({ length: 26 }, (_, index) => ({
      ...row,
      id: index + 1,
    })),
  });
  render(
    <BankLedgerTable
      ledger={ledger}
      schema={chartColumns}
      viewCell={ChartLedgerView}
      bfColumnKey="party"
    />,
  );
  for (const heading of [
    "ID / Company / D/B Name",
    "Voucher / Type / Date",
    "Sales Details",
    "Debit",
    "Credit",
    "Balance",
    "Note",
  ])
    expect(
      screen.getByRole("columnheader", { name: heading }),
    ).toBeInTheDocument();
  expect(salesLines(row)).toEqual(["Product - 3 × 12.50 = 37.50"]);
  expect(document.querySelectorAll("tbody tr")[1]).toHaveTextContent(
    "Product - 3 × 12.50 = 37.50",
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelector("tbody tr")).toHaveTextContent("475.00");
  const footer = document.querySelector("tfoot");
  expect(footer).toHaveTextContent("520.00");
  expect(footer).toHaveTextContent("130.00");
  expect(footer).toHaveTextContent("490.00");
});
it("prints transaction details including products and permanent signatures", () => {
  render(
    <ChartLedgerView
      row={prepareLedger({ previousBalance: 100, reportData: [row] }).rows[0]}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "Product - 3 × 12.50 = 37.50",
  );
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
it("offers every chart head and preserves the chart-ledger payload and complete print data", async () => {
  report.mockResolvedValue({ previousBalance: 100, reportData: [row] });
  render(
    <Provider store={configureStore({ reducer: () => ({}) })}>
      <AllChartHeadLedgerIndex />
    </Provider>,
  );
  await screen.findByRole("option", { name: "Dealer Head" });
  expect(screen.getByRole("option", { name: "Bank Head" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Select Chart Of Head"), {
    target: { value: "8" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Load Data" }));
  await waitFor(() =>
    expect(report).toHaveBeenCalledWith({
      chartOfHeadId: 8,
      fromDate: "",
      toDate: expect.any(String),
    }),
  );
  await screen.findByText("V001");
  fireEvent.click(
    screen.getByRole("button", { name: "Print Chart Of Head Ledger" }),
  );
  expect(await screen.findByTestId("chart-print")).toHaveTextContent(
    "Chart Of Head Ledger · 2 rows · BF 100 · Closing 115",
  );
});
