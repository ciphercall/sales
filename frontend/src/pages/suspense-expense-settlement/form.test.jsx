import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
vi.mock("@/pages/expened-desert/ExpenedDesertForm", async (importOriginal) => ({
  ...(await importOriginal()),
  useExpenditureLookups: () => ({
    loading: false,
    errors: [],
    options: {
      ledgers: [],
      employees: [],
      departments: [],
      vehicles: [],
      flocks: [],
    },
  }),
}));
vi.mock("@/services/SuspenseIssueService", () => ({
  default: class {
    getPaymentHeadOptions = async () => [];
  },
}));
import { toast } from "react-toastify";
vi.mock("react-toastify", () => ({
  toast: { error: vi.fn(), warn: vi.fn(), success: vi.fn() },
}));
import SettlementForm from "./SettlementForm";
import { GlobalDataProvider } from "./SettlementDataContext";
const api = vi.hoisted(() => ({
  getOne: vi.fn(),
  getCompanies: vi.fn(),
  getSectors: vi.fn(),
  getEmployees: vi.fn(),
  searchSuspenses: vi.fn(),
  getExpenses: vi.fn(),
  getFuelDetails: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  getExpenseHeads: vi.fn(),
  getBankList: vi.fn(),
  getPaymentHeadOptions: vi.fn(),
}));
vi.mock("@/services/SettlementService.js", () => ({
  default: class {
    constructor() {
      Object.assign(this, api);
    }
  },
}));
vi.mock("@/hooks/useSkin", () => ({ default: () => ["default"] }));
vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (select) =>
    select({
      auth: { user: { permissions: ["exSettle.addExpense"] } },
      layout: { skin: "default" },
    }),
}));
vi.mock("react-select", () => ({
  default: ({ inputId, options = [], value, onChange, isDisabled }) => (
    <select
      id={inputId}
      value={value?.value ?? ""}
      disabled={isDisabled}
      onChange={(e) =>
        onChange(
          options.find((o) => String(o.value) === e.target.value) || null,
        )
      }
    >
      <option value="">Select</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));
const entities = {
  company: { id: 1, nameEn: "Accounts Company" },
  sector: { id: 2, name: "Head Office" },
  employee: { employeeId: 4, employeeName: "Office Employee" },
};
const suspense = {
  id: 8,
  ...entities,
  company_id: 1,
  sector_id: 2,
  employee_id: 4,
  advance_amount: 1000,
  voucher_number: "ADV-8",
  receive_account_head_id: 2136,
};
beforeEach(() => {
  vi.clearAllMocks();
  Object.values(api).forEach((fn) => fn.mockReset());
  api.getCompanies.mockResolvedValue([entities.company]);
  api.getSectors.mockResolvedValue([
    entities.sector,
    { id: 3, name: "Other Sector" },
  ]);
  api.getEmployees.mockResolvedValue([entities.employee]);
  api.searchSuspenses.mockResolvedValue({
    suspense: [suspense],
    expense: [],
    employee: entities.employee,
  });
  api.getExpenses.mockResolvedValue({ data: [] });
  api.getFuelDetails.mockResolvedValue({ data: [] });
  api.getExpenseHeads.mockResolvedValue([]);
  api.getBankList.mockResolvedValue([]);
  api.getPaymentHeadOptions.mockResolvedValue({ data: [] });
  api.getOne.mockResolvedValue({
    id: 10,
    ...entities,
    suspense: [suspense],
    expense: [],
    fuel_details: [],
    settlement_date: "2026-10-29",
  });
  api.create.mockResolvedValue({ id: 11 });
  api.update.mockResolvedValue({ success: true });
});
afterEach(cleanup);
const open = (path = "/create") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <GlobalDataProvider>
        <Routes>
          <Route path="/create" element={<SettlementForm />} />
          <Route path="/update/:id" element={<SettlementForm />} />
          <Route
            path="/expense-settles-index"
            element={<p>Saved settlements</p>}
          />
        </Routes>
      </GlobalDataProvider>
    </MemoryRouter>,
  );
const choose = async () => {
  await screen.findByRole("option", { name: "Accounts Company" });
  fireEvent.change(screen.getByLabelText("Company"), {
    target: { value: "1" },
  });
  await screen.findByRole("option", { name: "Head Office" });
  fireEvent.change(screen.getByLabelText("Sector"), { target: { value: "2" } });
  await screen.findByRole("option", { name: "Office Employee" });
  fireEvent.change(screen.getByLabelText("Employee"), {
    target: { value: "4" },
  });
};
it("searches linked records by Company, Sector and Employee and creates the settlement", async () => {
  open();
  await choose();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("ADV-8");
  expect(api.searchSuspenses).toHaveBeenCalledWith({
    company_id: 1,
    sector_id: 2,
    employee_id: 4,
  });
  expect(api.getExpenses).not.toHaveBeenCalled();
  expect(api.getFuelDetails).not.toHaveBeenCalled();
  expect(screen.queryByText(/Outside Fuel/i)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Create Settlement" }));
  await screen.findByText("Saved settlements");
  expect(api.create.mock.calls[0][0]).not.toHaveProperty("suspense_id");
  expect(api.create.mock.calls[0][0]).not.toHaveProperty("suspenses");
  expect(api.create).toHaveBeenCalledWith(
    expect.objectContaining({
      company_id: 1,
      sector_id: 2,
      sales_employee_id: 4,
      advance_amount: 1000,
      receive_account_head_id: 2136,
      payment_head_id: null,
      cash_paid_to_employee: 0,
      employee_due_carried: 1000,
      suspense_ids: [8],
    }),
  );
});
it("shows discounted voucher totals in the expense table, summary and submitted payload", async () => {
  const items = [
    {
      id: 4,
      ledgerId: 2139,
      ledgerName: "employee code",
      description: "Item description",
      qty: 27,
      rate: 20,
      amount: 540,
      vatAmount: 95,
      taxAmount: 100,
      netAmount: 535,
      employeeId: 29,
      employeeName: "Hosneara Akter (emp-128)",
      paymentMethod: null,
      paymentHeadId: null,
    },
  ];
  api.searchSuspenses.mockResolvedValue({
    suspense: [{ ...suspense, advance_amount: 5870 }],
    expense: [
      {
        id: 3,
        netAmount: 507,
        discountAmount: 28,
        paymentType: "Cash",
        voucherNo: "EXP26110003",
        voucherDate: "1973-09-08",
        items,
      },
    ],
  });
  open();
  await choose();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  await screen.findByText("employee code");
  expect(screen.getByText("Item Net:").parentElement).toHaveTextContent(
    "535.00",
  );
  expect(screen.getByText("Voucher Discount:").parentElement).toHaveTextContent(
    "28.00",
  );
  expect(screen.getByText("Voucher Net:").parentElement).toHaveTextContent(
    "507.00",
  );
  expect(screen.getByText("Hosneara Akter (emp-128)")).toBeInTheDocument();
  expect(screen.getByText("employee code").closest("tr")).toHaveTextContent(
    "Payment Method: Cash",
  );
  await waitFor(() =>
    expect(screen.getByText("Expense Total:").parentElement).toHaveTextContent(
      "507.00",
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Create Settlement" }));
  await screen.findByText("Saved settlements");
  expect(api.create).toHaveBeenCalledWith(
    expect.objectContaining({
      expense_total: 507,
      used_total: 507,
      return_amount: 5363,
      expenses: [
        expect.objectContaining({
          id: 3,
          amount: 507,
          payment_method: "Cash",
          items,
        }),
      ],
    }),
  );
});
it("preloads Accounts entities when updating and requires a new search after selection changes", async () => {
  open("/update/10");
  await screen.findByText("ADV-8");
  expect(screen.getByLabelText("Company")).toHaveValue("1");
  expect(screen.getByLabelText("Employee")).toHaveValue("4");
  fireEvent.change(screen.getByLabelText("Employee"), {
    target: { value: "" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Update Settlement" }));
  expect(api.update).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Employee"), {
    target: { value: "4" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Update Settlement" }));
  await waitFor(() =>
    expect(api.update).toHaveBeenCalledWith(
      "10",
      expect.objectContaining({
        company_id: 1,
        sector_id: 2,
        sales_employee_id: 4,
      }),
    ),
  );
});

it("loads the canonical edit response and preserves partial cash, ledger IDs and voucher items on update", async () => {
  const items = [
    {
      id: 1,
      ledgerId: 1968,
      ledgerName: "Expense item ledger",
      amount: 5000,
      netAmount: 5000,
    },
  ];
  api.getEmployees.mockResolvedValue([]);
  api.getOne.mockResolvedValue({
    id: 1,
    company_id: 3,
    sector_id: 5,
    sales_employee_id: 125,
    suspense_id: 1,
    company: { id: 3, nameEn: "Demo Trading Ltd." },
    sector: { id: 5, name: "Central office" },
    employee: {
      id: 364,
      employeeId: 125,
      employeeName: "Jahidul islam (emp-224)",
    },
    suspense: { id: 1, voucher_number: "SSI26110001" },
    suspenseDetails: [
      {
        id: 1,
        voucher_number: "SSI26110001",
        issue_date: "2026-11-01",
        requested_amount: "15000.00",
        approved_amount: "12000.00",
        amount: "12000.00",
        purpose: "Dealer Visit",
        status: "approved",
      },
    ],
    expenses: [
      {
        id: 1,
        voucherNo: "EXP26110001",
        voucherDate: "2026-11-01",
        netAmount: 5000,
        paymentType: "Cash",
        purpose: "Dealer visit expense",
        items,
      },
    ],
    settlement_date: "2026-11-01",
    advance_amount: "12000.00",
    expense_total: "5000.00",
    used_total: "5000.00",
    return_amount: "7000.00",
    payable_amount: "0.00",
    cash_return_received: "2000.00",
    cash_paid_to_employee: "0.00",
    employee_due_carried: "5000.00",
    employee_payable_carried: "0.00",
    payment_method: "cash",
    payment_reference: null,
    receive_account_head_id: 2135,
    payment_head_id: 1197,
    expense_head_id: 2115,
    payable_id: null,
    receivable_id: 202,
    bank: { id: 1197, name: "Cash receive bank" },
    accountLedgerName: { id: 2135, name: "Employee Suspense - Jahidul islam" },
    note: "November sales suspense settlement",
  });
  open("/update/1");
  await screen.findByText("SSI26110001");
  await screen.findByRole("button", { name: "Edit expense EXP26110001" });
  expect(screen.getByLabelText("Employee")).toHaveValue("");
  expect(
    screen.queryByRole("option", { name: "Jahidul islam (emp-224)" }),
  ).not.toBeInTheDocument();
  expect(screen.getByLabelText("Sector")).toHaveValue("");
  expect(screen.getByLabelText("Cash Return Received")).toHaveValue(2000);
  expect(screen.getByRole("option", { name: "Cash receive bank" })).toHaveValue(
    "1197",
  );
  expect(
    screen.getByText("Employee Due Carried:").parentElement,
  ).toHaveTextContent("5000.00");
  fireEvent.click(screen.getByRole("button", { name: "Update Settlement" }));
  await waitFor(() =>
    expect(api.update).toHaveBeenCalledWith(
      "1",
      expect.objectContaining({
        company_id: 3,
        sector_id: 5,
        sales_employee_id: 125,
        advance_amount: 12000,
        expense_total: 5000,
        used_total: 5000,
        return_amount: 7000,
        payable_amount: 0,
        cash_return_received: 2000,
        cash_paid_to_employee: 0,
        employee_due_carried: 5000,
        employee_payable_carried: 0,
        payment_method: "cash",
        receive_account_head_id: 2135,
        payment_head_id: 1197,
        expense_head_id: 2115,
        receivable_id: 1197,
        payable_id: null,
        suspense_ids: [1],
        expenses: [
          expect.objectContaining({
            id: 1,
            amount: 5000,
            voucherNumber: "EXP26110001",
            items,
          }),
        ],
      }),
    ),
  );
  expect(api.update.mock.calls[0][1]).not.toHaveProperty("suspense_id");
  expect(api.update.mock.calls[0][1]).not.toHaveProperty("suspenses");
});

it.each(["http-error", "response"])(
  "shows backend no-records message for %s and removes previous results",
  async (kind) => {
    open();
    await choose();
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await screen.findByText("ADV-8");
    const message =
      "No available approved suspense or expense found for the selected company, sector and employee.";
    const response = {
      status: "error",
      code: "NO_AVAILABLE_RECORDS",
      message,
      suspense: [],
      expense: [],
    };
    if (kind === "http-error")
      api.searchSuspenses.mockRejectedValueOnce({
        response: { data: response },
      });
    else api.searchSuspenses.mockResolvedValueOnce(response);
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(screen.queryByText("ADV-8")).not.toBeInTheDocument();
    expect(api.create).not.toHaveBeenCalled();
  },
);
