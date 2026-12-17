import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import FeedSalesReturnIndex from "./FeedSalesReturnIndex";
import FeedSalesReturnService from "@/services/FeedSalesReturnService";
import FeedOrderService from "@/services/FeedOrderService";
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";

const dispatch = vi.hoisted(() => vi.fn());
vi.mock("react-redux", () => ({
  useDispatch: () => dispatch,
  useSelector: (select) =>
    select({ auth: { user: JSON.parse(localStorage.getItem("user")) } }),
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ dataSource, recordTables }) => (
    <button type="button" onClick={() => dataSource.fetchPage(2, 25)}>
      Load next print page ({recordTables[0].columns.length} item columns)
    </button>
  ),
}));

afterEach(() => {
  localStorage.removeItem("user");
  vi.restoreAllMocks();
});

it("shows return items, refreshes status with applied filters, and passes those filters to print", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({
      permissions: [
        "feedSalesReturn.read",
        "feedSalesReturn.approved",
        "feedSalesReturn.print",
      ],
    }),
  );
  vi.spyOn(FeedOrderService.prototype, "getFeedOrderList").mockResolvedValue(
    [],
  );
  vi.spyOn(DealerService.prototype, "getFeedDealList").mockResolvedValue([]);
  vi.spyOn(
    ProductService.prototype,
    "getChildCateProApproveList",
  ).mockResolvedValue([]);
  vi.spyOn(
    ChildCategoryService.prototype,
    "getFeedChildCateList",
  ).mockResolvedValue([]);
  const row = {
    id: 12,
    saleReturnId: "FR-12",
    status: "pending",
    totalReturnAmount: "1,200",
    sales_return_details: [
      {
        product: { productName: "Layer Feed" },
        rBagQty: 2,
        rQty: 100,
        note: "Ready",
      },
    ],
  };
  const list = vi
    .spyOn(FeedSalesReturnService.prototype, "getAll")
    .mockResolvedValue({ mergedData: [row], total: 51 });
  const detail = vi
    .spyOn(FeedSalesReturnService.prototype, "getOne")
    .mockResolvedValue(row);
  const update = vi
    .spyOn(FeedSalesReturnService.prototype, "updateStatus")
    .mockResolvedValue({});
  render(
    <MemoryRouter>
      <FeedSalesReturnIndex />
    </MemoryRouter>,
  );
  await screen.findByText("FR-12");
  expect(
    screen.queryByText("Layer Feed", { exact: true }),
  ).not.toBeInTheDocument();
  expect(screen.getByText(/Layer Feed ·/)).toBeVisible();
  const expand = screen.getByRole("button", {
    name: "Toggle return items for FR-12",
  });
  fireEvent.click(expand);
  expect(expand).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText("Layer Feed")).toBeVisible();
  expect(screen.getByText("Ready")).toBeVisible();
  fireEvent.click(expand);
  expect(
    screen.queryByText("Layer Feed", { exact: true }),
  ).not.toBeInTheDocument();
  expect(screen.getByText(/Layer Feed ·/)).toBeVisible();
  const input = screen.getByRole("textbox", { name: "Return ID" });
  fireEvent.change(input, { target: { value: "FR-12" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  const applied = list.mock.calls[1].slice(0, 8);
  expect(applied[0]).toBe("FR-12");

  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(
    await within(screen.getByRole("dialog")).findByText("Ready"),
  ).toBeVisible();
  expect(detail).toHaveBeenCalledWith(12);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Change feed sales return status" }),
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("radio", { name: "approved" }));
  fireEvent.click(dialog.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(update).toHaveBeenCalledWith(12, "approved");
  expect(list.mock.calls[2]).toEqual([...applied, 1, 25]);

  fireEvent.click(
    screen.getByRole("button", { name: "Print Feed Sales Returns" }),
  );
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Load next print page (7 item columns)",
    }),
  );
  expect(list.mock.calls[3]).toEqual([...applied, 2, 25]);
});
