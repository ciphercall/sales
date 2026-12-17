import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import useIssueLookups from "./useIssueLookups";
const { employeeeSuspenseLedgers, getAll } = vi.hoisted(() => ({
  employeeeSuspenseLedgers: vi.fn(),
  getAll: vi.fn(),
}));
vi.mock("@/services/SalesEmployeeFlatService", () => ({
  default: class {
    employeeeSuspenseLedgers = employeeeSuspenseLedgers;
    getAll = getAll;
  },
}));
beforeEach(() => {
  employeeeSuspenseLedgers.mockReset();
  getAll.mockReset();
});
afterEach(cleanup);
it("loads Sector and all employees in the Create/Edit lookup mode", async () => {
  const service = {
    getCompanies: vi.fn().mockResolvedValue([{ id: 1, companyCode: "TP-1" }]),
    getSectors: vi.fn().mockResolvedValue([{ id: 2, name: "Head Office" }]),
    getEmployees: vi.fn().mockResolvedValue([
      {
        employeeId: 4,
        employeeName: "Office Employee",
        departmentName: "Accounts",
      },
    ]),
    getBankList: vi
      .fn()
      .mockResolvedValue([
        { id: 2113, name: "Account ledger name", shortName: "Bank alias" },
      ]),
  };
  employeeeSuspenseLedgers.mockResolvedValue([
    { employeeId: 4, employeeName: "Office Employee" },
  ]);
  const { result } = renderHook(() => useIssueLookups(service, "form", 1));
  await waitFor(() =>
    expect(result.current.loading || result.current.employeesLoading).toBe(
      false,
    ),
  );
  expect(result.current.sectorOptions).toEqual([
    { value: 2, label: "Head Office" },
  ]);
  expect(result.current.employeeOptions).toEqual([
    { value: 4, label: "Office Employee" },
  ]);
  expect(employeeeSuspenseLedgers).toHaveBeenCalledWith(1);
  expect(service.getEmployees).not.toHaveBeenCalled();
  expect(service.getSectors).toHaveBeenCalledOnce();
  expect(result.current.bankOptions).toEqual([
    { value: 2113, label: "Bank alias" },
  ]);
  expect(service.getBankList).toHaveBeenCalledOnce();
});
it("loads Accounts company, sector and employee filter options", async () => {
  const service = {
    getCompanies: vi.fn().mockResolvedValue([{ id: 1, nameEn: "Company" }]),
    getSectors: vi.fn().mockResolvedValue([{ id: 2, name: "Sector" }]),
    getEmployees: vi
      .fn()
      .mockResolvedValue([
        { employeeId: 4, employeeName: "Employee", departmentName: "Accounts" },
      ]),
    getBankList: vi.fn().mockResolvedValue([]),
  };
  getAll.mockResolvedValue([{ employeeId: 4, employeeName: "Employee" }]);
  const { result } = renderHook(() => useIssueLookups(service, "filters"));
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.companyOptions).toEqual([
    { value: 1, label: "Company" },
  ]);
  expect(result.current.sectorOptions).toEqual([{ value: 2, label: "Sector" }]);
  expect(result.current.employeeOptions).toEqual([
    { value: 4, label: "Employee" },
  ]);
  expect(service.getCompanies).toHaveBeenCalledOnce();
  expect(service.getSectors).toHaveBeenCalledOnce();
});

const lookupService = () => ({
  getCompanies: async () => [],
  getSectors: async () => [],
  getBankList: async () => [],
});
it("waits for company selection before requesting company employees", async () => {
  const service = lookupService();
  const { result } = renderHook(() => useIssueLookups(service));
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(employeeeSuspenseLedgers).not.toHaveBeenCalled();
  expect(result.current.employeeOptions).toEqual([]);
});
it("ignores an old company response and shows failures instead of silently empty options", async () => {
  let resolveFirst;
  employeeeSuspenseLedgers
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    )
    .mockResolvedValueOnce([
      { employeeId: 22, employeeName: "Second company employee" },
    ])
    .mockRejectedValueOnce(new Error("Server error"));
  const service = lookupService();
  const { result, rerender } = renderHook(
    ({ company }) => useIssueLookups(service, "form", company),
    { initialProps: { company: 1 } },
  );
  rerender({ company: 2 });
  await waitFor(() =>
    expect(result.current.employeeOptions).toEqual([
      { value: 22, label: "Second company employee" },
    ]),
  );
  resolveFirst([{ employeeId: 11, employeeName: "Old company employee" }]);
  rerender({ company: 3 });
  await waitFor(() =>
    expect(result.current.employeeError).toContain("could not be loaded"),
  );
  expect(result.current.employeeOptions).toEqual([]);
});
