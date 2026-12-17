import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import StockAdjustmentIndex from "./StockAdjustmentIndex";
import StockAdjustmentService from "@/services/StockAdjustmentService";
import SectorService from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";

const dispatch = vi.hoisted(() => vi.fn());

vi.mock("react-redux", () => ({
  useDispatch: () => dispatch,
  useSelector: (select) =>
    select({ auth: { user: JSON.parse(localStorage.getItem("user")) } }),
}));

afterEach(() => {
  localStorage.removeItem("user");
  vi.restoreAllMocks();
});

it("shows all product lines and uses the adjustment ID for status and details", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({
      permissions: [
        "stockAdjustment.read",
        "stockAdjustment.approved",
        "stockAdjustment.delete",
      ],
    }),
  );
  vi.spyOn(SectorService.prototype, "getSecList").mockResolvedValue([]);
  vi.spyOn(
    ProductService.prototype,
    "getChildCateProApproveList",
  ).mockResolvedValue([]);
  vi.spyOn(
    ChildCategoryService.prototype,
    "getChildCateList",
  ).mockResolvedValue([]);
  const rows = [
    {
      id: 11,
      adjId: "AD-7",
      product: { shortName: "Brown Egg" },
      adjQty: "8",
      status: "pending",
    },
    {
      id: 12,
      adjId: "AD-7",
      product: { shortName: "White Egg" },
      adjQty: "2",
      status: "pending",
    },
  ];
  const list = vi
    .spyOn(StockAdjustmentService.prototype, "getAll")
    .mockResolvedValue({ mergedData: rows, total: 2 });
  const detail = vi
    .spyOn(StockAdjustmentService.prototype, "getOne")
    .mockResolvedValue(rows);
  const update = vi
    .spyOn(StockAdjustmentService.prototype, "updateStatus")
    .mockResolvedValue({});
  const remove = vi
    .spyOn(StockAdjustmentService.prototype, "delete")
    .mockResolvedValue({});
  render(
    <MemoryRouter>
      <StockAdjustmentIndex />
    </MemoryRouter>,
  );
  await screen.findByText("Brown Egg");
  expect(screen.getByText("White Egg")).toBeVisible();
  const input = screen.getByRole("textbox", { name: "Adjustment ID" });
  fireEvent.change(input, { target: { value: "AD-7" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  const openAction = (label) => {
    fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
    fireEvent.click(screen.getByRole("button", { name: label, exact: true }));
  };
  openAction("View");
  const view = within(screen.getByRole("dialog"));
  expect(await view.findByText("White Egg")).toBeVisible();
  expect(detail).toHaveBeenCalledWith("AD-7");
  fireEvent.keyDown(screen.getByRole("dialog"), {
    key: "Escape",
  });
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );

  openAction("Status");
  const status = within(screen.getByRole("dialog"));
  fireEvent.click(status.getByRole("radio", { name: "approved" }));
  fireEvent.click(status.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(update).toHaveBeenCalledWith("AD-7", "approved");
  expect(list.mock.calls[2]).toEqual(list.mock.calls[1]);

  openAction("Delete");
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Delete" }),
  );
  await waitFor(() => expect(list).toHaveBeenCalledTimes(4));
  expect(remove).toHaveBeenCalledWith(11);
});
