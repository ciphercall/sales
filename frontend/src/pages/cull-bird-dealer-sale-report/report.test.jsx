import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import DealerReportTable from "./DealerReportTable";
import CullBirdDealerSaleReport from "./CullBirdDealerSaleReport";
import { exportRows, reportTotal } from "./reportColumns";
const { getReport } = vi.hoisted(() => ({ getReport: vi.fn() }));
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
vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (select) =>
    select({
      auth: { user: { permissions: [] } },
      layout: { skin: "default" },
    }),
}));
vi.mock("@/services/EmpSalesGroupService", () => ({
  default: class {
    getCullBirdDealerSaleSummary = getReport;
  },
}));
vi.mock("@/services/SectorService", () => ({
  default: class {
    getSalesPointFilterList = async () => [];
  },
  sectorLabel: (row) => row.name,
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    getLiveBirdDealList = async () => [];
  },
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data, summarySections }) => (
    <div data-testid="pdf-preview">
      {data.length} PDF records {JSON.stringify(summarySections)}
    </div>
  ),
}));
afterEach(cleanup);
const row = {
  dealerId: 4,
  tradeName: "Dealer One",
  currentBalance: 50,
  ledgerRunningBalance: 0,
  totalSaleQty: 12,
  totalSalePcs: 7,
  totalSaleAmount: 120,
  companyWiseReceivedTotal: 100,
  dueLimit: 300,
  dueAmount: 20,
  salesPersons: [{ employeeId: 8, employeeName: "Employee One (emp-8)" }],
  companyWiseReceived: [{ companyName: "Company One", amount: 100 }],
};
it("preserves report fields and full report totals across pagination", () => {
  render(
    <DealerReportTable
      rows={Array.from({ length: 26 }, (_, index) => ({
        ...row,
        dealerId: index + 1,
      }))}
      totals={{ ledgerRunningBalance: 0 }}
      searched
    />,
  );
  const first = document.querySelector("tbody tr");
  for (const value of [
    "Dealer One",
    "Employee One",
    "Company One: 100",
    "Sale Qty (KG): 12",
    "Sale Qty (PCS): 7",
    "Sale Amount",
    "Due Limit",
    "Due Amount",
  ])
    expect(first).toHaveTextContent(value);
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Sale Qty (KG): 312",
  );
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Sale Qty (PCS): 182",
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Sale Qty (KG): 312",
  );
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Sale Qty (PCS): 182",
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
it("exports nested values as text and preserves zero API totals", () => {
  expect(exportRows([row])[0]["Company Wise Received"]).toBe(
    "Company One: 100",
  );
  expect(reportTotal({ currentBalance: 0 }, [row], "currentBalance")).toBe(0);
  expect(exportRows([row])[0]["Sale Qty (PCS)"]).toBe("7");
});
it("prints searched data with applied dates, and reset closes preview", async () => {
  getReport.mockResolvedValue({ data: [row], totals: {} });
  render(<CullBirdDealerSaleReport />);
  expect(screen.getByRole("button", { name: "Print Report" })).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Start Date"), {
    target: { value: "2026-10-01" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Print Report" })).toBeEnabled(),
  );
  fireEvent.change(screen.getByLabelText("Start Date"), {
    target: { value: "2026-10-02" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Print Report" }));
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "01-10-2026",
  );
  expect(screen.getByTestId("pdf-preview")).toHaveTextContent("1 PDF records");
  expect(getReport).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByTestId("pdf-preview")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Print Report" })).toBeDisabled();
});
