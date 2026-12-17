import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import SuspenseIssueForm from "./SuspenseIssueForm";

const api = vi.hoisted(() => ({
  getOne: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  getPaymentHeadOptions: vi.fn(),
  getEmployeeLedger: vi.fn(),
  createEmployeeLedger: vi.fn(),
}));
vi.mock("@/services/SuspenseIssueService", () => ({
  default: class {
    constructor() {
      Object.assign(this, api);
    }
  },
}));
vi.mock("./useIssueLookups", () => ({
  default: () => ({
    bankOptions: [{ value: 5, label: "Bank account" }],
    companyOptions: [
      { value: 1, label: "First Company" },
      { value: 2, label: "Second Company" },
    ],
    sectorOptions: [
      { value: 3, label: "Original Sector" },
      { value: 6, label: "New Sector" },
    ],
    employeeOptions: [
      { value: 4, label: "Original Employee" },
      { value: 8, label: "Office Employee" },
    ],
  }),
}));
// Exercise form state and API interactions independently of react-select's keyboard internals.
vi.mock("./components/IssueField", () => ({
  default: ({
    label,
    name,
    value,
    options,
    onChange,
    disabled,
    children,
    ...props
  }) => (
    <label>
      {label}
      {options ? (
        <select
          aria-label={label}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(name, e.target.value)}
        >
          <option value="">Select</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          aria-label={label}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(name, e.target.value)}
          {...props}
        />
      )}
      {children}
    </label>
  ),
}));
vi.mock("@/hooks/useSkin", () => ({ default: () => ["default"] }));
const issue = {
  id: 7,
  company: { id: 1, nameEn: "First Company" },
  sector: { id: 3, name: "Original Sector" },
  employee: { employeeId: 4, employeeName: "Original Employee" },
  payment_head_id: 5,
  sales_employee_id: 4,
  account_head: 9,
  issue_date: "2026-10-28",
  requested_amount: 2000,
  payment_method: "cash",
  payment_reference: "TRX-EDIT-7",
  purpose: "Breakdown",
  note: "October sales advance request",
};
beforeEach(() => {
  Object.values(api).forEach((fn) => fn.mockReset());
  api.getOne.mockResolvedValue(issue);
  api.getPaymentHeadOptions.mockResolvedValue([
    { id: 5, name: "Bank account" },
  ]);
  api.getEmployeeLedger.mockResolvedValue({
    has_ledger: 1,
    ledger_id: 9,
    current_balance: 300,
  });
  api.create.mockResolvedValue({ success: true });
  api.update.mockResolvedValue({ success: true });
});
afterEach(cleanup);
const open = (path = "/update/7") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/update/:id" element={<SuspenseIssueForm />} />
        <Route path="/create" element={<SuspenseIssueForm />} />
        <Route path="/suspense-issues" element={<p>Saved list</p>} />
      </Routes>
    </MemoryRouter>,
  );
it("creates the selected company's employee ledger from Add Ledger and refreshes its state", async () => {
  api.getEmployeeLedger
    .mockResolvedValueOnce({ has_ledger: 0, current_balance: 0 })
    .mockResolvedValue({ has_ledger: 1, ledger_id: 99, current_balance: 0 });
  api.createEmployeeLedger.mockResolvedValue({ success: true });
  open();
  const add = await screen.findByRole("button", { name: "+ Add Ledger" });
  fireEvent.click(add);
  await waitFor(() =>
    expect(api.createEmployeeLedger).toHaveBeenCalledWith(4, 1),
  );
  await waitFor(() => expect(api.getEmployeeLedger).toHaveBeenCalledTimes(2));
  expect(api.getEmployeeLedger).toHaveBeenLastCalledWith(4, 1);
  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: "+ Add Ledger" }),
    ).not.toBeInTheDocument(),
  );
});
it("loads payment heads only after Employee and Payment Method and clears stale selection", async () => {
  open("/create");
  const head = screen.getByLabelText("Payment Head");
  expect(head).toBeDisabled();
  expect(api.getPaymentHeadOptions).not.toHaveBeenCalled();
  expect(screen.getByLabelText(/Employee/)).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Company"), {
    target: { value: "1" },
  });
  fireEvent.change(screen.getByLabelText(/Employee/), {
    target: { value: "8" },
  });
  expect(api.getPaymentHeadOptions).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Payment Method"), {
    target: { value: "online banking" },
  });
  await waitFor(() =>
    expect(api.getPaymentHeadOptions).toHaveBeenCalledWith(
      "online banking",
      "8",
    ),
  );
  await waitFor(() => expect(head).toBeEnabled());
  fireEvent.change(head, { target: { value: "5" } });
  expect(head).toHaveValue("5");
  fireEvent.change(screen.getByLabelText("Payment Method"), {
    target: { value: "cash" },
  });
  expect(head).toHaveValue("");
  await waitFor(() =>
    expect(api.getPaymentHeadOptions).toHaveBeenLastCalledWith("cash", "8"),
  );
});
it("keeps sector but clears company-dependent employee when Company changes and resets the original issue", async () => {
  open();
  await screen.findByDisplayValue("2000");
  expect(screen.getByLabelText("Company")).toBeEnabled();
  expect(screen.getByLabelText("Sector")).toBeEnabled();
  expect(screen.getByLabelText(/Employee/)).toBeEnabled();
  fireEvent.change(screen.getByLabelText("Sector"), { target: { value: "6" } });
  fireEvent.change(screen.getByLabelText(/Employee/), {
    target: { value: "8" },
  });
  fireEvent.change(screen.getByLabelText("Company"), {
    target: { value: "2" },
  });
  expect(screen.getByLabelText("Issue Date")).toHaveValue("2026-10-28");
  expect(screen.getByLabelText("Sector")).toHaveValue("6");
  expect(screen.getByLabelText(/Employee/)).toHaveValue("");
  expect(screen.getByLabelText("Payment Head")).toHaveValue("");
  fireEvent.change(screen.getByLabelText("Requested Amount"), {
    target: { value: "999" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Reset" }));
  expect(screen.getByLabelText("Company")).toHaveValue("1");
  expect(screen.getByLabelText("Sector")).toHaveValue("3");
  expect(screen.getByLabelText(/Employee/)).toHaveValue("4");
  expect(screen.getByLabelText("Requested Amount")).toHaveValue(2000);
  expect(screen.getByLabelText("Payment Reference")).toHaveValue("TRX-EDIT-7");
  expect(screen.getByLabelText("Note")).toHaveValue(
    "October sales advance request",
  );
});
it("sends numeric advance and loaded financial fields when editing", async () => {
  open();
  await screen.findByDisplayValue("2000");
  fireEvent.change(screen.getByLabelText("Requested Amount"), {
    target: { value: "2450.50" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Update" }));
  await screen.findByText("Saved list");
  expect(api.update).toHaveBeenCalledWith("7", {
    company_id: 1,
    sales_employee_id: 4,
    sector_id: 3,
    requested_amount: 2450.5,
    payment_head_id: 5,
    issue_date: "2026-10-28",
    payment_method: "cash",
    payment_reference: "TRX-EDIT-7",
    purpose: "Breakdown",
    note: "October sales advance request",
  });
});
it("does not update an issue whose initial load failed", async () => {
  api.getOne.mockRejectedValue(new Error("Issue unavailable"));
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Issue unavailable",
  );
  expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
  expect(api.update).not.toHaveBeenCalled();
});
it("submits a selected company, sector, employee and issue date", async () => {
  open("/create");
  fireEvent.change(screen.getByLabelText("Company"), {
    target: { value: "2" },
  });
  fireEvent.change(screen.getByLabelText("Issue Date"), {
    target: { value: "2026-10-27" },
  });
  fireEvent.change(screen.getByLabelText("Sector"), { target: { value: "6" } });
  fireEvent.change(screen.getByLabelText(/Employee/), {
    target: { value: "8" },
  });
  fireEvent.change(screen.getByLabelText("Payment Method"), {
    target: { value: "cash" },
  });
  await waitFor(() =>
    expect(screen.getByLabelText("Payment Head")).toBeEnabled(),
  );
  fireEvent.change(screen.getByLabelText("Payment Head"), {
    target: { value: "5" },
  });
  fireEvent.change(screen.getByLabelText("Requested Amount"), {
    target: { value: "1500" },
  });
  fireEvent.change(screen.getByLabelText("Payment Reference"), {
    target: { value: "TRX20261028001" },
  });
  fireEvent.change(screen.getByLabelText("Purpose"), {
    target: { value: "Breakdown" },
  });
  fireEvent.change(screen.getByLabelText("Note"), {
    target: { value: "October sales advance request" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Submit" }));
  await screen.findByText("Saved list");
  expect(api.create).toHaveBeenCalledWith({
    company_id: "2",
    sector_id: "6",
    sales_employee_id: "8",
    issue_date: "2026-10-27",
    requested_amount: 1500,
    payment_method: "cash",
    payment_head_id: "5",
    payment_reference: "TRX20261028001",
    purpose: "Breakdown",
    note: "October sales advance request",
  });
});
