import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import VendorClosingBalance from "./VendorClosingBalance";
import VendorBalanceView from "./VendorBalanceView";
const { report } = vi.hoisted(() => ({ report: vi.fn() }));
vi.mock("@/services/ScmVendorService", () => ({
  default: class {
    vendorClosingBalanceReport = report;
    getAll2 = async () => [
      {
        id: 1,
        ledgerId: 77,
        companyId: 3,
        legal_name: "Local Vendor",
        vendor_code: "V01",
        vendor_category: "local",
        status: "active",
      },
      {
        id: 2,
        ledgerId: 88,
        companyId: 4,
        legal_name: "Foreign Vendor",
        vendor_code: "V02",
        vendor_category: "foreign",
        status: "active",
      },
    ];
  },
}));
vi.mock("@/services/CompanyService", () => ({
  default: class {
    getAll = async () => [
      { id: 3, nameEn: "Company A" },
      { id: 4, nameEn: "Company B" },
    ];
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
vi.mock("react-select", () => ({
  default: ({ placeholder, options, value, onChange }) => (
    <select
      aria-label={placeholder}
      value={value?.value || ""}
      onChange={(event) =>
        onChange(
          options.find((item) => String(item.value) === event.target.value) ||
            null,
        )
      }
    >
      <option value="">All</option>
      {options.map((item) => (
        <option key={item.value} value={item.value}>
          {item.label}
        </option>
      ))}
    </select>
  ),
}));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data, summarySections }) => (
    <div data-testid="vendor-print">
      {data.length} records ·{" "}
      {summarySections[0].fields
        .map((field) => `${field.label}: ${field.value}`)
        .join(" · ")}
    </div>
  ),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const rows = [
  {
    ledgerId: 77,
    vendorName: "Local Vendor",
    vendorCode: "V01",
    vendorCategory: "local",
    companyName: "Company A",
    vendorBusinessType: "Trader",
    openingBalance: 10,
    totalDebit: 30,
    totalCredit: 20,
    closingBalance: 100,
  },
  {
    ledgerId: 88,
    vendorName: "Foreign Vendor",
    vendorCode: "V02",
    vendorCategory: "foreign",
    companyName: "Company B",
    openingBalance: 2,
    totalDebit: 50,
    totalCredit: 75,
    closingBalance: -25,
  },
];
function renderReport() {
  report.mockResolvedValue({
    reportData: rows,
    summary: {
      totalVendors: 2,
      zeroBalanceVendors: 0,
      plusBalanceVendors: 1,
      minusBalanceVendors: 1,
    },
  });
  render(
    <Provider store={configureStore({ reducer: () => ({}) })}>
      <VendorClosingBalance />
    </Provider>,
  );
}
it("keeps vendor ledger IDs, company-independent options and balance toggle payloads", async () => {
  renderReport();
  await screen.findByRole("option", { name: /Local Vendor/ });
  fireEvent.change(screen.getByRole("combobox", { name: "All Companies" }), {
    target: { value: "3" },
  });
  expect(
    screen.getByRole("option", { name: /Foreign Vendor/ }),
  ).toBeInTheDocument();
  fireEvent.change(screen.getByRole("combobox", { name: "All Vendors" }), {
    target: { value: "77" },
  });
  await waitFor(() =>
    expect(report).toHaveBeenLastCalledWith({
      companyId: 3,
      ledgerId: 77,
      vendorType: undefined,
      balanceType: "all",
    }),
  );
  fireEvent.change(screen.getByRole("combobox", { name: "All Vendor Types" }), {
    target: { value: "foreign" },
  });
  await waitFor(() =>
    expect(report).toHaveBeenLastCalledWith({
      companyId: 3,
      ledgerId: undefined,
      vendorType: "foreign",
      balanceType: "all",
    }),
  );
  expect(
    screen.queryByRole("option", { name: /Local Vendor/ }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Minus" }));
  await waitFor(() =>
    expect(report.mock.calls.at(-1)[0].balanceType).toBe("minus"),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Minus" }));
  await waitFor(() =>
    expect(report.mock.calls.at(-1)[0].balanceType).toBe("all"),
  );
});
it("preserves signed totals, sorts numeric columns and prints the entire filtered result", async () => {
  renderReport();
  await waitFor(() =>
    expect(document.querySelectorAll("tbody tr")).toHaveLength(2),
  );
  const toggle = screen.getByRole("button", { name: "Total", exact: true });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  const collapsed = document.querySelector("tfoot");
  expect(collapsed).toHaveTextContent("12.00");
  expect(collapsed).toHaveTextContent("80.00");
  expect(collapsed).toHaveTextContent("95.00");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const footer = document.querySelector("tfoot");
  expect(footer).toHaveTextContent("100.00");
  expect(footer).toHaveTextContent("25.00");
  expect(footer).toHaveTextContent("75.00");
  fireEvent.change(screen.getByLabelText("Sort by"), {
    target: { value: "openingBalance" },
  });
  expect(document.querySelector("tbody tr")).toHaveTextContent(
    "Foreign Vendor",
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Print Vendor Closing Balance" }),
  );
  expect(await screen.findByTestId("vendor-print")).toHaveTextContent(
    "Total Payable Amount: 100.00 · Total Advance Amount: 25.00 · Net Closing Balance: 75.00",
  );
});
it("uses the shared details print with all vendor balances and signatures", () => {
  render(<VendorBalanceView row={rows[0]} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Trader");
  expect(screen.getByText("Opening Balance")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
