import { afterEach, expect, it, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import SalesPerformanceTable from "./components/SalesPerformanceTable";
import ReportPage from "./SalesPerformanceReportPage";
import { performancePrintRows } from "./performanceColumns";
const { getSalesPerformance } = vi.hoisted(() => ({
  getSalesPerformance: vi.fn(),
}));
vi.mock("@/services/EmpSalesGroupService", () => ({
  default: class {
    getSalesPerformance = getSalesPerformance;
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
vi.mock("@/pages/reports/print/PrintPieChart.jsx", () => ({
  default: () => null,
}));
vi.mock("@/pages/reports/print/PrintLineChart.jsx", () => ({
  default: () => null,
}));
vi.mock("@/pages/reports/print/PrintMultiBarChart.jsx", () => ({
  default: () => null,
}));
vi.mock("@/pages/reports/PrintableView.jsx", () => ({ default: () => null }));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data }) => <div>Print rows: {data.length}</div>,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const row = {
  type: "Feed",
  month: "January 2026",
  qty_unit: "KG",
  sale_qty: 100,
  return_qty: 10,
  net_qty: 90,
  production_qty: 200,
  sale_amount: 1000,
  return_amount: 100,
  net_amount: 900,
  payment_amount: 700,
  qty_change_pct: 12.5,
  amount_change_pct: -5,
  qty_change_color: "green",
  amount_change_color: "red",
};
it("keeps quantity units, trends and aligned server totals", () => {
  render(<SalesPerformanceTable rows={[row]} footerTotals={row} searched />);
  expect(screen.getAllByText("12.50%")).toHaveLength(2);
  const footer = document.querySelector("tfoot tr");
  expect(footer.children[0]).toHaveAttribute("colspan", "4");
  expect(footer.children.length).toBe(11);
  expect(footer).toHaveTextContent("700.00");
  expect(screen.getAllByText("(KG)")).toHaveLength(4);
});
it("paginates monthly groups and retains printable row details", () => {
  const rows = Array.from({ length: 26 }, (_, i) => ({
    ...row,
    month: `Month ${i + 1}`,
  }));
  render(<SalesPerformanceTable rows={rows} searched groupBy="monthly" />);
  expect(screen.queryByText("Month 26")).toBeNull();
  expect(document.querySelector("tbody td[rowspan]")).toHaveAttribute(
    "rowspan",
    "25",
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(screen.getByText("Month 26")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
});
it("prints every result and preserves null month handling and applied query payload", async () => {
  getSalesPerformance.mockResolvedValue({
    status: true,
    data: { rows: [{ ...row, month: null }], footer_totals: row },
  });
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <ReportPage />
    </Provider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("1 records");
  expect(getSalesPerformance).toHaveBeenCalledWith({
    start: "2025-12-01",
    end: "2026-01-31",
    types: ["egg", "feed", "chicks"],
    groupBy: "total",
  });
  fireEvent.click(screen.getByRole("button", { name: "Print Report" }));
  await screen.findByText("Print rows: 2");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByText("Print rows: 2")).toBeNull();
});
it("preserves server footer values without recalculating mixed units", () => {
  const data = performancePrintRows([row], { sale_qty: 999, net_amount: 888 });
  expect(data[1]).toMatchObject({
    type: "TOTAL",
    sale_qty: 999,
    net_amount: 888,
  });
});
