import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import DealerClosingBalance from "./DealerClosingBalance";
import { balanceTotals, filterBalances, balanceExport } from "./balanceColumns";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/DealerClosingBalanceService", () => ({
  default: class {
    getEggDealerClosingBalanceReport = report;
  },
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    getEggDealList = async () => [
      { id: 3, tradeName: "Dealer One", dealerCode: "DL1" },
    ];
  },
}));
vi.mock("@/services/ZoneService", () => ({
  default: class {
    getAll = async () => [{ id: 7, zoneName: "North" }];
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

vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data }) => (
    <div data-testid="preview">
      {data.map((row) => row.tradeName).join(", ")}
    </div>
  ),
}));
const rows = [
  {
    dealerId: 3,
    tradeName: "Dealer One",
    dealerCode: "DL1",
    dealerType: "Regular",
    zoneName: "North",
    dealerGroup: "Egg",
    chartOfHeadId: 12,
    current_balance: "1,200.50",
  },
  { dealerId: 4, tradeName: "Dealer Due", current_balance: "-200.25" },
  { dealerId: 5, tradeName: "Dealer Zero", current_balance: 0 },
];
beforeEach(() => report.mockReset().mockResolvedValue(rows));
afterEach(cleanup);
const open = () =>
  render(
    <Provider store={configureStore({ reducer: () => ({}) })}>
      <DealerClosingBalance />
    </Provider>,
  );
it("preserves signed balances, due magnitude and zero/plus/minus filtering", () => {
  expect(balanceTotals(rows)).toEqual({
    positive: 1200.5,
    due: 200.25,
    net: 1000.25,
  });
  expect(filterBalances(rows, "zero")).toHaveLength(1);
  expect(filterBalances(rows, "positive")[0].dealerId).toBe(3);
  expect(filterBalances(rows, "negative")[0].dealerId).toBe(4);
  expect(balanceExport(rows)[0]["Current Balance"]).toBe("1,200.50");
});
it("keeps balance filters mutually exclusive and prints the filtered list", async () => {
  open();
  await screen.findByText("Dealer Due");
  for (const name of [
    "Dealer ID",
    "Trade Name",
    "Dealer Code",
    "Dealer Type",
    "Zone",
    "Dealer Group",
    "Chart of Head ID",
    "Current Balance",
  ]) {
    expect(screen.getByRole("columnheader", { name })).toBeVisible();
  }
  fireEvent.click(screen.getByRole("checkbox", { name: "Plus" }));
  expect(screen.queryByText("Dealer Due")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Minus" }));
  expect(screen.getByRole("checkbox", { name: "Plus" })).not.toBeChecked();
  expect(screen.getByText("Dealer Due")).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Print Dealer Closing Balance" }),
  );
  expect(await screen.findByTestId("preview")).toHaveTextContent("Dealer Due");
  expect(screen.getByTestId("preview")).not.toHaveTextContent("Dealer One");
});
it("retains table during automatic filter refresh and opens printable details", async () => {
  open();
  await screen.findByText("Dealer Due");
  const table = screen.getByRole("table");
  let finish;
  report.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  fireEvent.change(screen.getByLabelText("Dealer"), { target: { value: "3" } });
  await waitFor(() =>
    expect(report).toHaveBeenLastCalledWith({
      dealerId: 3,
      dealerType: "",
      zoneId: "",
    }),
  );
  expect(screen.getByRole("table")).toBe(table);
  expect(
    screen.getByRole("progressbar", {
      name: "Updating dealer closing balances",
    }),
  ).toBeVisible();
  finish([rows[0]]);
  await waitFor(() =>
    expect(screen.queryByText("Dealer Due")).not.toBeInTheDocument(),
  );
  expect(screen.getByRole("table")).toBe(table);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByRole("button", { name: "Print details" });
  expect(screen.getByRole("dialog")).toHaveTextContent("DL1");
});
it("retains previous data if reload fails", async () => {
  open();
  await screen.findByText("Dealer Due");
  report.mockRejectedValueOnce(new Error("offline"));
  fireEvent.click(screen.getByRole("button", { name: "Reload table" }));
  await screen.findByRole("alert");
  expect(screen.getByText("Dealer Due")).toBeVisible();
});
