export const issueStatuses = ["pending", "approved", "declined"].map(
  (value) => ({
    value,
    status: value,
    label: value[0].toUpperCase() + value.slice(1),
  }),
);
export const paymentMethods = [
  { value: "cash", label: "Cash" },
  { value: "online banking", label: "Online Banking" },
  { value: "mobile banking", label: "Mobile Banking" },
  { value: "employee suspense", label: "Employee suspense" },
];
export const emptyIssue = () => ({
  company_id: "",
  sector_id: "",
  employee_id: "",
  voucher_number: "",
  issue_date: "",
  advance_amount: "",
  payment_method: "",
  account_head: "",
  paymentHead_id: "",
  payment_reference: "",
  purpose: "",
  note: "",
});
export const emptyFilters = () => ({
  company_id: [],
  sector_id: [],
  employee_id: [],
  paymentHead_id: "",
  status: "",
  start_date: "",
  end_date: "",
});
export const requestedAmount = (issue) =>
  Number(issue.requested_amount ?? issue.advance_amount ?? 0);
export const amount = (value) => Number(value || 0).toFixed(2);
export const date = (value) =>
  value ? String(value).slice(0, 10).split("-").reverse().join("-") : "—";
export const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

export function issueToForm(issue) {
  return {
    company_id: issue.company?.id ?? issue.company_id ?? "",
    sector_id: issue.sector?.id ?? issue.sector_id ?? "",
    employee_id:
      issue.sales_employee_id ??
      issue.employee?.employeeId ??
      issue.employee_id ??
      "",
    voucher_number: issue.voucher_number ?? "",
    issue_date: issue.issue_date?.slice(0, 10) ?? "",
    advance_amount: issue.requested_amount ?? issue.advance_amount ?? "",
    payment_method: issue.payment_method ?? "",
    paymentHead_id:
      issue.payment_head_id ?? issue.bank?.id ?? issue.paymentHead_id ?? "",
    account_head: issue.accountLedgerName?.id ?? issue.account_head ?? "",
    purpose: issue.purpose ?? "",
    payment_reference: issue.payment_reference ?? "",
    note: issue.note ?? "",
  };
}

// Keep Create/Edit requests aligned with the backend's ten-field contract.
export function issueSavePayload(form) {
  return {
    company_id: form.company_id,
    sector_id: form.sector_id,
    sales_employee_id: form.employee_id,
    issue_date: form.issue_date,
    requested_amount: Number(form.advance_amount),
    payment_method: form.payment_method,
    payment_head_id: form.paymentHead_id,
    payment_reference: form.payment_reference ?? "",
    purpose: form.purpose ?? "",
    note: form.note ?? "",
  };
}

export function groupIssues(data) {
  const groups = new Map();
  data.forEach((row) => {
    const key = String(row.company?.id ?? row.company_id ?? "no-company");
    if (!groups.has(key))
      groups.set(key, {
        key,
        company: row.company || {
          id: row.company_id,
          nameEn: row.company_name,
        },
        rows: [],
        total: 0,
      });
    const group = groups.get(key);
    group.rows.push(row);
    group.total += requestedAmount(row);
  });
  return [...groups.values()];
}

export function validateIssue(form) {
  if (!form.company_id) return "Select a company.";
  if (!form.sector_id) return "Select a sector.";
  if (!form.employee_id) return "Select an employee.";
  if (!form.issue_date) return "Select the issue date.";
  if (
    !Number.isFinite(Number(form.advance_amount)) ||
    Number(form.advance_amount) <= 0
  )
    return "Enter an advance amount greater than zero.";
  if (!form.payment_method || !form.paymentHead_id)
    return "Select the payment method and payment head.";
  return "";
}
