import SuspenseExpTable from "./SuspenseExpTable";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SettlementIndex from "@/pages/suspense-expense-settlement/SettlementIndex.jsx";
import SuspenseTable from "./from/SuspenseTable";
import FuelTable from "./from/FuelTable";

vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ title, data, columns, detailFields }) => (
    <div data-testid="pdf-preview">
      <h2>{title}</h2>
      <span>{data.length} records</span>
      <span>{columns.length} columns</span>
      <span>{detailFields.length} detail fields</span>
    </div>
  ),
}));
const { getAll } = vi.hoisted(() => ({
  getAll: vi.fn(),
}));
vi.mock("@/services/SettlementService.js", () => ({
  default: class {
    getAll = getAll;
  },
}));
vi.mock("react-redux", () => ({
  useDispatch: () => () => {},
  useSelector: (selector) =>
    selector({
      auth: { user: { isSuperAdmin: 1, permissions: [] } },
      layout: { skin: "default" },
    }),
}));
vi.mock(
  "@/pages/suspense-expense-settlement/helpers/handleSweetAction.js",
  () => ({
    handleSweetAction: vi.fn(),
  }),
);
vi.mock(
  "@/pages/suspense-expense-settlement/components/FilterSection.jsx",
  () => ({
    default: ({ filters, setFilters, onSearch, onReset }) => (
      <>
        <input
          aria-label="Company filter"
          value={filters.company_id}
          onChange={(event) =>
            setFilters({
              ...filters,
              company_id: event.target.value,
            })
          }
        />
        <button onClick={onSearch}>Search</button>
        <button onClick={onReset}>Reset</button>
      </>
    ),
  }),
);
vi.mock("@react-pdf/renderer", () => ({
  PDFViewer: ({ children }) => <div data-testid="pdf-preview">{children}</div>,
  StyleSheet: { create: (styles) => styles },
  Document: ({ children }) => <div>{children}</div>,
  Page: ({ children }) => <div>{children}</div>,
  View: ({ children }) => <div>{children}</div>,
  Text: ({ children }) => <span>{children}</span>,
}));
vi.mock(
  "@/pages/suspense-expense-settlement/components/SettlementStatusForm.jsx",
  () => ({
    default: () => null,
  }),
);
const result = (meta = {}) => ({
  data: [
    {
      id: 1,
      company: {
        nameEn: "Settlement example",
      },
    },
  ],
  total: 101,
  current_page: 1,
  per_page: 50,
  totalStatus: {
    pending: 101,
  },
  ...meta,
});
beforeEach(() => {
  localStorage.setItem("user", JSON.stringify({ isSuperAdmin: 1 }));
  getAll.mockReset();
  getAll.mockResolvedValue(result());
});
afterEach(cleanup);
const open = () =>
  render(
    <MemoryRouter>
      <SettlementIndex />
    </MemoryRouter>,
  );
describe("Company settlement list", () => {
  it("uses shared tables for advance and fuel details while preserving their totals", () => {
    render(
      <>
        <SuspenseTable
          advanceTotal={250}
          suspenses={[{ id: 4, voucher_number: "ADV-4", advance_amount: 250 }]}
        />
        <FuelTable
          suspenses={[
            { id: 5, voucher_no: "FUEL-5", fuel_qty: 10, total_amount: 500 },
          ]}
        />
      </>,
    );
    expect(screen.getByText("ADV-4")).toBeInTheDocument();
    expect(screen.getByText("FUEL-5")).toBeInTheDocument();
    const footers = document.querySelectorAll("tfoot");
    fireEvent.click(footers[0].querySelector("button"));
    expect(footers[0]).toHaveTextContent("250.00");
    expect(footers[1]).toHaveTextContent("500.00");
    document
      .querySelectorAll("thead")
      .forEach((header) => expect(header).toHaveClass("bg-amber-500"));
  });
  it("keeps settlement-specific expanded details working with the shared table", async () => {
    getAll.mockResolvedValue(
      result({
        data: [
          {
            id: 1,
            company: { nameEn: "Settlement example" },
            suspense: [
              {
                id: 3,
                voucher_number: "ADV-TEST",
                advance_amount: 250,
                status: "approved",
              },
            ],
          },
        ],
      }),
    );
    open();
    await screen.findByText(/Settlement example/);
    fireEvent.click(
      screen.getByRole("button", { name: "Expand settlement 1" }),
    );
    expect(await screen.findAllByText("ADV-TEST")).toHaveLength(2);
    fireEvent.click(
      screen.getByRole("button", { name: "Collapse settlement 1" }),
    );
    expect(screen.getAllByText("ADV-TEST")).toHaveLength(1);
  });
  it.each([
    null,
    {},
    "invalid",
    { id: 3, voucher_number: "SINGLE-ADV", advance_amount: 250 },
  ])("renders non-array relations without crashing: %j", async (suspense) => {
    getAll.mockResolvedValue(
      result({
        data: [
          {
            id: 1,
            company: { nameEn: "Relation example" },
            suspense,
            expense_total: 75,
            expense: { id: 4, voucher_number: "SINGLE-EXP", amount: 75 },
            fuel_details: null,
          },
        ],
      }),
    );
    open();
    await screen.findByText("Relation example");
    fireEvent.click(screen.getByRole("button", { name: "Total" }));
    expect(document.querySelector("tfoot")).toHaveTextContent("75");
    fireEvent.click(
      screen.getByRole("button", { name: "Expand settlement 1" }),
    );
    expect(await screen.findByText("SINGLE-EXP")).toBeInTheDocument();
    if (suspense?.id) expect(screen.getAllByText("SINGLE-ADV")).toHaveLength(2);
  });
  it("uses settlement amounts and canonical suspenseDetails/expenses without Fuel", async () => {
    getAll.mockResolvedValue(
      result({
        data: [
          {
            id: 1,
            company: { nameEn: "Backend company" },
            sector: { name: "Central office" },
            employee: { employeeName: "Jahidul islam (emp-224)" },
            suspense: { id: 1, voucher_number: "SSI26110001" },
            advance_amount: "12000.00",
            expense_total: "5000.00",
            used_total: "5000.00",
            return_amount: "7000.00",
            payable_amount: "0.00",
            cash_return_received: "2000.00",
            cash_paid_to_employee: "0.00",
            employee_due_carried: "5000.00",
            suspenseDetails: [
              {
                id: 1,
                voucher_number: "SSI26110001",
                amount: "12000.00",
                requested_amount: "15000.00",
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
                status: "approved",
              },
            ],
          },
        ],
      }),
    );
    open();
    await screen.findByText("Backend company");
    const footer = document.querySelector("tfoot");
    const toggle = screen.getByRole("button", { name: "Total" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(footer).not.toHaveTextContent("Advance:");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(footer).toHaveTextContent("Advance:12,000.00");
    expect(footer).toHaveTextContent("Return:7,000.00");
    expect(footer).toHaveTextContent("Payable:0.00");
    expect(footer).toHaveTextContent("Cash Return Received:2,000.00");
    expect(document.querySelectorAll("thead th")).toHaveLength(8);
    expect(
      screen.getByRole("columnheader", { name: "Status" }),
    ).toBeInTheDocument();
    expect(document.querySelector("table")).toHaveClass("!table-fixed");
    expect(
      screen.queryByRole("columnheader", { name: /fuel|load.*unload/i }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Expand settlement 1" }),
    );
    expect(await screen.findByText("EXP26110001")).toBeInTheDocument();
    expect(screen.getByText("Dealer visit expense")).toBeInTheDocument();
    expect(screen.getByText("Cash")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /fuel/i }),
    ).not.toBeInTheDocument();
  });
  it("opens the project PDF preview from the green print button", async () => {
    open();
    await screen.findByText(/Settlement example/);
    fireEvent.click(screen.getByRole("button", { name: "Print Settlement" }));
    expect(await screen.findByTestId("pdf-preview")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Close Print" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close Print" }));
    expect(screen.queryByTestId("pdf-preview")).not.toBeInTheDocument();
  });
  it("keeps the amber table and reload visible when the API has no data", async () => {
    getAll.mockResolvedValue(result({ data: [], total: 0 }));
    open();
    expect(await screen.findByText("No data available")).toBeInTheDocument();
    expect(document.querySelector("thead")).toHaveClass("bg-amber-500");
    expect(
      screen.getByRole("button", { name: "Reload settlements" }),
    ).toBeEnabled();
  });
  it.each([false, true])(
    "supports pagination metadata as scalars or arrays (arrays: %s)",
    async (arrays) => {
      getAll.mockResolvedValue(
        result(
          arrays
            ? {
                total: [101],
                current_page: [2],
                per_page: [50],
              }
            : {
                current_page: 2,
              },
        ),
      );
      open();
      await screen.findByText(/Settlement example/);
      expect(
        screen.getByText(
          (_, element) =>
            element?.tagName === "P" &&
            element.textContent.replace(/\s+/g, " ") ===
              "Showing 51 to 100 of 101 results",
        ),
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/Rows per page/i)).toHaveValue("50");
    },
  );
  it("sends current filters when searching and clears them on reset", async () => {
    open();
    await screen.findByText(/Settlement example/);
    fireEvent.change(screen.getByLabelText("Company filter"), {
      target: {
        value: "12",
      },
    });
    fireEvent.click(screen.getByText("Search"));
    await waitFor(() =>
      expect(getAll).toHaveBeenLastCalledWith("12", "", "", "", "", "", 1, 50),
    );
    fireEvent.click(screen.getByText("Reset"));
    await waitFor(() =>
      expect(getAll).toHaveBeenLastCalledWith("", "", "", "", "", "", 1, 50),
    );
    expect(screen.getByLabelText("Company filter")).toHaveValue("");
  });
  it("stops loading after failure and allows a reload", async () => {
    getAll.mockRejectedValueOnce(new Error("API unavailable"));
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to load settlements",
    );
    const reload = screen.getByRole("button", {
      name: "Reload settlements",
    });
    expect(reload).toBeEnabled();
    fireEvent.click(reload);
    await screen.findByText(/Settlement example/);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

it.each(["pending", "approved", "settled", "declined"])(
  "opens status action from a %s settlement badge",
  (status) => {
    const action = vi.fn();
    render(
      <SuspenseExpTable data={[{ id: 10, status }]} handleAction={action} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Update status for settlement 10" }),
    );
    expect(action).toHaveBeenCalledWith(
      "status",
      expect.objectContaining({ id: 10, status }),
    );
  },
);
