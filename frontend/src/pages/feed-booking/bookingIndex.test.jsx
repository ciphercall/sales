import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import FeedBookingIndex from "./FeedBookingIndex";
import FeedBookingService from "@/services/FeedBookingService";
import SectorService from "@/services/SectorService";
import DealerService from "@/services/DealerService";
import EmployeeService from "@/services/EmployeeService";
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

it("shows booking items, refreshes status with applied filters, and passes those filters to print", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({
      permissions: [
        "feedBooking.read",
        "feedBooking.approved",
        "feedBooking.print",
      ],
    }),
  );
  vi.spyOn(
    SectorService.prototype,
    "getSalesPointFilterList",
  ).mockResolvedValue([]);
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
  const row = {
    id: 12,
    bookingId: "FB-12",
    status: "pending",
    totalAmount: "1,200",
    feed_bookings: [
      {
        product: { productName: "Layer Feed" },
        bagQty: 2,
        bookingQty: 100,
        noteDetails: "Ready",
      },
    ],
  };
  const list = vi
    .spyOn(FeedBookingService.prototype, "getAll")
    .mockResolvedValue({ mergedData: [row], total: 51 });
  const detail = vi
    .spyOn(FeedBookingService.prototype, "getOne")
    .mockResolvedValue(row);
  const update = vi
    .spyOn(FeedBookingService.prototype, "updateStatus")
    .mockResolvedValue({});
  render(
    <MemoryRouter>
      <FeedBookingIndex />
    </MemoryRouter>,
  );
  await screen.findByText("FB-12");
  expect(screen.queryByText("Layer Feed")).not.toBeInTheDocument();
  const expand = screen.getByRole("button", {
    name: "Toggle booking items for FB-12",
  });
  fireEvent.click(expand);
  expect(expand).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByText("Layer Feed")).toBeVisible();
  expect(screen.getByText("Ready")).toBeVisible();
  fireEvent.click(expand);
  expect(screen.queryByText("Layer Feed")).not.toBeInTheDocument();
  const input = screen.getByRole("textbox", { name: "Booking ID" });
  fireEvent.change(input, { target: { value: "FB-12" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  const applied = list.mock.calls[1].slice(0, 9);
  expect(applied[0]).toBe("FB-12");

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
    screen.getByRole("button", { name: "Change feed booking status" }),
  );
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("radio", { name: "approved" }));
  fireEvent.click(dialog.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(update).toHaveBeenCalledWith(12, "approved");
  expect(list.mock.calls[2]).toEqual([...applied, 1, 50]);

  fireEvent.click(screen.getByRole("button", { name: "Print Feed Bookings" }));
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Load next print page (6 item columns)",
    }),
  );
  expect(list.mock.calls[3]).toEqual([...applied, 2, 25]);
});
