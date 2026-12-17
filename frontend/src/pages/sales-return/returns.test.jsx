import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SalesReturnIndex from "./SalesReturnIndex";
import { returnExport } from "./returnColumns";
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
vi.mock("@/services/SalesReturnService", () => ({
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
vi.mock("@/services/SalesOrderService", () => ({
  default: class {
    getOrderList = async () => [];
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
  sectorLabel: (row) => row.name,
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
  saleReturnId: "BK001",
  bookingPoint: { name: "Farm Office" },
  dealer: {
    dealerCode: "DL1",
    tradeName: "Dealer One",
    phone: "01700000000",
    zoneName: "North",
  },
  employeeName: "Employee One",
  bookingDate: "2026-11-01",
  invoiceDate: "2026-11-02",
  totalReturnAmount: 100,
  advanceAmount: 20,
  discount: 5,
  discountType: "percent",
  bookingType: "cash",
  isBookingMoney: "Yes",
  note: "Booking note",
  status: "pending",
  sales_return_details: [
    {
      product: { productName: "Egg" },
      unit: { name: "PCS" },
      rQty: 10,
      salePrice: 10,
      note: "Item note",
    },
  ],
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
      <SalesReturnIndex />
    </MemoryRouter>,
  );
it("keeps return fields, server pagination and applied filters when changing pages", async () => {
  open();
  await screen.findByText("BK001");
  expect(document.querySelector("tbody")).toHaveTextContent(
    "Egg (PCS): Sold 0, Returned 10; Trade 0.00, Sale 10.00, Total 100.00; Note: Item note",
  );
  expect(document.querySelector("tfoot")).toHaveTextContent(
    "Total (this page)",
  );
  fireEvent.change(screen.getByPlaceholderText("SaleReturn Id"), {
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
      expect.any(String),
      2,
      25,
    ),
  );
});
it("opens fetched return details with product lines and print", async () => {
  open();
  await screen.findByText("BK001");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByRole("button", { name: "Print details" });
  expect(api.getOne).toHaveBeenCalledWith(1);
  expect(screen.getByRole("dialog")).toHaveTextContent("Item note");
  expect(screen.getByRole("dialog")).toHaveTextContent("Authorized By");
  expect(returnExport([row])[0]["Total Return Amount"]).toBe("100.00");
});
it("updates return status from the themed radio-card dialog and reloads the page", async () => {
  api.updateStatus.mockResolvedValue({ success: true });
  open();
  await screen.findByText("BK001");
  fireEvent.click(
    screen.getByRole("button", { name: "Change sales return status" }),
  );
  expect(screen.getByRole("dialog")).toHaveTextContent(
    "Update Sales Return Status",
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
    target: { value: "saleReturnId" },
  });
  fireEvent.change(screen.getByPlaceholderText("SaleReturn Id"), {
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
    screen.getByRole("button", { name: "Change sales return status" }),
  );
  fireEvent.click(screen.getByRole("radio", { name: "Approved" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(api.getAll).toHaveBeenCalledTimes(2));
  expect(screen.getByRole("table")).toBe(table);
  expect(
    screen.getByRole("progressbar", { name: "Updating sales returns" }),
  ).toBeVisible();
  expect(screen.getByText("BK001")).toBeVisible();
  expect(screen.getByRole("button", { name: "Search" })).toBeEnabled();
  expect(screen.getByLabelText("Sort this page by")).toHaveValue(
    "saleReturnId",
  );
  expect(screen.getByPlaceholderText("SaleReturn Id")).toHaveValue(
    "Draft filter",
  );
  finishRefresh({ mergedData: [{ ...row, status: "approved" }], total: 51 });
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Change sales return status" }),
    ).toHaveTextContent(/approved/i),
  );
  expect(screen.getByRole("table")).toBe(table);
  expect(
    screen.queryByRole("progressbar", { name: "Updating sales returns" }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText("Sort this page by")).toHaveValue(
    "saleReturnId",
  );
});
it("does not update the return when SweetAlert confirmation is cancelled", async () => {
  Swal.fire.mockResolvedValue({ isConfirmed: false });
  open();
  await screen.findByText("BK001");
  fireEvent.click(
    screen.getByRole("button", { name: "Change sales return status" }),
  );
  fireEvent.click(screen.getByRole("radio", { name: "Approved" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Update Status" })).toBeEnabled(),
  );
  expect(Swal.fire).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Update sales return status?",
      text: "BK001 will be marked Approved. Are you sure?",
      showCancelButton: true,
    }),
  );
  expect(api.updateStatus).not.toHaveBeenCalled();
  expect(api.getAll).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
it("opens status from Actions and keeps the dialog open when updating fails", async () => {
  api.updateStatus.mockRejectedValue(new Error("Return cannot be declined"));
  open();
  await screen.findByText("BK001");
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Status" }));
  fireEvent.click(screen.getByRole("radio", { name: "Declined" }));
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Return cannot be declined",
  );
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(api.getAll).toHaveBeenCalledTimes(1);
});
it("opens options before fetching any large report and only loads the selected part", async () => {
  api.getAll.mockResolvedValueOnce({ mergedData: [row], total: 1001 });
  open();
  await screen.findByText("BK001");
  api.getAll.mockImplementation(async (...args) => ({
    mergedData: Array.from({ length: 25 }, (_, index) => ({
      ...row,
      id: (args[8] - 1) * 25 + index + 1,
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
    Math.max(...api.getAll.mock.calls.slice(1).map((args) => args[8])),
  ).toBe(20);
});
