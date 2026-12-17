import { afterEach, it, expect, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import DailyPriceHistoryIndex from "./DailyPriceHistoryIndex";
import HistoryView from "./HistoryView";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { historyColumns, historySortFields } from "./historyColumns";
const { getAll } = vi.hoisted(() => ({ getAll: vi.fn() }));
vi.mock("@/services/DailyPriceHistoryService", () => ({
  default: class {
    getAll = getAll;
  },
}));
vi.mock("@/services/ProductService", () => ({
  default: class {
    getChildCateProApproveList = async () => [];
  },
}));
vi.mock("@/services/ChildCategoryService", () => ({
  default: class {
    getChildActiveList = async () => [];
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
vi.mock("react-flatpickr", () => ({
  default: ({ value, onChange }) => (
    <input
      aria-label="Date filter"
      value={Array.isArray(value) ? value[0] || "" : value || ""}
      onChange={(event) => onChange([event.target.value])}
    />
  ),
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data }) => <div>Print records: {data.length}</div>,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const row = {
  id: 5,
  product: { productName: "Feed" },
  category: { name: "Poultry" },
  date: "2026-11-17",
  time: "10:30",
  price: 20,
  newPrice: 25,
  availableQty: 80,
  crBy: "Admin",
};
it("retains history values with 25 row pagination and no editable status", () => {
  render(
    <GroupedRecordsTable
      data={Array.from({ length: 26 }, (_, i) => ({ ...row, id: i + 1 }))}
      schema={historyColumns}
      sortFields={historySortFields}
      showStatus={false}
      renderFooter={() => null}
    />,
  );
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  expect(document.querySelector("tbody tr")).toHaveTextContent("Feed");
  expect(document.querySelector("tbody tr")).toHaveTextContent("10:30");
  expect(document.querySelector("tbody tr")).toHaveTextContent("25.00");
  expect(screen.queryByRole("columnheader", { name: "Status" })).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
});
it("opens a printable history view including signatures", () => {
  render(<HistoryView row={row} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("20.00")).toBeInTheDocument();
});
it("resets filters safely and prints all results beyond the visible page", async () => {
  getAll.mockResolvedValue(
    Array.from({ length: 26 }, (_, i) => ({ ...row, id: i + 1 })),
  );
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <DailyPriceHistoryIndex />
      </MemoryRouter>
    </Provider>,
  );
  await screen.findByText("26 records");
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(getAll).toHaveBeenCalledTimes(2));
  expect(getAll.mock.calls[1].slice(0, 3)).toEqual(["", "", ""]);
  await screen.findByText("26 records");
  fireEvent.click(screen.getByRole("button", { name: "Print Price History" }));
  await screen.findByText("Print records: 26");
});
