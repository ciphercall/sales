import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import EggReceiveIndex from "./EggReceiveIndex";
import EggReceiveService from "@/services/EggReceiveService";
import SectorService from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";

vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (select) =>
    select({
      auth: { user: JSON.parse(localStorage.getItem("user")) },
      layout: {},
    }),
}));

vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ dataSource, onCancel, recordTables }) => (
    <button type="button" onClick={onCancel}>
      Close preview for {dataSource.total} records (
      {recordTables[0].columns.length} detail columns)
    </button>
  ),
}));

afterEach(() => {
  localStorage.removeItem("user");
  vi.restoreAllMocks();
});

it("keeps the applied receive filters when refreshing after a status change and clears them on reset", async () => {
  localStorage.setItem(
    "user",
    JSON.stringify({
      permissions: ["eggReceive.approved", "eggReceive.print"],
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
  const row = {
    id: 12,
    recId: "ER-12",
    status: "pending",
    recStore: { name: "Central Store" },
    details: [
      {
        product: { productName: "Brown Egg" },
        rQty: 17,
        trQty: 20,
        deviationQty: 3,
        batchNo: "B-18",
        note: "Damaged",
      },
    ],
  };
  const getAll = vi
    .spyOn(EggReceiveService.prototype, "getAll")
    .mockResolvedValue({ mergedData: [row], total: 1 });
  const update = vi
    .spyOn(EggReceiveService.prototype, "updateStatus")
    .mockResolvedValue({});
  render(
    <MemoryRouter>
      <EggReceiveIndex />
    </MemoryRouter>,
  );

  await screen.findByText("ER-12");
  expect(
    screen.getByRole("columnheader", { name: "Authorization" }),
  ).toBeVisible();
  expect(
    screen
      .getAllByRole("columnheader")
      .slice(-2)
      .map((header) => header.textContent),
  ).toEqual(["Received Qty", "Authorization"]);
  expect(
    screen.getByRole("columnheader", { name: "Receive Store" }),
  ).toBeVisible();
  expect(screen.getByRole("cell", { name: "Central Store" })).toBeVisible();
  expect(screen.queryByText(/Brown Egg/)).not.toBeInTheDocument();
  const toggle = screen.getByRole("button", {
    name: "Toggle receive details for ER-12",
  });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const details = within(
    document.getElementById(toggle.getAttribute("aria-controls")),
  );
  for (const value of ["Brown Egg", "20", "17", "3", "B-18", "Damaged"]) {
    expect(details.getByText(value)).toBeVisible();
  }
  const total = within(
    details.getByRole("rowheader", { name: "Total" }).closest("tr"),
  );
  expect(total.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
    "20.00",
    "17.00",
    "3.00",
    "",
  ]);
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByText("B-18")).not.toBeInTheDocument();

  const input = screen.getByRole("textbox", { name: "Receive ID" });
  fireEvent.change(input, { target: { value: "ER-12" } });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() => expect(getAll).toHaveBeenCalledTimes(2));
  expect(getAll.mock.calls[1][0]).toBe("ER-12");
  fireEvent.change(input, { target: { value: "unsaved filter" } });

  fireEvent.click(
    screen.getByRole("button", { name: "Change egg receive status" }),
  );
  const statusDialog = within(screen.getByRole("dialog"));
  fireEvent.click(statusDialog.getByRole("radio", { name: "approved" }));
  fireEvent.click(statusDialog.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(getAll).toHaveBeenCalledTimes(3));
  expect(update).toHaveBeenCalledWith(12, "approved");
  expect(getAll.mock.calls[2]).toEqual(getAll.mock.calls[1]);

  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(getAll).toHaveBeenCalledTimes(4));
  expect(getAll.mock.calls[3].slice(0, 7)).toEqual(Array(7).fill(""));
  expect(input).toHaveValue("");

  fireEvent.click(screen.getByRole("button", { name: "Print", exact: true }));
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Close preview for 1 records (6 detail columns)",
    }),
  );
  expect(
    screen.getByRole("button", { name: "Print", exact: true }),
  ).toBeVisible();
});
