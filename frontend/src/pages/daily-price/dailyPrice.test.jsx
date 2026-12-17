import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";
import DailyPriceIndex from "./DailyPriceIndex";
import {
  DailyPriceActionCell,
  DailyPriceStatusCell,
  InlinePriceCell,
} from "./DailyPriceControls";
import UpdateDailyPriceStatus from "@/components/encaps/daily-prices/UpdateDailyPriceStatus";
import { dateValue } from "./priceColumns";
const { getAll, getOne, update, updateStatus, canShow } = vi.hoisted(() => ({
  getAll: vi.fn(),
  getOne: vi.fn(),
  update: vi.fn().mockResolvedValue({}),
  updateStatus: vi.fn().mockResolvedValue({}),
  canShow: vi.fn(() => true),
}));
vi.mock("@/services/DailyPriceService", () => ({
  default: class {
    getAll = getAll;
    getOne = getOne;
    update = update;
    updateStatus = updateStatus;
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow = canShow;
  },
}));
vi.mock("@/services/ProductService", () => ({
  default: class {
    getChildCateProApproveList = async () => [];
    getApproveProList = async () => [];
  },
}));
vi.mock("@/services/CategoryService", () => ({
  default: class {
    getCateList = async () => [];
  },
}));
vi.mock("@/services/ChildCategoryService", () => ({
  default: class {
    getChildActiveList = async () => [];
  },
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
vi.mock("react-flatpickr", () => ({
  default: ({ value, onChange }) => (
    <input
      aria-label="Date filter"
      value={dateValue(value)}
      onChange={(event) =>
        onChange(event.target.value ? [new Date(event.target.value)] : [])
      }
    />
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  canShow.mockReturnValue(true);
});
const row = {
  id: 7,
  product: { productName: "Feed", basePrice: 20 },
  category: { name: "Poultry" },
  availableQty: 10,
  oldPrice: 20,
  currentPrice: 25,
  date: "2026-11-17",
  status: "pending",
  daily_price_histories: [
    {
      id: 1,
      product: { productName: "Feed History" },
      price: 20,
      newPrice: 25,
      date: "2026-11-17",
    },
  ],
};
it("keeps date formatting safe for cleared and Flatpickr array values", () => {
  expect(dateValue([])).toBe("");
  expect(dateValue([new Date(2026, 10, 17)])).toBe("2026-11-17");
});
it("retains inline date update payload including currentPrice", async () => {
  render(<InlinePriceCell row={row} field="date" onReload={() => {}} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Edit date for price 7" }),
  );
  fireEvent.change(screen.getByLabelText("Edit date for price 7"), {
    target: { value: "2026-11-18" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(update).toHaveBeenCalled());
  const [id, payload] = update.mock.calls[0];
  expect(id).toBe(7);
  expect(Object.fromEntries(payload)).toEqual({
    _method: "PATCH",
    id: "7",
    date: "2026-11-18",
    currentPrice: "25",
  });
});
it("hides inline editing when update permission is absent", () => {
  canShow.mockReturnValue(false);
  render(<InlinePriceCell row={row} field="currentPrice" />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByText("25.00")).toBeInTheDocument();
});
it("preserves approved, declined and pending status transitions", async () => {
  render(
    <UpdateDailyPriceStatus
      open
      hideTrigger
      details={row}
      setOpen={() => {}}
      onSuccess={() => {}}
    />,
  );
  fireEvent.click(screen.getAllByRole("radio")[1]);
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(updateStatus).toHaveBeenCalledWith(7, "approved"));
});
it("keeps price history available in the actions menu", () => {
  render(<DailyPriceActionCell row={row} onReload={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "Price History" }));
  expect(screen.getByText("Feed History")).toBeInTheDocument();
});
it("renders server totals, fetches 25 rows and reloads on Reset", async () => {
  getAll.mockResolvedValue({ mergedData: [row], total: 56 });
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <DailyPriceIndex />
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByText("56 records");
  expect(getAll.mock.calls[0].slice(-2)).toEqual([1, 25]);
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  await waitFor(() =>
    expect(getAll.mock.calls.at(-1).slice(-2)).toEqual([2, 25]),
  );
  await screen.findByText("56 records");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() =>
    expect(getAll.mock.calls.at(-1).slice(-2)).toEqual([1, 25]),
  );
});

vi.mock("@/components/ui/TablePdfViewer", async () => {
  const { default: Server } = await import(
    "@/components/ui/ServerPrintPreview"
  );
  return {
    default: (props) => (
      <Server
        {...props}
        renderPreview={({ data }) => <div>Print records: {data.length}</div>}
      />
    ),
  };
});
it("opens print options before fetching large daily price reports", async () => {
  getAll.mockResolvedValue({ mergedData: [row], total: 1001 });
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <DailyPriceIndex />
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByText("1001 records");
  const before = getAll.mock.calls.length;
  fireEvent.click(screen.getByRole("button", { name: "Print Daily Prices" }));
  await screen.findByRole("dialog");
  expect(getAll).toHaveBeenCalledTimes(before);
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(await screen.findByText("Print records: 1")).toBeVisible();
  expect(getAll).toHaveBeenCalledTimes(before);
});

it("opens the status modal by clicking the table status badge", async () => {
  getOne.mockResolvedValue(row);
  render(<DailyPriceStatusCell row={row} onReload={() => {}} />);
  fireEvent.click(
    screen.getByRole("button", { name: "Change daily price status" }),
  );
  await waitFor(() => expect(getOne).toHaveBeenCalledWith(7));
  await waitFor(() => expect(screen.getAllByRole("radio")[0]).toBeEnabled());
  expect(screen.getByRole("button", { name: "Update Status" })).toBeEnabled();
});
