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
import EggTotalSaleReport from "./EggTotalSaleReport";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/FeedDashboardService", () => ({
  default: class {
    getEggTotalSalesSummary = report;
  },
}));
vi.mock("@/services/SectorService", () => ({
  sectorLabel: (row) => row.name || "N/A",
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
vi.mock("@/hooks/useSectorCodeMap", () => ({
  default: () => ({ codeFor: () => "501" }),
}));
import { buildEggGroups } from "./eggGroups";
const detail = {
  pId: 8,
  productname: "Egg",
  salesPointId: 5,
  salespointname: "Farm",
  dealerId: 3,
  dealername: "Dealer One",
  employeeId: 2,
  spname: "Employee One",
  invoice_date: "2026-11-01",
  batchNo: "BATCH01",
  unitName: "PCS",
  salePrice: 9,
  total_qty: 100,
  total_amount: 900,
};
const response = {
  summary: [
    {
      pId: 8,
      productname: "Egg",
      total_qty: 100,
      total_amount: 900,
      avg_price: 9,
    },
  ],
  detail: [detail],
  grand: { qty: 100, amount: 900 },
  returns: [{ ...detail, rQty: 10 }],
};
beforeEach(() => report.mockReset().mockResolvedValue(response));
afterEach(cleanup);
const open = () =>
  render(
    <Provider store={configureStore({ reducer: () => ({}) })}>
      <EggTotalSaleReport />
    </Provider>,
  );
it("keeps product totals and exact return matches in collapsible details", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(document.querySelector("tbody")).toHaveTextContent("810.00"),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Sales details for Egg" }),
  );
  expect(
    screen.getByRole("table", {
      name: "Sales details for All Selected Data - Egg",
    }),
  ).toHaveTextContent("BATCH01");
  expect(
    screen.getByRole("table", {
      name: "Sales details for All Selected Data - Egg",
    }),
  ).toHaveTextContent("90.00");
});
it("preserves applied filters and mounted table while reloading", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(document.querySelector("tbody")).toHaveTextContent("810.00"),
  );
  const table = screen.getByRole("table");
  fireEvent.click(screen.getByRole("checkbox", { name: "Group Product Type" }));
  let finish;
  report.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Reload table" }));
  expect(screen.getByRole("table")).toBe(table);
  expect(
    screen.getByRole("progressbar", { name: "Updating total egg sales" }),
  ).toBeVisible();
  finish(response);
  await waitFor(() =>
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument(),
  );
  expect(screen.getByRole("table")).toBe(table);
});
it("prints full summary and detail rows without a second request", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(document.querySelector("tbody")).toHaveTextContent("810.00"),
  );
  fireEvent.click(screen.getByRole("button", { name: "Print With Details" }));
  expect(await screen.findByTestId("preview")).toHaveTextContent(
    "1 rows / 1 detail tables / BATCH01",
  );
  expect(report).toHaveBeenCalledTimes(1);
});
it("keeps grouping and family subtotals including group-specific returns", () => {
  const groups = buildEggGroups(
    [
      detail,
      {
        ...detail,
        pId: 9,
        productname: "Egg (A Grade)",
        total_qty: 20,
        total_amount: 200,
      },
    ],
    { key: "dealerId", labelKey: "dealername" },
    {},
    { 3: { 8: { qty: 10, amount: 90 } } },
  );
  expect(groups[0].label).toBe("Dealer One");
  expect(groups[0].subtotal).toMatchObject({
    qty: 120,
    amount: 1100,
    rqty: 10,
    ramt: 90,
    nqty: 110,
    namt: 1010,
  });
  expect(groups[0].families).toHaveLength(1);
  expect(groups[0].families[0].subtotal.namt).toBe(1010);
});
