import { afterEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import BankClosingBalance from "./BankClosingBalance";
import { totals } from "./closingHelpers";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/BankClosingBalanceService", () => ({
  default: class {
    getBankClosingBalanceReport = report;
  },
}));
vi.mock("@/services/CompanyService", () => ({
  default: class {
    getAll = async () => [{ id: 3, nameEn: "Company" }];
  },
}));
vi.mock("@/services/BankListService", () => ({
  default: class {
    getBankList = async () => [{ shortName: "Selected Bank" }];
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("react-select", () => ({
  default: ({ options, value, onChange }) => (
    <select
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
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data, summarySections }) => (
    <div data-testid="closing-print">
      {data.length} records ·{" "}
      {summarySections[0].fields
        .map((field) => `${field.label}: ${field.value}`)
        .join(" · ")}
    </div>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("separates positive and absolute due totals while keeping the signed net balance", () => {
  expect(
    totals([
      { current_balance: 100 },
      { current_balance: -40 },
      { current_balance: 0 },
      { current_balance: "1,200.50" },
    ]),
  ).toEqual({ positive: 1300.5, due: 40, net: 1260.5 });
  expect(totals([])).toEqual({ positive: 0, due: 0, net: 0 });
});
it("keeps automatic filters, ignores stale results and prints the correct signed balances", async () => {
  let finishOld;
  report
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finishOld = resolve;
        }),
    )
    .mockResolvedValueOnce([
      {
        bankListId: 7,
        shortName: "Selected Bank",
        companyNameEn: "Company",
        accountNo: "001",
        bankaAccountType: "Cash",
        current_balance: -50,
      },
    ]);
  const store = configureStore({ reducer: () => ({}) });
  render(
    <Provider store={store}>
      <BankClosingBalance />
    </Provider>,
  );
  await screen.findByRole("option", { name: "Selected Bank" });
  fireEvent.change(screen.getAllByRole("combobox")[0], {
    target: { value: "Selected Bank" },
  });
  await waitFor(() =>
    expect(document.querySelector("tbody")).toHaveTextContent("-50.00"),
  );
  expect(report).toHaveBeenLastCalledWith({
    shortName: "Selected Bank",
    companyId: "",
    bankaAccountType: "",
  });
  await act(async () => finishOld([{ bankListId: 1, current_balance: 999 }]));
  expect(document.querySelector("tbody")).toHaveTextContent("-50.00");
  expect(document.querySelector("tfoot")).toHaveTextContent("50.00");
  fireEvent.click(
    screen.getByRole("button", { name: "Print Bank Closing Balance" }),
  );
  expect(await screen.findByTestId("closing-print")).toHaveTextContent(
    "1 records · Total Amount: 0.00 · Total Due Amount: 50.00 · Net Balance: -50.00",
  );
});
