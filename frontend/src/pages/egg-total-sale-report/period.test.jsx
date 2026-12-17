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
import EggPeriodSaleReport from "./EggPeriodSaleReport";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/FeedDashboardService", () => ({
  default: class {
    getEggPeriodSalesSummary = report;
  },
}));
vi.mock("@/services/SectorService", () => ({
  default: class {
    getSecList = async () => [];
  },
}));
vi.mock("@/services/EmployeeService", () => ({
  default: class {
    getSalesEmpList = async () => [];
  },
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    getEggDealList = async () => [];
  },
}));
vi.mock("@/services/ProductService", () => ({
  default: class {
    getProListEgg = async () => [{ id: 8, productName: "Egg" }];
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
    canRender() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data, recordTables }) => (
    <div data-testid="preview">
      {data.length} rows / {recordTables.length} detail tables /{" "}
      {recordTables[0]?.rows(data[0])[0]?.batchNo}
    </div>
  ),
}));
vi.mock("@/components/ui/LayeredSelect", () => ({
  default: ({ options, value, onChange, isMulti, placeholder }) => (
    <select
      aria-label={placeholder}
      multiple={isMulti}
      value={isMulti ? value.map((item) => item.value) : value?.value || ""}
      onChange={(event) =>
        onChange(
          isMulti
            ? Array.from(event.target.selectedOptions).map((option) =>
                options.find((item) => item.value === option.value),
              )
            : options.find((item) => item.value === event.target.value),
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
const row = {
  periodKey: "2026-11",
  periodLabel: "November",
  pId: 8,
  productname: "Egg",
  qty: 100,
  avgPrice: 9,
  amount: 900,
  returnQty: 10,
  returnAmount: 90,
  netQty: 90,
  netAmount: 810,
  details: [
    {
      salespointname: "Farm",
      dealername: "Dealer One",
      productname: "Egg",
      batchNo: "BATCH01",
      employeeName: "Employee One",
      unitName: "PCS",
      total_qty: 100,
      salePrice: 9,
      total_amount: 900,
      return_qty: 10,
      return_amount: 90,
    },
  ],
};
beforeEach(() =>
  report
    .mockReset()
    .mockResolvedValue({ rows: [row], grand: { ...row, avgPrice: 8.75 } }),
);
afterEach(cleanup);
const open = () =>
  render(
    <Provider store={configureStore({ reducer: () => ({}) })}>
      <EggPeriodSaleReport />
    </Provider>,
  );
it("preserves period and multi-product filters with API grand averages", async () => {
  open();
  await screen.findByRole("option", { name: "Egg" });
  fireEvent.change(screen.getByLabelText("Product"), {
    target: { value: "8" },
  });
  fireEvent.click(screen.getByRole("radio", { name: "Monthly" }));
  fireEvent.change(screen.getByLabelText("Start Date"), {
    target: { value: "2026-11-01" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("November");
  expect(report).toHaveBeenCalledWith(
    expect.objectContaining({
      pId: ["8"],
      periodType: "monthly",
      startDate: "2026-11-01",
    }),
  );
  expect(document.querySelector("tfoot")).toHaveTextContent("8.75");
  expect(document.querySelector("tbody")).toHaveTextContent("810.00");
});
it("keeps mounted table on reload, uses applied filters and retains data on failure", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("November");
  const table = screen.getAllByRole("table")[0];
  fireEvent.click(screen.getByRole("radio", { name: "Yearly" }));
  let fail;
  report.mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        fail = reject;
      }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Reload table" }));
  expect(
    screen.getByRole("progressbar", { name: "Updating egg period sales" }),
  ).toBeVisible();
  expect(screen.getAllByRole("table")[0]).toBe(table);
  expect(report).toHaveBeenLastCalledWith(
    expect.objectContaining({ periodType: "daily" }),
  );
  fail(new Error("offline"));
  await screen.findByRole("alert");
  expect(screen.getByText("November")).toBeVisible();
});
it("opens printable sales details including batches and returns", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("November");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByRole("button", { name: "Print details" });
  expect(screen.getByRole("dialog")).toHaveTextContent("BATCH01");
  expect(screen.getByRole("dialog")).toHaveTextContent("Employee One");
  expect(screen.getByRole("dialog")).toHaveTextContent("Return Qty");
});
it("offers separate summary and detailed previews from loaded report data", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("November");
  fireEvent.click(screen.getByRole("button", { name: "Print Summary" }));
  expect(await screen.findByTestId("preview")).toHaveTextContent(
    "1 rows / 1 detail tables",
  );
  fireEvent.click(screen.getByRole("button", { name: "Print With Details" }));
  expect(screen.getByTestId("preview")).toHaveTextContent(
    "1 rows / 1 detail tables / BATCH01",
  );
  expect(report).toHaveBeenCalledTimes(1);
});

it("expands and collapses original sales details below the main row", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("November");
  const toggle = screen.getByRole("button", {
    name: "Sales details for November - Egg",
  });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(
    screen.queryByRole("table", { name: "Sales details for November - Egg" }),
  ).not.toBeInTheDocument();
  fireEvent.click(toggle);
  const details = screen.getByRole("table", {
    name: "Sales details for November - Egg",
  });
  expect(details).toHaveTextContent("BATCH01");
  expect(details).toHaveTextContent("Employee One");
  expect(details).toHaveTextContent("Return Amount");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  fireEvent.click(toggle);
  expect(
    screen.queryByRole("table", { name: "Sales details for November - Egg" }),
  ).not.toBeInTheDocument();
});
