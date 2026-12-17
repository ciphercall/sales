import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import TablePdfViewer from "./TablePdfViewer";
import { settlementPrintTables } from "@/pages/suspense-expense-settlement/PrintSettlements";

vi.mock("./pdfMonochromeLogo", () => ({
  getMonochromeLogo: () => Promise.resolve("logo"),
}));
vi.mock("./Icon", () => ({ default: () => null }));
vi.mock("./GlobalPdfViewer", () => ({
  default: ({ toolbarActions, children }) => (
    <div>
      {toolbarActions}
      {children}
    </div>
  ),
}));
vi.mock("./TablePdfDocument", () => ({
  default: ({ recordTables, data }) => (
    <div data-testid="document">
      {recordTables.map((table) => (
        <section key={table.key} aria-label={`${table.label} table`}>
          <h3>{table.label}</h3>
          {table.columns.map((column) => (
            <div key={column.key}>{column.label}</div>
          ))}
          {table.rows(data[0]).map((row) => (
            <div key={row.id}>{row.voucher_number}</div>
          ))}
        </section>
      ))}
    </div>
  ),
}));
afterEach(cleanup);

it("selects Suspense and Expenses tables and their columns independently for the PDF document", async () => {
  render(
    <TablePdfViewer
      title="Settlements"
      columns={[{ key: "id", label: "ID" }]}
      data={[
        {
          id: 1,
          suspense: [{ id: 1, voucher_number: "SSI-1" }],
          expense: [{ id: 2, voucher_number: "EXP-2" }],
        },
      ]}
      recordTables={settlementPrintTables}
    />,
  );
  await screen.findByRole("region", { name: "Suspense table" });
  fireEvent.click(screen.getByRole("button", { name: "Choose print columns" }));
  expect(
    screen.queryByRole("checkbox", { name: "Suspense: Purpose" }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Show columns for Suspense" }),
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Suspense: Purpose" }));
  expect(
    screen.getByRole("region", { name: "Suspense table" }),
  ).not.toHaveTextContent("Purpose");
  fireEvent.click(screen.getByRole("checkbox", { name: "Expenses" }));
  expect(
    screen.queryByRole("region", { name: "Expenses table" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Expenses" }));
  expect(
    screen.getByRole("region", { name: "Expenses table" }),
  ).toHaveTextContent("EXP-2");
  fireEvent.click(
    screen.getByRole("button", { name: "Clear Suspense columns" }),
  );
  expect(
    screen.queryByRole("region", { name: "Suspense table" }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Select all Suspense columns" }),
  );
  expect(
    screen.getByRole("region", { name: "Suspense table" }),
  ).toHaveTextContent("Purpose");
  expect(
    screen.getByRole("region", { name: "Expenses table" }),
  ).toHaveTextContent("Note");
  fireEvent.click(
    screen.getByRole("button", { name: "Hide columns for Suspense" }),
  );
  expect(
    screen.queryByRole("checkbox", { name: "Suspense: Purpose" }),
  ).not.toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Show columns for Expenses" }),
  );
  expect(
    screen.getByRole("checkbox", { name: "Expenses: Note" }),
  ).toBeInTheDocument();
});
