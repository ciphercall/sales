import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SuspenseIssueIndex from "./SuspenseIssueIndex";
import IssueStatusModal from "./components/IssueStatusModal";
import { groupIssues, issueToForm, validateIssue } from "./issueHelpers";

const { getAll } = vi.hoisted(() => ({ getAll: vi.fn() }));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ title, data, columns, summarySections }) => (
    <div data-testid="pdf">
      {title}
      {data.map((row) =>
        columns.map((column) => (
          <span key={`${row.id}-${column.key}`}>
            {column.lines
              ? column.lines(row).join(" ")
              : column.value
                ? column.value(row)
                : row[column.key]}
          </span>
        )),
      )}
      {summarySections
        .flatMap((section) => section.fields)
        .map((field, index) => (
          <span key={index}>
            {field.label}: {field.value}
          </span>
        ))}
    </div>
  ),
}));
vi.mock("@/services/SuspenseIssueService", () => ({
  default: class {
    getAll = getAll;
  },
}));
vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (selector) => selector({ auth: { user: { isSuperAdmin: 1 } } }),
}));
vi.mock("./useIssueLookups", () => ({
  default: () => ({
    companyOptions: [{ value: 1, label: "Accounts Company" }],
    sectorOptions: [{ value: 2, label: "Head Office" }],
    employeeOptions: [{ value: 4, label: "Office Employee" }],
    bankOptions: [],
  }),
}));
vi.mock("@react-pdf/renderer", () => ({
  PDFViewer: ({ children }) => <div data-testid="pdf">{children}</div>,
  StyleSheet: { create: (v) => v },
  Document: ({ children }) => <div>{children}</div>,
  Page: ({ children }) => <div>{children}</div>,
  View: ({ children }) => <div>{children}</div>,
  Text: ({ children }) => <span>{children}</span>,
}));
vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn().mockResolvedValue({ isConfirmed: true }) },
}));
const rows = [
  {
    id: 1,
    company: { id: 2, company_code: "TP-2", nameEn: "Dhaka to Rajshahi" },
    advance_amount: "4000",
    payment_method: "cash",
    paymentHead_id: 5,
    account_head: 10,
    status: "pending",
    voucher_number: "V-1",
  },
  {
    id: 2,
    company: { id: 2, company_code: "TP-2", nameEn: "Dhaka to Rajshahi" },
    advance_amount: "2000",
    payment_method: "online banking",
    paymentHead_id: 6,
    account_head: 11,
    status: "pending",
    voucher_number: "V-2",
  },
];
beforeEach(() => {
  localStorage.setItem("user", JSON.stringify({ isSuperAdmin: 1 }));
  getAll.mockReset().mockResolvedValue({
    data: rows,
    total: 2,
    current_page: 1,
    per_page: 50,
    totalAdvanceAmount: 6000,
    totalStatus: { pending: 2 },
  });
});
afterEach(cleanup);
const open = () =>
  render(
    <MemoryRouter>
      <SuspenseIssueIndex />
    </MemoryRouter>,
  );

describe("Company suspense issues", () => {
  it("maps canonical requested, approved, settled and remaining amounts to matching columns", async () => {
    getAll.mockResolvedValue({
      data: [
        {
          id: 4,
          company: { id: 3, nameEn: "Demo Trading Ltd." },
          sector: { id: 5, name: "Central office" },
          employee: {
            employeeId: 29,
            employeeName: "Hosneara Akter (emp-128)",
          },
          accountLedgerName: {
            id: 2136,
            name: "Employee Suspense - Hosneara Akter",
          },
          bank: { id: 18, name: "Investment Income - Stocks" },
          voucher_number: "SSI26110004",
          issue_date: "2026-11-01T18:00:00.000000Z",
          requested_amount: "122.00",
          approved_amount: "0.00",
          settled_amount: "0.00",
          remaining_amount: "0.00",
          advance_amount: "999.00",
          payment_method: "cash",
          payment_reference: "asdasd",
          purpose: "Breakdown",
          note: "sadasdas",
          cr_by: "Super Admin",
          app_by: null,
          status: "pending",
        },
      ],
      total: 1,
      current_page: 1,
      per_page: 50,
      totalStatus: { pending: 1 },
    });
    open();
    await screen.findByText("SSI26110004");
    for (const label of [
      "Employee / Sector",
      "Voucher / Issue Date",
      "Amounts",
      "Accounts / Payment",
      "Purpose / Note",
      "Authorization",
    ]) {
      expect(
        screen.getByRole("columnheader", { name: label }),
      ).toBeInTheDocument();
    }
    expect(
      screen.queryByRole("columnheader", { name: "Advance Amount" }),
    ).not.toBeInTheDocument();
    const footer = document.querySelector("tfoot tr");
    expect(
      Array.from(footer.children[1].firstChild.children).map(
        (field) => field.textContent,
      ),
    ).toEqual([
      "Requested Amount:122.00",
      "Approved Amount:0.00",
      "Settled Amount:0.00",
      "Remaining Amount:0.00",
    ]);
    const issueRow = screen.getByText("SSI26110004").closest("tr");
    expect(issueRow.children).toHaveLength(8);
    expect(issueRow.children[2]).toHaveTextContent(
      "Hosneara Akter (emp-128)Sector: Central office",
    );
    expect(
      screen.getByText("Employee Suspense - Hosneara Akter"),
    ).toBeInTheDocument();
    expect(screen.getByText("Investment Income - Stocks")).toBeInTheDocument();
    expect(screen.getByText("Total: BDT 122.00")).toBeInTheDocument();
    expect(screen.queryByText("999.00")).not.toBeInTheDocument();
  });
  it("groups bills by company and totals advance_amount without modifying records", () => {
    const copy = JSON.stringify(rows),
      groups = groupIssues(rows);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ total: 6000, rows });
    expect(JSON.stringify(rows)).toBe(copy);
    expect(issueToForm({ bank: null }).paymentHead_id).toBe("");
    expect(
      validateIssue({
        company_id: 2,
        sector_id: 1,
        employee_id: 1,
        issue_date: "2026-10-28",
        advance_amount: "bad",
        payment_method: "cash",
        paymentHead_id: 5,
      }),
    ).toMatch(/greater than zero/);
  });
  it("uses the shared amber table, grouped totals, and print preview", async () => {
    open();
    await screen.findByText("V-1");
    expect(screen.getAllByText(/Dhaka to Rajshahi/)).toHaveLength(1);
    expect(screen.getByText("2 bills")).toBeInTheDocument();
    expect(document.querySelector("tfoot")).toHaveTextContent("6000.00");
    expect(document.querySelector("thead")).toHaveClass("bg-amber-500");
    fireEvent.click(
      screen.getByRole("button", { name: "Print Suspense Issues" }),
    );
    expect(await screen.findByTestId("pdf")).toHaveTextContent("6000.00");
    fireEvent.click(screen.getByRole("button", { name: "Close Print" }));
    expect(screen.queryByTestId("pdf")).not.toBeInTheDocument();
  });
  it("searches and resets Company, Sector, Employee and date filters", async () => {
    open();
    await screen.findByText("V-1");
    for (const [label, option] of [
      ["Company", "Accounts Company"],
      ["Sector", "Head Office"],
      ["Employee", "Office Employee"],
    ]) {
      fireEvent.mouseDown(
        screen
          .getByRole("combobox", { name: label })
          .closest(".select__control"),
      );
      fireEvent.click(screen.getByText(option));
    }
    fireEvent.change(screen.getByLabelText("Start Date"), {
      target: { value: "2026-10-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() =>
      expect(getAll).toHaveBeenLastCalledWith(
        expect.objectContaining({
          start_date: "2026-10-01",
          company_id: [1],
          sector_id: [2],
          employee_id: [4],
        }),
        1,
        50,
      ),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Reset" })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() =>
      expect(getAll).toHaveBeenLastCalledWith(
        expect.objectContaining({
          start_date: "",
          company_id: [],
          employee_id: [],
          sector_id: [],
        }),
        1,
        50,
      ),
    );
  });
  it("recovers from API failure and keeps the empty table usable", async () => {
    getAll.mockRejectedValueOnce(new Error("API unavailable"));
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "API unavailable",
    );
    getAll.mockResolvedValueOnce({
      data: [],
      total: 0,
      current_page: 1,
      per_page: 50,
      totalAdvanceAmount: 0,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Reload suspense issues" }),
    );
    expect(
      await screen.findByText("No suspense issues available"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("preserves each bulk record payment payload and retries only failed records", async () => {
    const updateStatus = vi
      .fn()
      .mockResolvedValueOnce({ success: true })
      .mockRejectedValueOnce(new Error("Temporary failure"))
      .mockResolvedValue({ success: true });
    const onSaved = vi.fn();
    render(
      <IssueStatusModal
        rows={rows}
        service={{ updateStatus }}
        lookups={{}}
        onClose={() => {}}
        onSaved={onSaved}
      />,
    );
    fireEvent.click(screen.getAllByRole("radio")[1]);
    fireEvent.submit(
      screen.getByRole("button", { name: "Update Status" }).closest("form"),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "1 of 2 updates failed",
    );
    expect(updateStatus.mock.calls).toEqual([
      [
        1,
        {
          status: "approved",
          approved_amount: 4000,
          payment_method: "cash",
          payment_head_id: 5,
          account_head: 10,
        },
      ],
      [
        2,
        {
          status: "approved",
          approved_amount: 2000,
          payment_method: "online banking",
          payment_head_id: 6,
          account_head: 11,
        },
      ],
    ]);
    expect(onSaved).not.toHaveBeenCalled();
    fireEvent.submit(
      screen.getByRole("button", { name: "Update Status" }).closest("form"),
    );
    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(updateStatus).toHaveBeenCalledTimes(3);
    expect(updateStatus.mock.calls[2][0]).toBe(2);
  });
});
