import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import SuspenseIssueTable from "./SuspenseIssueTable";
import SuspenseIssueDetails from "./SuspenseIssueDetails";
import PrintSuspenseIssues from "./PrintSuspenseIssues";
import SuspenseExpTable from "../suspense-expense-settlement/SuspenseExpTable";
import PrintSettlements from "../suspense-expense-settlement/PrintSettlements";
import { View, Printing } from "../suspense-expense-settlement/ViewOrPrinting";
const { getOne } = vi.hoisted(() => ({ getOne: vi.fn() }));
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ data, columns }) => (
    <div>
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
    </div>
  ),
}));
vi.mock("@/services/SuspenseIssueService", () => ({
  default: class {
    getOne = getOne;
  },
}));
vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({ auth: { user: { isSuperAdmin: 1 } } }),
}));
vi.mock("@react-pdf/renderer", () => ({
  StyleSheet: { create: (s) => s },
  Document: ({ children }) => <div>{children}</div>,
  Page: ({ children }) => <div>{children}</div>,
  View: ({ children }) => <div>{children}</div>,
  Text: ({ children }) => <span>{children}</span>,
}));
const data = {
  id: 1,
  company: { id: 2, nameEn: "Example company" },
  sector: { id: 3, name: "Example sector" },
  employee: { employeeId: 4, employeeName: "Example employee" },
  advance_amount: 1000,
  expense_total: 0,
  payable_amount: 1000,
  status: "pending",
  suspense: [],
  expense: [],
  fuel_details: [],
};
afterEach(cleanup);
it.each([
  [
    "Suspense table",
    () => (
      <SuspenseIssueTable
        data={[data]}
        selectedIds={[]}
        setSelectedIds={() => {}}
      />
    ),
  ],
  ["Suspense PDF", () => <PrintSuspenseIssues data={[data]} />],
  ["Settlement table", () => <SuspenseExpTable data={[data]} />],
  ["Settlement PDF", () => <PrintSettlements data={[data]} />],
  ["Settlement view", () => <View data={data} />],
  ["Settlement detail print", () => <Printing data={data} />],
])("renders Accounts entities in %s", async (_, component) => {
  localStorage.setItem("user", JSON.stringify({ isSuperAdmin: 1 }));
  const { container } = render(<MemoryRouter>{component()}</MemoryRouter>);
  await waitFor(() => expect(container).toHaveTextContent("Example company"));
  expect(container).toHaveTextContent("Example sector");
  expect(container).toHaveTextContent("Example employee");
  expect(container.textContent).not.toMatch(/\b(?:Trip|Vehicle|Driver)\b/i);
});
it("renders Company, Sector and Employee on the issue details page", async () => {
  localStorage.setItem("user", JSON.stringify({ isSuperAdmin: 1 }));
  getOne.mockResolvedValue(data);
  const { container } = render(
    <MemoryRouter initialEntries={["/details/1"]}>
      <Routes>
        <Route path="/details/:id" element={<SuspenseIssueDetails />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText("Example company");
  expect(screen.getByText("Example sector")).toBeInTheDocument();
  expect(screen.getByText("Example employee")).toBeInTheDocument();
  expect(container.textContent).not.toMatch(/\b(?:Trip|Vehicle|Driver)\b/i);
});
