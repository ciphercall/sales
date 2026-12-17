import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import CommissionTable from "./CommissionTable";
import DealerSaleCommissionReport from "./DealerSaleCommissionReport";
import {
  commissionExport,
  commissionTotals,
  bagToTon,
} from "./commissionColumns";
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
    getDealerSaleCommissionSummary = getReport;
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
    getFeedDealReport = async () => [];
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
  dealerCode: "DL004",
  phone: "01700000000",
  loadPoint: "Depot One",
  currentBalance: 50,
  ledgerRunningBalance: 0,
  totalSaleQtyBag: 200,
  commissionTotal: 120,
  monthlyTargetQuantity: 2,
  yearlyTargetQuantity: 5,
  totalSaleAmount: 10000,
  companyWiseReceivedTotal: 8000,
  dueLimit: 300,
  dueAmount: 2000,
  incentiveCashBack: 10,
  productCount: 3,
  salesPersons: [{ employeeId: 8, employeeName: "Employee One (emp-8)" }],
};
it("keeps quantities, commission and targets with full totals across pages and working detail actions", () => {
  const onProductCount = vi.fn(),
    onSaleDetails = vi.fn();
  render(
    <CommissionTable
      rows={Array.from({ length: 26 }, (_, index) => ({
        ...row,
        dealerId: index + 1,
      }))}
      totals={{ ledgerRunningBalance: 0 }}
      searched
      onProductCount={onProductCount}
      onSaleDetails={onSaleDetails}
    />,
  );
  const first = document.querySelector("tbody tr");
  for (const value of [
    "Dealer One",
    "DL004",
    "01700000000",
    "Depot One",
    "Employee One",
    "Qty (Ton): 10",
    "Qty (Bag): 200",
    "Commission: 120",
    "Remaining: 5",
  ])
    expect(first).toHaveTextContent(value);
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Commission: 3,120",
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Commission: 3,120",
  );
  fireEvent.click(screen.getByRole("button", { name: "PC: 3" }));
  expect(onProductCount).toHaveBeenCalledWith(
    expect.objectContaining({ dealerId: 26 }),
    expect.anything(),
  );
  fireEvent.click(screen.getByRole("button", { name: "Sale Details" }));
  expect(onSaleDetails).toHaveBeenCalledWith(
    expect.objectContaining({ dealerId: 26 }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
it("exports readable fields and preserves API zeros and the existing bag-to-ton calculation", () => {
  expect(bagToTon(200)).toBe(10);
  expect(commissionExport([row])[0]["Sales Person"]).toBe("Employee One");
  expect(
    commissionTotals({ commissionTotal: 0, dueLimitTotal: 0 }, [row]),
  ).toEqual(
    expect.objectContaining({
      commissionTotal: 0,
      dueLimit: 0,
      ledgerRunningBalance: 0,
    }),
  );
});
it("prints searched results with applied dates and closes preview on reset", async () => {
  getReport.mockResolvedValue({ data: [row], totals: {} });
  render(<DealerSaleCommissionReport />);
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
  expect(getReport).toHaveBeenCalledWith(
    expect.objectContaining({ categoryId: 5, startDate: "2026-10-01" }),
  );
  expect(getReport).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByTestId("pdf-preview")).not.toBeInTheDocument();
});
