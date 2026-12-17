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
import AchievementTable from "./AchievementTable";
import ReportPage from "./SalesTargetPlanReportPage";
import { achievementRows, achievementPrintRows } from "./achievementColumns";
const { getAchievementReport } = vi.hoisted(() => ({
  getAchievementReport: vi.fn(),
}));
vi.mock("@/services/SalesTargetPlanService", () => ({
  default: class {
    getAll = async () => ({ data: [{ id: 1, targetName: "Plan One" }] });
    getAchievementReport = getAchievementReport;
  },
}));
vi.mock("@/services/ZoneService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/EmployeeService", () => ({
  default: class {
    getSalesEmpList = async () => [];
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
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data }) => <div>Print rows: {data.length}</div>,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const totals = {
  targetTon: 80,
  soldBagQty: 30,
  returnBagQty: 5,
  achievementBagQty: 25,
  achievementTon: 1.25,
  achievementPercent: 12.5,
  honorarium: 200,
};
const report = {
  plan: { id: 1, targetName: "Plan One", month: 11, year: 2026 },
  zones: [
    {
      zoneId: 2,
      zoneName: "North",
      savedZoneTargetTon: 90,
      totals,
      employees: Array.from({ length: 26 }, (_, i) => ({
        employeeId: i + 1,
        employeeName: `Officer ${i + 1}`,
        designationName: "Sales Officer",
        targetTon: 3,
        soldBagQty: 2,
        returnBagQty: 0,
        achievementBagQty: 2,
        achievementTon: 0.1,
        achievementPercent: 10,
        honorarium: 7,
      })),
    },
  ],
  grandTotal: totals,
};
it("preserves server zone totals and grand totals in the complete print dataset", () => {
  expect(achievementRows(report)).toHaveLength(26);
  const printed = achievementPrintRows(report);
  expect(printed).toHaveLength(28);
  expect(printed[26]).toMatchObject({
    employeeName: "North Total",
    targetTon: 80,
    zoneTarget: 90,
  });
  expect(printed[27]).toMatchObject({
    employeeName: "Grand Total",
    achievementPercent: 12.5,
  });
});
it("paginates employee rows with sticky totals and printable details", () => {
  render(<AchievementTable report={report} />);
  expect(screen.queryByText("Officer 26")).toBeNull();
  expect(document.querySelector("tfoot")).toHaveTextContent("12.5%");
  fireEvent.click(screen.getAllByRole("button", { name: "Row actions" })[0]);
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(screen.getByText("Officer 26")).toBeInTheDocument();
  expect(screen.getByText("North Total")).toBeInTheDocument();
});
it("keeps search API arguments and prints all employees, subtotals and grand total", async () => {
  getAchievementReport.mockResolvedValue({ data: report });
  const store = configureStore({
    reducer: () => ({ auth: { isAuth: true }, layout: { darkMode: false } }),
  });
  render(
    <Provider store={store}>
      <ReportPage />
    </Provider>,
  );
  await screen.findByRole("option", { name: /Plan One/ });
  fireEvent.change(screen.getAllByRole("combobox")[0], {
    target: { value: "1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("26 records");
  expect(getAchievementReport).toHaveBeenCalledWith({
    targetPlanId: "1",
    zoneId: "",
    employeeId: "",
  });
  fireEvent.click(screen.getByRole("button", { name: "Print Report" }));
  await screen.findByText("Print rows: 28");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.queryByText("Print rows: 28")).toBeNull();
});
