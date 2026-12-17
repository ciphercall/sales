import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { GlobalDataProvider, useGlobalData } from "./SettlementDataContext";

const { employees } = vi.hoisted(() => ({ employees: vi.fn() }));
vi.mock("@/services/SettlementService", () => ({
  default: class {
    getEmployees = employees;
  },
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
function Probe() {
  const { filterEmployeesData, lookupErrors, fetchData } = useGlobalData();
  return (
    <>
      <button onClick={() => fetchData("filterEmployees")}>Load</button>
      <span>{lookupErrors.filterEmployees}</span>
      {filterEmployeesData.map((item) => (
        <div key={item.value}>
          {item.value}: {item.label}
        </div>
      ))}
    </>
  );
}
it("retries a failed employee load and includes employees across departments", async () => {
  employees.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce([
    {
      employeeId: 125,
      employeeName: "Accounts employee",
      departmentName: "Accounts",
    },
    {
      employeeId: 126,
      employeeName: "Farm employee",
      departmentName: "Production Farm",
    },
  ]);
  render(
    <GlobalDataProvider>
      <Probe />
    </GlobalDataProvider>,
  );
  fireEvent.click(screen.getByText("Load"));
  await screen.findByText("Could not load options. Please retry.");
  fireEvent.click(screen.getByText("Load"));
  await screen.findByText("125: Accounts employee");
  expect(screen.getByText("126: Farm employee")).toBeInTheDocument();
  await waitFor(() =>
    expect(
      screen.queryByText("Could not load options. Please retry."),
    ).not.toBeInTheDocument(),
  );
  fireEvent.click(screen.getByText("Load"));
  expect(employees).toHaveBeenCalledTimes(2);
});
