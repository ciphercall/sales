import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import ServiceBase from "./ServiceBase";
import SettlementService from "./SettlementService";

vi.mock("axios", () => ({
  default: {
    defaults: { headers: { common: {} } },
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));
let service;
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem("token", "accounts-test-token");
  service = new SettlementService();
});

describe("Settlement services use the Accounts backend", () => {
  it("inherits the shared API base and current Accounts authorization", async () => {
    expect(service).toBeInstanceOf(ServiceBase);
    expect(service.baseURL).toBe(new ServiceBase().baseURL);
    expect(axios.defaults.headers.common.Authorization).toBe(
      "Bearer accounts-test-token",
    );
    axios.get.mockResolvedValue({
      data: { data: [], meta: { total: 0, current_page: 2, per_page: 30 } },
    });
    const result = await service.getAll(
      [10, 11],
      [3],
      [4],
      "pending",
      "2026-10-01",
      "2026-10-28",
      2,
      30,
    );
    const url = new URL(axios.get.mock.calls[0][0]);
    expect(url.origin).toBe(service.baseURL);
    expect(url.pathname).toBe("/api/v2/suspense-settlements");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      company_id: "10,11",
      employee_id: "3",
      sector_id: "4",
      status: "pending",
      page: "2",
      limit: "30",
    });
    expect(result).toMatchObject({ data: [], current_page: 2, per_page: 30 });
  });

  it("sends create, edit and status requests to the same base URL", async () => {
    axios.post.mockResolvedValue({ data: { success: true, data: { id: 8 } } });
    const payload = { company_id: 1, advance_amount: 250, expenses: [] };
    await service.create(payload);
    await service.update(8, payload);
    await service.updateStatus(8, "approved");
    expect(axios.post.mock.calls.map(([url]) => url)).toEqual([
      `${service.baseURL}/api/v2/suspense-settlements`,
      `${service.baseURL}/api/v2/suspense-settlements/8`,
      `${service.baseURL}/api/v2/suspense-settlements/8/status`,
    ]);
    expect(axios.post.mock.calls[2][1]).toEqual({ status: "approved" });
  });

  it.each([
    ["getEmployees", "sales-employees-flat"],
    ["getCompanies", "get-com-list"],
    ["getSectors", "getsectorlisturl"],
    ["getExpenseHeads", "get-all-expense-names"],
    ["getBankList", "get-bank-list"],
  ])("loads %s through the page service", async (method, endpoint) => {
    const rows = [{ id: 3, name: "Example" }];
    axios.get.mockResolvedValue({ data: { data: rows } });
    expect(await service[method]()).toEqual(rows);
    expect(axios.get).toHaveBeenCalledWith(
      `${service.baseURL}/api/v2/${endpoint}`,
    );
  });

  it("loads all pages of nested employee responses without department filters", async () => {
    axios.get
      .mockResolvedValueOnce({
        data: {
          data: {
            data: [{ employeeId: 1, departmentName: "Accounts" }],
            last_page: 2,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            data: [{ employeeId: 2, departmentName: "Production Farm" }],
            last_page: 2,
          },
        },
      });
    expect(await service.getEmployees()).toEqual([
      { employeeId: 1, departmentName: "Accounts" },
      { employeeId: 2, departmentName: "Production Farm" },
    ]);
    expect(axios.get.mock.calls.map(([url]) => url)).toEqual([
      `${service.baseURL}/api/v2/sales-employees-flat`,
      `${service.baseURL}/api/v2/sales-employees-flat?page=2`,
    ]);
  });
  it("preserves sector, expense and fuel response shapes used by the form", async () => {
    const rows = [{ id: 3 }];
    axios.get.mockResolvedValue({ data: { data: rows } });
    expect(await service.getSectors()).toEqual(rows);
    expect(axios.get.mock.calls[0][0]).toBe(
      `${service.baseURL}/api/v2/getsectorlisturl`,
    );
    expect(await service.getExpenses(7)).toMatchObject({ data: rows });
    expect(
      new URL(axios.get.mock.calls[1][0]).searchParams.get("company_id"),
    ).toBe("7");
    expect(await service.getFuelDetails(7)).toMatchObject({
      data: rows,
    });
    expect(axios.get.mock.calls[2]).toEqual([
      `${service.baseURL}/api/v2/fuel-details-only`,
      expect.objectContaining({
        params: expect.objectContaining({ company_id: 7 }),
      }),
    ]);
  });

  it("loads approved companies, advances and payment heads from the page service", async () => {
    const rows = [{ id: 7 }];
    axios.get.mockResolvedValue({ data: { data: rows } });
    expect(
      await service.searchSuspenses({ company_id: 7, employee_id: 3 }),
    ).toEqual(rows);
    const search = new URL(axios.get.mock.calls[0][0]);
    expect(search.pathname).toBe("/api/v2/suspense-issues/search");
    expect(Object.fromEntries(search.searchParams)).toEqual({
      company_id: "7",
      sales_employee_id: "3",
    });
    expect(
      await service.getPaymentHeadOptions({
        payment_method: "employee suspense",
        employee_id: 3,
      }),
    ).toEqual({ data: rows });
    const payment = new URL(axios.get.mock.calls[1][0]);
    expect(payment.pathname).toBe("/api/v2/get-bank-list");
    expect([...payment.searchParams]).toEqual([]);
  });

  it("loads and deletes a settlement without using another service", async () => {
    axios.get.mockResolvedValue({ data: { data: { id: 8 } } });
    axios.delete.mockResolvedValue({ data: { success: true } });
    expect(await service.getOne(8)).toEqual({ id: 8 });
    expect(await service.delete(8)).toEqual({ success: true });
    expect(axios.get).toHaveBeenCalledWith(
      `${service.baseURL}/api/v2/suspense-settlements/8`,
    );
    expect(axios.delete).toHaveBeenCalledWith(
      `${service.baseURL}/api/v2/suspense-settlements/8`,
    );
  });
});
