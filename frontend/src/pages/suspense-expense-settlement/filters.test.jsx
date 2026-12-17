import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import FilterSection from "./components/FilterSection";
import { GlobalDataProvider } from "./SettlementDataContext";

const api = vi.hoisted(() => ({
  getCompanies: vi.fn(),
  getSectors: vi.fn(),
  getEmployees: vi.fn(),
}));
vi.mock("@/services/SettlementService", () => ({
  default: class {
    constructor() {
      Object.assign(this, api);
    }
  },
}));
beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
  api.getCompanies.mockResolvedValue([{ id: 1, nameEn: "Accounts Company" }]);
  api.getSectors.mockResolvedValue([{ id: 2, name: "Head Office" }]);
  api.getEmployees.mockResolvedValue([
    {
      employeeId: 4,
      employeeName: "Office Employee",
      departmentName: "Accounts",
    },
  ]);
});
afterEach(cleanup);
function Filters({ onSearch = () => {} }) {
  const [filters, setFilters] = useState({
    company_id: [],
    sector_id: [],
    employee_id: [],
    status: "",
    start_date: "",
    end_date: "",
  });
  return (
    <>
      <FilterSection
        filters={filters}
        setFilters={setFilters}
        onSearch={() => onSearch(filters)}
        onReset={() => {}}
      />
      <output>{JSON.stringify(filters)}</output>
    </>
  );
}
const choose = (label, option) => {
  fireEvent.mouseDown(
    screen.getByRole("combobox", { name: label }).closest(".select__control"),
  );
  fireEvent.click(screen.getByText(option));
};
it("loads Company, Sector and all-department Employee options and sends their IDs", async () => {
  const onSearch = vi.fn();
  render(
    <GlobalDataProvider>
      <Filters onSearch={onSearch} />
    </GlobalDataProvider>,
  );
  await waitFor(() => expect(api.getEmployees).toHaveBeenCalledOnce());
  await waitFor(() => expect(api.getCompanies).toHaveBeenCalledOnce());
  expect(screen.getByRole("combobox", { name: "Company" })).toBeEnabled();
  expect(screen.getByRole("combobox", { name: "Sector" })).toBeEnabled();
  expect(screen.getByRole("combobox", { name: "Employee" })).toBeEnabled();
  choose("Company", "Accounts Company");
  choose("Sector", "Head Office");
  choose("Employee", "Office Employee");
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(onSearch).toHaveBeenCalledWith(
    expect.objectContaining({
      company_id: [1],
      sector_id: [2],
      employee_id: [4],
    }),
  );
});
it("keeps independent dropdowns usable when one lookup fails", async () => {
  api.getCompanies.mockRejectedValue(new Error("Unavailable"));
  render(
    <GlobalDataProvider>
      <Filters />
    </GlobalDataProvider>,
  );
  await waitFor(() => expect(api.getEmployees).toHaveBeenCalledOnce());
  choose("Employee", "Office Employee");
  expect(screen.getByRole("status")).toHaveTextContent('"employee_id":[4]');
  expect(screen.getByRole("combobox", { name: "Company" })).toBeEnabled();
});
