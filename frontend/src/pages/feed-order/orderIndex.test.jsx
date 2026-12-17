import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import FeedOrderIndex from "./FeedOrderIndex";
import FeedOrderService from "@/services/FeedOrderService";
import FeedBookingService from "@/services/FeedBookingService";
import DealerService from "@/services/DealerService";
import EmployeeService from "@/services/EmployeeService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import SectorService from "@/services/SectorService";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService";

vi.mock("react-redux", () => ({
  useDispatch: () => dispatch,
  useSelector: (select) =>
    select({ auth: { user: JSON.parse(localStorage.getItem("user")) } }),
}));
const dispatch = vi.hoisted(() => vi.fn());
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ recordTables }) => (
    <div>
      {recordTables
        .map(
          (table) =>
            `${table.label}: ${table.columns.map((column) => column.label).join(", ")}`,
        )
        .join(" | ")}
    </div>
  ),
}));
afterEach(() => {
  localStorage.removeItem("user");
  vi.restoreAllMocks();
});

it("preserves sales permissions, net totals and dealer payment context", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({
      permissions: [
        "feedOrder.approved",
        "feedOrder.salesDetails",
        "feedOrder.salesReturns",
        "feedOrder.print",
      ],
    }),
  );
  vi.spyOn(FeedBookingService.prototype, "getFeedBookList").mockResolvedValue(
    [],
  );
  vi.spyOn(DealerService.prototype, "getFeedDealList").mockResolvedValue([]);
  vi.spyOn(EmployeeService.prototype, "getSalesEmpList").mockResolvedValue([]);
  vi.spyOn(
    ProductService.prototype,
    "getChildCateProApproveList",
  ).mockResolvedValue([]);
  vi.spyOn(
    ChildCategoryService.prototype,
    "getFeedChildCateList",
  ).mockResolvedValue([]);
  vi.spyOn(
    SectorService.prototype,
    "getSalesPointFilterList",
  ).mockResolvedValue([]);
  const dealerBalance = vi
    .spyOn(DealerService.prototype, "getDealerBalance")
    .mockResolvedValue({ balance: 100 });
  const payments = vi
    .spyOn(PaymentReceiveInfoService.prototype, "getDealerPaymentStatusSummary")
    .mockResolvedValue({ pendingAmount: 20 });
  const row = {
    id: 19,
    feedId: "FO-19",
    status: "pending",
    totalAmount: 200,
    dueAmount: 100,
    dealer: { id: 8, tradeName: "Main Dealer" },
    feed_details: [{ product: { productName: "Broiler Feed" }, salePrice: 90 }],
    feed_returns: [
      { product: { productName: "Returned Feed" }, return_amount: 25 },
    ],
  };
  const list = vi
    .spyOn(FeedOrderService.prototype, "getAll")
    .mockResolvedValue({
      mergedData: [row],
      total: 1,
      approvedOrdersCount: 3,
      uniqueSellingDealers: 2,
    });
  const update = vi
    .spyOn(FeedOrderService.prototype, "updateStatus")
    .mockResolvedValue({});
  render(
    <MemoryRouter>
      <FeedOrderIndex />
    </MemoryRouter>,
  );
  await screen.findByText("FO-19");
  expect(list.mock.calls[0].slice(0, 11)).toEqual(Array(11).fill(""));
  expect(screen.getByLabelText(/end date/i)).toHaveValue("");
  expect(screen.getByText("Approved Orders: 3")).toBeVisible();
  expect(screen.getByText("200.00 − 25.00 = 175.00")).toBeVisible();
  expect(
    screen.getByRole("columnheader", { name: "Sales Details" }),
  ).toBeVisible();
  expect(screen.getByText(/Broiler Feed ·/)).toBeVisible();
  expect(
    screen.queryByText("Broiler Feed", { exact: true }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("columnheader", { name: "Delivery" })).toBeVisible();
  expect(screen.getByText("Driver:")).toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "Toggle order items for FO-19" }),
  );
  expect(screen.getByText("Broiler Feed")).toBeVisible();
  expect(screen.getByText("Returned Feed")).toBeVisible();
  expect(
    screen.getByRole("columnheader", { name: "Other Order Details" }),
  ).toBeVisible();
  expect(
    screen.queryByRole("heading", { name: "Delivery" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("columnheader", { name: "Sale Price" }),
  ).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Status", exact: true }));
  const dialog = within(screen.getByRole("dialog"));
  await dialog.findByText("Pending Receive");
  expect(dealerBalance).toHaveBeenCalledWith(8);
  expect(payments).toHaveBeenCalledWith(8);
  fireEvent.click(dialog.getByRole("radio", { name: "approved" }));
  fireEvent.click(dialog.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  expect(update).toHaveBeenCalledWith(19, "approved");
  expect(list.mock.calls[0]).toHaveLength(13);

  fireEvent.click(screen.getByRole("button", { name: "Print Feed Orders" }));
  const preview = await screen.findByText(/Sales Details: Product/);
  expect(preview).toHaveTextContent("Returns: Product");
  expect(preview).not.toHaveTextContent("Sale Price");
});
