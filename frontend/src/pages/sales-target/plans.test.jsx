import SalesTargetPlanPage from "./SalesTargetPlanPage";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import { afterEach, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import PlanRecordsTable, { PlanStatusCell } from "./PlanRecordsTable";
import { planColumns, planTotals } from "./planColumns";
const { updateStatus, getAll } = vi.hoisted(() => ({
  getAll: vi.fn(),
  updateStatus: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/services/SalesTargetPlanService", () => ({
  default: class {
    getAll = getAll;
    updateStatus = updateStatus;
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
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const plan = {
  id: 7,
  targetCode: "ST7",
  targetName: "November Plan",
  companyId: 3,
  status: "pending",
  periodType: "monthly",
  month: 11,
  year: 2026,
  zones: [
    {
      zoneId: 2,
      targetQty: 10,
      targetBagQty: 2,
      targetWeightKg: 100,
      targetAmount: 500,
      children: [{ employeeId: 29 }],
    },
    {
      zoneId: 4,
      targetQty: 20,
      targetBagQty: 4,
      targetWeightKg: 200,
      targetAmount: 1000,
      children: [{ employeeId: 29 }],
    },
  ],
};
const dropdowns = {
  companies: [{ id: 3, nameEn: "Company Three" }],
  zones: [
    { id: 2, zoneName: "North" },
    { id: 4, zoneName: "South" },
  ],
  employees: [{ employeeId: 29, employeeName: "Person" }],
};
it("retains zone target totals and resolves company, zone and unique employee names", () => {
  expect(planTotals(plan)).toEqual({
    targetQty: 30,
    targetBagQty: 6,
    targetWeightKg: 300,
    targetAmount: 1500,
  });
  const columns = planColumns(dropdowns);
  expect(columns.find((c) => c.key === "people").fields[1].value(plan)).toBe(
    "Person",
  );
  expect(columns.find((c) => c.key === "plan").fields[3].value(plan)).toBe(
    "Company Three",
  );
});
it("opens status from the badge and keeps the existing API signature", async () => {
  const reload = vi.fn();
  render(<PlanStatusCell row={plan} onReload={reload} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Change status for ST7" }),
  );
  fireEvent.click(screen.getAllByRole("radio")[2]);
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(updateStatus).toHaveBeenCalledWith(7, "approved"));
  expect(reload).toHaveBeenCalled();
});
it("keeps actions, status, fixed column totals and server pagination", () => {
  const changePage = vi.fn();
  const openDetails = vi.fn();
  render(
    <PlanRecordsTable
      plans={[plan]}
      meta={{ current_page: 1, per_page: 25, total: 56 }}
      dropdowns={dropdowns}
      changePage={changePage}
      openDetails={openDetails}
    />,
  );
  expect(
    screen
      .getAllByRole("columnheader")
      .slice(0, 2)
      .map((e) => e.textContent),
  ).toEqual(["Actions", "Status"]);
  expect(document.querySelector("tfoot")).toHaveTextContent("1,500");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(openDetails).toHaveBeenCalledWith(7);
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(changePage).toHaveBeenCalledWith(2, 25);
});
it("opens the same status dialog from the three-dot menu", () => {
  render(
    <PlanRecordsTable
      plans={[plan]}
      meta={{ current_page: 1, per_page: 25, total: 1 }}
      dropdowns={dropdowns}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Status" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Update Status" }),
  ).toBeInTheDocument();
});

vi.mock("@/services/CompanyService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/ZoneService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/ProductService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/CategoryService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/UnitService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/EmployeeService", () => ({
  default: class {
    getSalesEmpList = async () => [];
  },
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ dataSource }) => <div>Print plans: {dataSource.total}<button onClick={() => dataSource.fetchPage(2, 25)}>Load print page 2</button></div>,
}));
it("passes filtered pagination to the shared print viewer", async () => {
  getAll.mockImplementation(async (params) =>
    params.limit === 200
      ? { data: [{ ...plan, id: params.page }], meta: { last_page: 2 } }
      : { data: [plan], meta: { current_page: 1, per_page: 25, total: 1 } },
  );
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/sales-target-plans"]}>
        <SalesTargetPlanPage />
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByText("1 records");
  fireEvent.click(screen.getByRole("button", { name: "Print Targets" }));
  await screen.findByText("Print plans: 1");
  fireEvent.click(screen.getByRole("button", {name: "Load print page 2"}));
  expect(getAll).toHaveBeenLastCalledWith(expect.objectContaining({page: 2, limit: 25, year: new Date().getFullYear(), search: ""}));
  expect(getAll.mock.calls[0][0].limit).toBe(25);
});
