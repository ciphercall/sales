import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ReportView from "./ReportView";
import {
  reportColumns,
  reportSortFields,
  amount,
  money,
} from "./reportColumns";
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
afterEach(cleanup);
const row = {
  id: 1,
  voucherNo: "PR001",
  recDate: "2026-11-11",
  companyname: "Example Company",
  paymentforname: "Feed",
  chartofheadname: "Example Dealer",
  bankname: "Example Bank",
  amount: "1,200.50",
  trxId: "TX123",
  ref: "Ref123",
  checkNo: "CH123",
  checkDate: "2026-11-12",
  note: "Example Note",
};
it("keeps all original report fields and aligns the total under the amount column across pages", () => {
  render(
    <GroupedRecordsTable
      data={Array.from({ length: 26 }, (_, index) => ({
        ...row,
        id: index + 1,
      }))}
      schema={reportColumns}
      sortFields={reportSortFields}
      totalValue={amount}
      totalKey="amount"
      formatMoney={money}
      showStatus={false}
    />,
  );
  const first = document.querySelector("tbody tr");
  for (const value of [
    "PR001",
    "11/11/2026",
    "Example Company",
    "Feed",
    "Example Dealer",
    "Example Bank",
    "1,200.50",
    "TX123",
    "Ref123",
    "CH123",
    "12/11/2026",
    "Example Note",
  ])
    expect(first).toHaveTextContent(value);
  expect(
    screen.queryByRole("columnheader", { name: "Status" }),
  ).not.toBeInTheDocument();
  const footer = document.querySelector("tfoot tr");
  expect(footer.children).toHaveLength(2);
  expect(footer.lastElementChild).toHaveTextContent("31,213.00");
  fireEvent.click(screen.getAllByRole("button", { name: "Next" }).at(-1));
  expect(document.querySelectorAll("tbody tr")).toHaveLength(1);
  expect(footer.lastElementChild).toHaveTextContent("31,213.00");
});
it("opens report details with the shared print header and permanent signature lines", () => {
  render(<ReportView row={row} />);
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Print details" }),
  ).toBeInTheDocument();
  expect(screen.getByText("Prepared By")).toBeInTheDocument();
  expect(screen.getByText("Authorized By")).toBeInTheDocument();
});
