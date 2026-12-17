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
import ZoneIndex from "./ZoneIndex";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { ZoneActionCell } from "./ZoneControls";
import UpdateZoneModal from "@/components/encaps/zones/UpdateZoneModal";
import { zoneColumns, zoneSortFields } from "./zoneColumns";
const { getOne, update, getAll, create } = vi.hoisted(() => ({
  getOne: vi.fn(),
  update: vi.fn().mockResolvedValue({}),
  getAll: vi.fn().mockResolvedValue([]),
  create: vi.fn().mockResolvedValue({}),
}));
vi.mock("@/services/ZoneService", () => ({
  default: class {
    getOne = getOne;
    update = update;
    getAll = getAll;
    create = create;
  },
}));
vi.mock("@/services/LocationService", () => ({
  default: class {
    getDistricts = async () => [
      { id: 2, name: "Dhaka" },
      { id: 3, name: "Gazipur" },
    ];
  },
}));
vi.mock("@/services/SalesEmployeeFlatService", () => ({
  default: class {
    getAll = async () => [
      { employeeId: 11, employeeName: "Person One" },
      { employeeId: 12, employeeName: "Person Two" },
    ];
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
  default: ({ activeModal, children, label, setActiveModal }) =>
    activeModal ? (
      <div role="dialog">{children}</div>
    ) : label ? (
      <button onClick={() => setActiveModal()}>{label}</button>
    ) : null,
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/components/ui/UpdateModal", () => ({
  default: ({ open, children, onConfirm }) =>
    open ? (
      <div role="dialog">
        {children}
        <button onClick={onConfirm}>Save Zone</button>
      </div>
    ) : null,
}));
vi.mock("react-select", () => ({
  default: ({ options = [], value = [], isMulti, onChange }) => (
    <select
      multiple={isMulti}
      value={isMulti ? value.map((item) => item.value) : value?.value || ""}
      onChange={(event) =>
        onChange(
          isMulti
            ? [...event.target.selectedOptions].map((option) =>
                options.find((item) => String(item.value) === option.value),
              )
            : options.find((item) => String(item.value) === event.target.value),
        )
      }
    >
      {options.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const zone = {
  id: 7,
  zoneName: "North",
  districts: [
    { id: 2, name: "Dhaka" },
    { id: 3, name: "Gazipur" },
  ],
  employees: [
    { employeeId: 11, employeeName: "Person One" },
    { employeeId: 12, employeeName: "Person Two" },
  ],
  zonalInCharge: "Manager",
  note: "Zone note",
};
it("keeps every zone field and paginates without inventing a numeric total", () => {
  render(
    <GroupedRecordsTable
      data={Array.from({ length: 26 }, (_, i) => ({ ...zone, id: i + 1 }))}
      schema={zoneColumns}
      sortFields={zoneSortFields}
      showStatus={false}
      renderFooter={() => null}
    />,
  );
  const row = document.querySelector("tbody tr");
  for (const value of [
    "North",
    "Dhaka",
    "Gazipur",
    "Person One",
    "Person Two",
    "Manager",
    "Zone note",
  ])
    expect(row).toHaveTextContent(value);
  expect(document.querySelector("tfoot")).toBeNull();
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
});
it("opens details from the three-dot menu and uses shared printing with signatures", async () => {
  getOne.mockResolvedValue(zone);
  render(<ZoneActionCell row={zone} onReload={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  await screen.findByText("Dhaka, Gazipur");
  expect(screen.getByText("Person One, Person Two")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
it("keeps every selected district and employee ID in the existing update FormData", async () => {
  render(
    <UpdateZoneModal
      open
      hideTrigger
      setOpen={() => {}}
      details={zone}
      onOpen={() => {}}
      onSuccess={() => {}}
    />,
  );
  await screen.findByRole("option", { name: "Person Two" });
  fireEvent.click(screen.getByRole("button", { name: "Save Zone" }));
  await waitFor(() => expect(update).toHaveBeenCalled());
  const [id, payload] = update.mock.calls[0];
  expect(id).toBe(7);
  expect(payload.get("_method")).toBe("PATCH");
  expect(payload.get("zoneName")).toBe("North");
  expect(payload.getAll("districtIds[]")).toEqual(["2", "3"]);
  expect(payload.getAll("employeeIds[]")).toEqual(["11", "12"]);
  expect(payload.get("zonalInCharge")).toBe("Manager");
});

it("creates zones with the original multi-district and sales employee payload", async () => {
  const store = configureStore({
    reducer: () => ({ layout: { darkMode: false }, auth: { isAuth: true } }),
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <ZoneIndex />
      </MemoryRouter>
    </Provider>,
  );
  await waitFor(() =>
    expect(screen.queryByText("Loading...")).not.toBeInTheDocument(),
  );
  fireEvent.click(screen.getByRole("button", { name: "Add Zone" }));
  await screen.findByRole("option", { name: "Person Two" });
  fireEvent.change(screen.getByPlaceholderText("Enter Zone Name"), {
    target: { value: "South" },
  });
  for (const select of screen.getAllByRole("listbox")) {
    for (const option of select.options) option.selected = true;
    fireEvent.change(select);
  }
  fireEvent.click(screen.getByRole("button", { name: "Create" }));
  await waitFor(() => expect(create).toHaveBeenCalled());
  const payload = create.mock.calls[0][0];
  expect(payload.get("zoneName")).toBe("South");
  expect(payload.getAll("districtIds[]")).toEqual(["2", "3"]);
  expect(payload.getAll("employeeIds[]")).toEqual(["11", "12"]);
});
