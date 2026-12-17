import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import EpLedgerIndex from "./EpLedgerIndex";
import LedgerView from "./LedgerView";
import { ledgerExport } from "./ledgerColumns";
import Swal from "sweetalert2";
vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn(), getContainer: () => null },
}));
const api = vi.hoisted(() => ({
  getAll: vi.fn(),
  getOne: vi.fn(),
  delete: vi.fn(),
  updateStatus: vi.fn(),
}));
vi.mock("@/services/EpLedgerService", () => ({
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
    getSecList = async () => [];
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
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data, columns }) => (
    <div data-testid="pdf-preview">
      {data.length} PDF records{" "}
      {columns.map((column) => column.label).join(" ")}
    </div>
  ),
}));

const row = {
  id: 9,
  sector: { id: 5, name: "Farm Office" },
  product: { id: 8, productName: "Egg" },
  date: "2026-11-01",
  transactionId: "TR001",
  trType: "Sector Production",
  qty: 100,
  lockQty: 10,
  closingBalance: 500,
  remarks: "Received stock",
  appBy: "Manager",
  status: "approved",
};
beforeEach(() => {
  Object.values(api).forEach((mock) => mock.mockReset());
  api.getAll.mockResolvedValue({ mergedData: [row], total: 31 });
  api.getOne.mockResolvedValue(row);
});
afterEach(cleanup);
const open = () =>
  render(
    <MemoryRouter>
      <EpLedgerIndex />
    </MemoryRouter>,
  );
it("keeps closing stock and quantities from API without recalculating balances", async () => {
  open();
  await screen.findByText("TR001");
  expect(document.querySelector("tbody")).toHaveTextContent("500.00");
  expect(document.querySelector("tbody")).toHaveTextContent("10.00");
  expect(ledgerExport([row])[0]["Closing Balance"]).toBe("500.00");
});
it("preserves mounted table and applied filters during reload and pagination", async () => {
  open();
  await screen.findByText("TR001");
  const table = screen.getByRole("table");
  let finish;
  api.getAll.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Reload table" }));
  expect(
    screen.getByRole("progressbar", { name: "Updating egg production ledger" }),
  ).toBeVisible();
  expect(screen.getByRole("table")).toBe(table);
  finish({ mergedData: [row], total: 31 });
  await waitFor(() =>
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument(),
  );
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  await waitFor(() =>
    expect(api.getAll).toHaveBeenLastCalledWith(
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
it("opens fetched ledger details with print", async () => {
  render(<LedgerView row={row} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByRole("button", { name: "Print details" });
  expect(api.getOne).toHaveBeenCalledWith(9);
  expect(screen.getByRole("dialog")).toHaveTextContent("Received stock");
});
it("opens print options and previews the current page without another request", async () => {
  open();
  await screen.findByText("TR001");
  fireEvent.click(screen.getByRole("button", { name: "Print" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Records to print");
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "1 PDF records",
  );
  expect(api.getAll).toHaveBeenCalledTimes(1);
});
it("loads only one PDF part at a time and preserves duplicate ledger records", async () => {
  api.getAll.mockImplementation(async (...args) => ({
    total: 1001,
    mergedData: Array.from(
      { length: Math.min(args[7], 1001 - (args[6] - 1) * args[7]) },
      (_, index) => ({
        ...row,
        id: 9,
        transactionId: `TR${(args[6] - 1) * args[7] + index + 1}`,
      }),
    ),
  }));
  open();
  await screen.findByText("TR1");
  fireEvent.click(screen.getByRole("button", { name: "Print" }));
  fireEvent.click(screen.getByRole("radio", { name: "All records" }));
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "500 PDF records",
  );
  expect(Math.max(...api.getAll.mock.calls.map((args) => args[6]))).toBe(17);
  fireEvent.change(screen.getByRole("combobox", { name: "PDF Part" }), {
    target: { value: "2" },
  });
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "1 PDF records",
  );
  expect(api.getAll).toHaveBeenLastCalledWith(
    "",
    "",
    "",
    "",
    "",
    expect.any(String),
    34,
    30,
  );
});
it("validates range and retrieves only requested record positions", async () => {
  api.getAll.mockResolvedValueOnce({ mergedData: [row], total: 100 });
  open();
  await screen.findByText("TR001");
  fireEvent.click(screen.getByRole("button", { name: "Print" }));
  fireEvent.click(screen.getByRole("radio", { name: "Record range" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "From record" }), {
    target: { value: "31" },
  });
  fireEvent.change(screen.getByRole("spinbutton", { name: "To record" }), {
    target: { value: "30" },
  });
  expect(
    screen.getByRole("button", { name: "Generate Preview" }),
  ).toBeDisabled();
  fireEvent.change(screen.getByRole("spinbutton", { name: "To record" }), {
    target: { value: "32" },
  });
  api.getAll.mockResolvedValueOnce({
    mergedData: Array.from({ length: 30 }, (_, index) => ({
      ...row,
      id: index + 31,
    })),
    total: 100,
  });
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(await screen.findByTestId("pdf-preview")).toHaveTextContent(
    "2 PDF records",
  );
  expect(api.getAll).toHaveBeenLastCalledWith(
    "",
    "",
    "",
    "",
    "",
    expect.any(String),
    2,
    30,
  );
});
