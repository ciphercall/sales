// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import ServiceBase from "./ServiceBase";
import SuspenseIssueService from "./SuspenseIssueService";
import SettlementService from "./SettlementService";

// Real HTTP integration suite; start the committed local Postman simulation.
if (!globalThis.localStorage) globalThis.localStorage = { getItem: () => null };
const simulation = process.env.SUSPENSE_ISSUES_SIM_URL;
describe.skipIf(!simulation)("Company suspense issue HTTP contract", () => {
  let service;
  beforeEach(async () => {
    service = new SuspenseIssueService();
    service.axios = axios.create({ adapter: "http", proxy: false });
    service.baseURL = simulation;
    await service.axios.get(`${simulation}/api/v2/__reset`);
  });
  it("uses Accounts company, sector and employee filters over real HTTP", async () => {
    const settlements = new SettlementService();
    settlements.axios = service.axios;
    settlements.baseURL = simulation;
    expect(await settlements.getCompanies()).toEqual([
      { id: 1, nameEn: "Accounts Company" },
    ]);
    expect(await settlements.getSectors()).toEqual([
      { id: 2, name: "Head Office" },
    ]);
    expect(await settlements.getEmployees()).toHaveLength(1);
    expect((await settlements.getAll([1], [4], [2])).data).toMatchObject([
      { id: 10, company_id: "1", sector_id: "2", employee_id: "4" },
    ]);
    expect((await settlements.getAll([99], [4], [2])).data).toEqual([]);
  });
  it("normalizes array metadata and uses employee filtering over HTTP", async () => {
    expect(service).toBeInstanceOf(ServiceBase);
    const result = await service.getAll(
      { company_id: [1], employee_id: [4], sector_id: [2] },
      1,
      50,
    );
    expect(result).toMatchObject({
      total: 2,
      current_page: 1,
      per_page: 50,
      totalAdvanceAmount: 6000,
    });
    expect(result.data).toHaveLength(2);
    expect((await service.getAll({ employee_id: [999] })).data).toEqual([]);
  });
  it("uses Company, Sector and Employee for settlement search, create, update and details", async () => {
    const settlements = new SettlementService();
    settlements.axios = service.axios;
    settlements.baseURL = simulation;
    const filters = { company_id: 1, sector_id: 2, employee_id: 4 };
    expect(await settlements.searchSuspenses(filters)).toHaveLength(2);
    expect((await settlements.getExpenses(1, "", 4, 2)).data).toHaveLength(1);
    expect((await settlements.getFuelDetails(1, "", 4, 2)).data).toEqual([]);
    const created = await settlements.create({
      ...filters,
      advance_amount: 6000,
      expense_total: 500,
      cash_paid_to_employee: 0,
      employee_due_carried: 0,
    });
    expect(created).toMatchObject({
      company_id: "1",
      sector_id: "2",
      employee_id: "4",
    });
    await settlements.update(created.id, {
      ...filters,
      advance_amount: 6500,
      cash_paid_to_employee: 25,
    });
    expect(await settlements.getOne(created.id)).toMatchObject({
      advance_amount: "6500",
      cash_paid_to_employee: "25",
      company: { nameEn: "Accounts Company" },
      sector: { name: "Head Office" },
      employee: { employeeName: "Office Employee" },
    });
  });
  it("creates and edits multipart records, updates financial status payload, and deletes", async () => {
    const payload = {
      company_id: 2,
      sector_id: 2,
      sales_employee_id: 4,
      issue_date: "2026-10-28",
      requested_amount: 15000,
      payment_method: "online banking",
      payment_head_id: 2113,
      payment_reference: "TRX20261028001",
      purpose: "Dealer Visit and Marketing Expenses",
      note: "October sales advance request",
    };
    const created = await service.create(payload);
    expect(created.success).toBe(true);
    const id = created.data.id;
    expect(created.data).toMatchObject({
      sales_employee_id: "4",
      requested_amount: "15000",
      payment_head_id: "2113",
      payment_reference: payload.payment_reference,
      purpose: payload.purpose,
      note: payload.note,
    });
    await service.update(id, {
      ...payload,
      requested_amount: 17500,
      note: "Updated request",
    });
    expect(await service.getOne(id)).toMatchObject({
      requested_amount: "17500",
      note: "Updated request",
    });
    await service.updateStatus(id, {
      status: "approved",
      advance_amount: 1800,
      payment_method: "cash",
      paymentHead_id: 5,
      account_head: 9,
    });
    expect(await service.getOne(id)).toMatchObject({
      status: "approved",
      advance_amount: 1800,
    });
    expect(await service.delete(id)).toMatchObject({ success: true });
    await expect(service.getOne(id)).rejects.toMatchObject({
      response: { status: 404 },
    });
  });
  it("rejects the previous Create/Edit field names in the contract simulation", async () => {
    await expect(
      service.create({
        company_id: 1,
        sector_id: 2,
        employee_id: 4,
        advance_amount: 1500,
        paymentHead_id: 5,
      }),
    ).rejects.toMatchObject({ response: { status: 422 } });
  });
  it("loads source lookup shapes and propagates upstream errors for the UI", async () => {
    expect(await service.getCompanies()).toHaveLength(1);
    expect(await service.getSectors()).toHaveLength(1);
    expect(await service.getEmployees()).toHaveLength(1);
    expect(await service.getBankList()).toHaveLength(1);
    expect(
      await service.getPaymentHeadOptions({
        payment_method: "cash",
        employee_id: 4,
      }),
    ).toHaveLength(1);
    expect(await service.getEmployeeLedger(4)).toMatchObject({
      ledger_id: 9,
      has_ledger: 1,
    });
    await expect(service.getAll({ status: "declined" })).rejects.toMatchObject({
      response: {
        status: 503,
        data: { message: "Simulated upstream failure" },
      },
    });
  });
});

describe("Company suspense issue request mapping", () => {
  it("loads employee payment heads using the EmployeeBankHead contract", async () => {
    const service = new SuspenseIssueService();
    const options = [{ id: 1197, value: 1197, label: "Employee bank" }];
    service.axios = {
      get: vi
        .fn()
        .mockResolvedValue({ data: { success: true, data: options } }),
    };
    expect(await service.getPaymentHeadOptions("cash", 125)).toEqual(options);
    expect(service.axios.get).toHaveBeenCalledWith(
      `${service.baseURL}/api/v2/employee-bank-head`,
      { params: { payment_method: "cash", sales_employee_id: 125 } },
    );
  });
  it("inherits ServiceBase without requiring a named remote export", () => {
    const service = new SuspenseIssueService();
    expect(service.baseURL).toBe(new ServiceBase().baseURL);
  });
  it("encodes multiple IDs and uses the Company, Sector and Employee parameters", async () => {
    const service = new SuspenseIssueService();
    service.axios = {
      get: vi
        .fn()
        .mockResolvedValue({ data: { data: [], meta: { total: 0 } } }),
    };
    await service.getAll(
      {
        company_id: [1, 9],
        sector_id: [3, 7],
        employee_id: [4, 8],
        paymentHead_id: 5,
        start_date: "2026-10-01",
      },
      2,
      30,
    );
    const url = new URL(service.axios.get.mock.calls[0][0]);
    expect(url.pathname).toBe("/api/v2/suspense-issues");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      company_id: "1,9",
      sector_id: "3,7",
      employee_id: "4,8",
      paymentHead_id: "5",
      start_date: "2026-10-01",
      page: "2",
      limit: "30",
    });
  });
});
