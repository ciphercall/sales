import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import BankListTable from "./BankListTable";
import BankListPdf from "./BankListPdf";
import { bankListColumns } from "./bankListColumns";
vi.mock("@/components/ui/TablePdfViewer", () => ({
  default: ({ title, data, columns, summarySections }) => (
    <div data-testid="global-bank-print">
      {title}
      {data.map((row) =>
        columns.map((column) => (
          <span key={`${row.id}-${column.key}`}>
            {column.lines ? column.lines(row).join(" ") : column.value(row)}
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
afterEach(cleanup);
const bank = {
  id: 7,
  company: { nameEn: "Example Company" },
  shortName: "ABL",
  bankName: "Example Bank",
  accountNo: "000123",
  accountHolder: "Example Holder",
  bankaAccountType: "Savings Account",
  routingNo: "001122",
  bankBranch: "Central Branch",
  contactNo: "01700000000",
  bankAddress: "Example Address",
  isCash: "Yes",
  isMobileBanking: false,
  partyCurrentBalance: "1234.50",
  note: "Account note",
  crBy: "Super Admin",
  status: "active",
};
it("keeps every existing information field in grouped columns and retains action/status controls", () => {
  render(
    <BankListTable
      data={[bank]}
      actionCell={({ row }) => <button>Edit bank {row.id}</button>}
      statusCell={() => <button>Update status</button>}
    />,
  );
  const record = screen.getByText("Example Bank").closest("tr");
  for (const value of [
    "Example Company",
    "ABL",
    "Example Bank",
    "000123",
    "Example Holder",
    "Savings Account",
    "001122",
    "Central Branch",
    "01700000000",
    "Example Address",
    "Account note",
    "Super Admin",
    "1,234.50",
  ]) {
    expect(record).toHaveTextContent(value);
  }
  expect(record).toHaveTextContent("Is Cash: Yes");
  expect(record).toHaveTextContent("Is Mobile Banking: No");
  expect(
    within(record).getByRole("button", { name: "Edit bank 7" }),
  ).toBeInTheDocument();
  expect(
    within(record).getByRole("button", { name: "Update status" }),
  ).toBeInTheDocument();
  const headers = screen.getAllByRole("columnheader");
  expect(headers).toHaveLength(9);
  expect(headers[0]).toHaveTextContent("Actions");
  expect(headers[1]).toHaveTextContent("Status");
});
it("sorts and paginates all records without dropping hidden-page balances", () => {
  render(
    <BankListTable
      data={Array.from({ length: 26 }, (_, index) => ({
        ...bank,
        id: index + 1,
        partyCurrentBalance: index + 1,
      }))}
    />,
  );
  expect(document.querySelectorAll("tbody tr")).toHaveLength(25);
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(document.querySelector("tbody tr")).toHaveTextContent("26.00");
  fireEvent.change(screen.getByLabelText("Sort by"), {
    target: { value: "balance" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Ascending/ }));
  expect(document.querySelector("tbody tr")).toHaveTextContent("26.00");
  expect(document.querySelector("tfoot")).toHaveTextContent("351.00");
});
it("uses the shared PDF viewer with every original bank field available for selection", async () => {
  render(<BankListPdf data={[bank]} generatedAt="11/11/2026" />);
  const preview = await screen.findByTestId("global-bank-print");
  expect(preview).toHaveTextContent("Total Balance: 1,234.50");
  for (const value of [
    "Example Company",
    "000123",
    "001122",
    "01700000000",
    "Example Address",
    "Super Admin",
    "Account note",
    "active",
  ])
    expect(preview).toHaveTextContent(value);
  expect(
    bankListColumns.flatMap(
      (column) => column.fields?.map((field) => field.key) || [column.key],
    ),
  ).toEqual(
    expect.arrayContaining([
      "id",
      "company",
      "shortName",
      "bankName",
      "accountNo",
      "bankaAccountType",
      "accountHolder",
      "routingNo",
      "bankBranch",
      "contactNo",
      "bankAddress",
      "isCash",
      "isMobileBanking",
      "balance",
      "status",
      "crBy",
      "note",
    ]),
  );
});
