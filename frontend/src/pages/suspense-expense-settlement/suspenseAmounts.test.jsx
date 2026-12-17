import { expect, it, vi } from "vitest";
import { render, screen, within, cleanup } from "@testing-library/react";
import SuspenseTable, { suspenseAvailableAmount } from "./from/SuspenseTable";
vi.mock("@/hooks/useSkin", () => ({ default: () => ["default"] }));

it("shows response names and canonical amounts", () => {
  const row = {
    id: 7,
    company_id: 3,
    sector_id: 5,
    sales_employee_id: 29,
    voucher_number: "SSI26110007",
    issue_date: "2026-11-03",
    requested_amount: "212.00",
    approved_amount: "212.00",
    settled_amount: "0.00",
    remaining_amount: "212.00",
    status: "approved",
    receive_account_head_id: 2136,
    payment_head_id: 218,
    payment_method: "online banking",
    payment_reference: "sadsad",
    cr_by: 2,
    app_by: 2,
    companyName: "Demo Trading Ltd.",
    sectorName: "Central office",
    employeeName: "Hosneara Akter (emp-128)",
    receiveAccountHeadName: "Employee Suspense - Hosneara Akter",
    paymentHeadName: "ABL-Demo Feed(0)",
    createdByName: "Super Admin",
    approvedByName: "Super Admin",
  };
  render(<SuspenseTable suspenses={[row]} />);
  const record = screen.getByText("SSI26110007").closest("tr");
  for (const name of [
    row.companyName,
    row.sectorName,
    row.employeeName,
    row.receiveAccountHeadName,
    row.paymentHeadName,
  ]) {
    expect(record).toHaveTextContent(name);
  }
  expect(within(record).getAllByText("Super Admin")).toHaveLength(2);
  expect(record).not.toHaveTextContent("Employee ID:");
  expect(record).not.toHaveTextContent("Payment Head ID:");
  expect(within(record).getAllByText("212.00")).toHaveLength(3);
  expect(suspenseAvailableAmount(row)).toBe(212);
  expect(suspenseAvailableAmount({ ...row, remaining_amount: "0.00" })).toBe(0);
  cleanup();
});
