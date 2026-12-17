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
import DealerIndex from "./DealerIndex";
import { MemoryRouter } from "react-router-dom";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { DealerActionCell } from "./DealerControls";
import UpdateDealerStatus from "@/components/encaps/dealers/UpdateDealerStatus";
import { dealerColumns, dealerSortFields, dealerValue } from "./dealerColumns";
const { getOne, updateStatus, getAll } = vi.hoisted(() => ({
  getAll: vi.fn().mockResolvedValue({ mergedData: [], total: 56 }),
  getOne: vi.fn(),
  updateStatus: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/services/DealerService", () => ({
  default: class {
    getAll = getAll;
    getDealList = async () => [];
    getOne = getOne;
    updateStatus = updateStatus;
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const dealer = {
  id: 3,
  tradeName: "Dealer Three",
  dealerCode: "D3",
  status: "active",
  zone: { zoneName: "North" },
  openingBalance: 125,
  chicksOpeningBalance: 50,
  isDueable: "No",
  phone: "01700123456",
};
it("groups dealer information and keeps status after actions with 25 row pagination", () => {
  render(
    <GroupedRecordsTable
      data={Array.from({ length: 26 }, (_, i) => ({ ...dealer, id: i + 1 }))}
      schema={dealerColumns}
      sortFields={dealerSortFields}
      readStatus={(row) => row.status}
      renderFooter={() => null}
    />,
  );
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  expect(document.querySelector("tbody tr")).toHaveTextContent("North");
  expect(document.querySelector("tbody tr")).toHaveTextContent("125.00");
  expect(
    screen
      .getAllByRole("columnheader")
      .slice(0, 2)
      .map((node) => node.textContent),
  ).toEqual(["Actions", "Status"]);
  expect(dealerValue(dealer, "isDueable")).toBe("No");
});
it("loads full dealer details through the action menu and includes signature printing", async () => {
  getOne.mockResolvedValue(dealer);
  render(
    <MemoryRouter>
      <DealerActionCell row={dealer} onReload={() => {}} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  expect(screen.getByRole("button", { name: "Status" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByText("Authorized By");
  expect(getOne).toHaveBeenCalledWith(3);
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
});
it("preserves the existing dealer status API arguments", async () => {
  const reload = vi.fn();
  const close = vi.fn();
  render(
    <UpdateDealerStatus
      open
      hideTrigger
      details={dealer}
      setOpen={close}
      onSuccess={reload}
    />,
  );
  fireEvent.click(screen.getAllByRole("radio")[1]);
  fireEvent.click(screen.getByRole("button", { name: "Update Status" }));
  await waitFor(() => expect(updateStatus).toHaveBeenCalledWith(3, "inactive"));
  expect(close).toHaveBeenCalledWith(false);
  expect(reload).toHaveBeenCalled();
});

vi.mock("@/services/LocationService", () => ({
  default: class {
    getAllDivisions = async () => [];
    getDistricts = async () => [];
    getAllUpazilas = async () => [];
  },
}));
vi.mock("@/services/ZoneService", () => ({
  default: class {
    getAll = async () => [];
  },
}));
vi.mock("@/services/EmployeeService", () => ({
  default: class {
    getSalesEmpList = async () => [];
  },
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
it("uses the API total and resets pagination and filters safely", async () => {
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <DealerIndex />
      </MemoryRouter>
    </Provider>,
  );
  await waitFor(() =>
    expect(document.body).toHaveTextContent(/of\s*56\s*results/),
  );
  fireEvent.change(screen.getByPlaceholderText("Trade Name"), {
    target: { value: "North" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await waitFor(() => expect(getAll.mock.calls.at(-1)[1]).toBe("North"));
  await waitFor(() =>
    expect(document.body).toHaveTextContent(/of\s*56\s*results/),
  );
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  await waitFor(() => expect(getAll.mock.calls.at(-1)[1]).toBeUndefined());
  expect(screen.getByPlaceholderText("Trade Name")).toHaveValue("");
});
