import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import FarmEggProductionIndex from "./FarmEggProductionIndex";
import { productionExport } from "./productionColumns";
import Swal from "sweetalert2";
vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn(), getContainer: () => null },
}));
const api = vi.hoisted(() => ({
  getAll: vi.fn(),
  getOne: vi.fn(),
  delete: vi.fn(),
  updateStatus: vi.fn(),
  updateMultiStatus: vi.fn(),
}));
vi.mock("@/services/FarmEggProductionService", () => ({
  default: class {
    constructor() {
      Object.assign(this, api);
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
vi.mock("@/services/FlockService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    getEggDealList = async () => [];
  },
}));
vi.mock("@/services/SectorService", () => ({
  default: class {
    getFarmList = async () => [];
  },
  sectorLabel: (row) => row?.name,
}));
vi.mock("@/services/EmployeeService", () => ({
  default: class {
    getSalesEmpList = async () => [];
  },
}));
vi.mock("@/services/ProductService", () => ({
  default: class {
    getChildCateProApproveList = async () => [];
  },
}));
vi.mock("@/services/ChildCategoryService", () => ({
  default: class {
    getChildCateList = async () => [];
  },
}));
vi.mock("@/components/ui/TablePdfViewer", async () => {
  const { default: Server } = await import(
    "@/components/ui/ServerPrintPreview"
  );
  const Preview = ({ data, columns }) => (
    <div data-testid="pdf-preview">
      {data.length} PDF records{" "}
      {columns.map((column) => column.label).join(" ")}
    </div>
  );
  return {
    default: (props) =>
      props.dataSource ? (
        <Server
          {...props}
          renderPreview={(partProps) => <Preview {...partProps} />}
        />
      ) : (
        <Preview {...props} />
      ),
  };
});
const row = {
  id: 1,
  productionId: "BK001",
  product: { id: 8, productName: "Egg" },
  sector: { id: 5, name: "Farm Office" },
  flock: { id: 2, flockName: "Flock A" },
  flockTotal: 100,
  qty: 80,
  date: "2026-11-01",
  note: "Production note",
  status: "pending",
  crBy: "Admin",
  appBy: "Manager",
};
beforeEach(() => {
  Swal.fire.mockReset().mockResolvedValue({ isConfirmed: true });
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getAll.mockResolvedValue({ mergedData: [row], total: 51 });
  api.getOne.mockResolvedValue(row);
});
afterEach(cleanup);
const open = () =>
  render(
    <MemoryRouter>
      <FarmEggProductionIndex />
    </MemoryRouter>,
  );
it("keeps production fields, server pagination and applied filters when changing pages", async () => {
  open();
  await screen.findByText("BK001");
  expect(document.querySelector("tbody")).toHaveTextContent("Flock A");
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Total Quantity (this page)",
  );
  fireEvent.change(screen.getByPlaceholderText("Production Id"), {
    target: { value: "UNAPPLIED" },
  });
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  await waitFor(() =>
    expect(api.getAll).toHaveBeenLastCalledWith(
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      expect.any(String),
      2,
      30,
    ),
  );
});
it("opens fetched production details and print", async () => {
  open();
  await screen.findByText("BK001");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByRole("button", { name: "Print details" });
  expect(api.getOne).toHaveBeenCalledWith(1);
  expect(screen.getByRole("dialog")).toHaveTextContent("Production note");
  expect(screen.getByRole("dialog")).toHaveTextContent("Authorized By");
  expect(productionExport([row])[0]["Quantity"]).toBe("80.00");
});
it("updates production status from the themed radio-card dialog and reloads the page", async () => {
  api.updateStatus.mockResolvedValue({ success: true });
  open();
  await screen.findByText("BK001");
  fireEvent.click(
    screen.getByRole("button", { name: "Change farm production status" }),
  );
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "Update Farm Egg Production Status",
  );
  expect(screen.getByRole("radio", { name: "Pending" })).toBeChecked();
  fireEvent.click(screen.getByRole("radio", { name: "Approved" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() =>
    expect(api.updateStatus).toHaveBeenCalledWith(1, "approved"),
  );
  await waitFor(() => expect(api.getAll).toHaveBeenCalledTimes(2));
});
it("keeps the mounted table, sorting and filter drafts visible during status refresh", async () => {
  api.updateStatus.mockResolvedValue({ success: true });
  open();
  await screen.findByText("BK001");
  const table = screen.getByRole("table");
  fireEvent.change(screen.getByLabelText("Sort this page by"), {
    target: { value: "productionId" },
  });
  fireEvent.change(screen.getByPlaceholderText("Production Id"), {
    target: { value: "Draft filter" },
  });
  let finishRefresh;
  api.getAll.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishRefresh = resolve;
      }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Change farm production status" }),
  );
  fireEvent.click(screen.getByRole("radio", { name: "Approved" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(api.getAll).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("table")).toBe(table);
  expect(
    screen.getByRole("progressbar", { name: "Updating farm productions" }),
  ).toBeVisible();
  expect(screen.getByText("BK001")).toBeVisible();
  expect(screen.getByRole("button", { name: "Search" })).toBeEnabled();
  expect(screen.getByLabelText("Sort this page by")).toHaveValue(
    "productionId",
  );
  expect(screen.getByPlaceholderText("Production Id")).toHaveValue(
    "Draft filter",
  );
  finishRefresh({ mergedData: [{ ...row, status: "approved" }], total: 51 });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Change farm production status" }),
    ).toHaveTextContent(/approved/i),
  );
  expect(screen.getByRole("table")).toBe(table);
  expect(
    screen.queryByRole("progressbar", { name: "Updating farm productions" }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText("Sort this page by")).toHaveValue(
    "productionId",
  );
});
it("does not update the production when SweetAlert confirmation is cancelled", async () => {
  Swal.fire.mockResolvedValue({ isConfirmed: false });
  open();
  await screen.findByText("BK001");
  fireEvent.click(
    screen.getByRole("button", { name: "Change farm production status" }),
  );
  fireEvent.click(screen.getByRole("radio", { name: "Approved" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Update Status" })).toBeEnabled(),
  );
  expect(Swal.fire).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Update farm production status?",
      text: "BK001 will be marked Approved. Are you sure?",
      showCancelButton: true,
    }),
  );
  expect(api.updateStatus).not.toHaveBeenCalled();
  expect(api.getAll).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
it("opens status from Actions and keeps the dialog open when updating fails", async () => {
  api.updateStatus.mockRejectedValue(
    new Error("Production cannot be declined"),
  );
  open();
  await screen.findByText("BK001");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Status" }));
  fireEvent.click(screen.getByRole("radio", { name: "Declined" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Production cannot be declined",
  );
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(api.getAll).toHaveBeenCalledTimes(1);
});
it("opens options before fetching any large report and only loads the selected part", async () => {
  api.getAll.mockResolvedValueOnce({ mergedData: [row], total: 1001 });
  open();
  await screen.findByText("BK001");
  api.getAll.mockImplementation(async (...args) => ({
    mergedData: Array.from({ length: 30 }, (_, index) => ({
      ...row,
      id: (args[9] - 1) * 30 + index + 1,
    })),
    total: 1001,
  }));
  fireEvent.click(screen.getByRole("button", { name: "Print" }));
  await screen.findByRole("dialog");
  expect(api.getAll).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("radio", { name: "All records" }));
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "500 PDF records",
  );
  expect(
    Math.max(...api.getAll.mock.calls.slice(1).map((args) => args[9])),
  ).toBe(17);
});

it("confirms bulk updates and preserves current list during refresh", async () => {
  api.updateMultiStatus.mockResolvedValue({ success: true });
  open();
  await screen.findByText("BK001");
  fireEvent.click(screen.getByRole("checkbox", { name: "Select record 1" }));
  const select = screen
    .getByText("Multi Select Status")
    .parentElement.querySelector("select");
  fireEvent.change(select, { target: { value: "approved" } });
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() =>
    expect(api.updateMultiStatus).toHaveBeenCalledWith({
      ids: [1],
      status: "approved",
    }),
  );
  await waitFor(() => expect(api.getAll).toHaveBeenCalledTimes(2));
  expect(screen.getByText("BK001")).toBeVisible();
});

it("does not change bulk statuses when confirmation is cancelled", async () => {
  Swal.fire.mockResolvedValue({ isConfirmed: false });
  open();
  await screen.findByText("BK001");
  fireEvent.click(screen.getByRole("checkbox", { name: "Select record 1" }));
  const select = screen
    .getByText("Multi Select Status")
    .parentElement.querySelector("select");
  fireEvent.change(select, { target: { value: "approved" } });
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(Swal.fire).toHaveBeenCalled());
  expect(api.updateMultiStatus).not.toHaveBeenCalled();
  expect(api.getAll).toHaveBeenCalledTimes(1);
});
