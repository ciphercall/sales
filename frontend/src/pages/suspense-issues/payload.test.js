import { expect, it } from "vitest";
import { issueToForm, issueSavePayload } from "./issueHelpers";
it("prefills the backend Create/Edit fields and excludes internal aliases on save", () => {
  const response = {
    company_id: 1,
    sector_id: 5,
    sales_employee_id: 125,
    issue_date: "2026-10-28T00:00:00Z",
    requested_amount: "15000",
    payment_method: "online banking",
    payment_head_id: 2113,
    payment_reference: "TRX20261028001",
    purpose: "Dealer Visit and Marketing Expenses",
    note: "October sales advance request",
    employee: { employeeId: 99 },
    bank: { id: 1 },
    advance_amount: 5,
    account_head: 90,
    voucher_number: "INTERNAL",
  };
  const form = issueToForm(response);
  expect(form.employee_id).toBe(125);
  expect(form.paymentHead_id).toBe(2113);
  expect(form.advance_amount).toBe("15000");
  expect(issueSavePayload(form)).toEqual({
    company_id: 1,
    sector_id: 5,
    sales_employee_id: 125,
    issue_date: "2026-10-28",
    requested_amount: 15000,
    payment_method: "online banking",
    payment_head_id: 2113,
    payment_reference: "TRX20261028001",
    purpose: "Dealer Visit and Marketing Expenses",
    note: "October sales advance request",
  });
});
