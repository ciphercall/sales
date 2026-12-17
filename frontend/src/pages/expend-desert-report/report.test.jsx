import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import ExpendDesertReport from "./ExpendDesertReport";
const { getAll } = vi.hoisted(() => ({ getAll: vi.fn() }));
vi.mock("@/services/ExpendDesertReportService", () => ({
  default: class {
    getAll = getAll;
  },
}));
vi.mock("@/services/CompanyService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    getDealList = async () => [];
  },
}));
vi.mock("@/services/BankListService", () => ({
  default: class {
    getBankList = async () => [];
  },
}));
vi.mock("@/services/PaymentTypeService", () => ({
  default: class {
    getAll = async () => [];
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
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ title, data, summarySections }) => (
    <div data-testid="report-print">
      {title} · Records: {data.length} · {summarySections[0].fields[1].value}
    </div>
  ),
}));
vi.mock("react-flatpickr", () => ({
  default: () => <input aria-label="Report date" />,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const row = {
  id: 1,
  voucherNo: "EXP001",
  companyname: "Company",
  paymentforname: "Expense",
  chartofheadname: "Ledger",
  recDate: "2026-11-11",
  bankname: "Bank",
  amount: "100.50",
  trxId: "TX123",
  checkNo: "CH123",
  checkDate: "2026-11-12",
  ref: "Reference",
  note: "Expense note",
};
it("keeps numeric pending filter, paginates results and prints the complete filtered report", async () => {
  getAll.mockResolvedValue(
    Array.from({ length: 26 }, (_, index) => ({ ...row, id: index + 1 })),
  );
  const store = configureStore({
    reducer: () => ({
      layout: { darkMode: false },
      auth: { isAuth: true, user: { isSuperAdmin: 1 } },
    }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <ExpendDesertReport />
      </MemoryRouter>
    </Provider>,
  );
  expect(getAll).not.toHaveBeenCalled();
  fireEvent.change(screen.getAllByRole("combobox")[5], {
    target: { value: "0" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(document.querySelectorAll("tbody tr")).toHaveLength(25),
  );
  expect(getAll.mock.calls[0][5]).toBe("0");
  expect(document.querySelector("tfoot")).toHaveTextContent("2,613.00");
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "Expenditure Report Details",
  );
  expect(screen.getByRole("dialog")).toHaveTextContent("Authorized By");
  fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
});
it("uses expenditure report title and all results in the shared PDF viewer", async () => {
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
        <ExpendDesertReport />
      </MemoryRouter>
    </Provider>,
  );
  fireEvent.change(screen.getAllByRole("combobox")[5], {
    target: { value: "0" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(document.querySelectorAll("tbody tr")).toHaveLength(1),
  );
  fireEvent.click(screen.getByRole("button", { name: "Print Report" }));
  expect(await screen.findByTestId("report-print")).toHaveTextContent(
    "Expenditure Report · Records: 1 · 100.50",
  );
});
