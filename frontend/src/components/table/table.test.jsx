import GroupedRecordsTable from "./GroupedRecordsTable";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  DataTable,
  RowActions,
  TableFilters,
  TableFooter,
  TableCard,
} from "./index";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("shared table UI", () => {
  it("shows the shared wave loader without replacing table content during refresh", () => {
    const { rerender } = render(
      <TableCard title="Example" onReload={() => {}}>
        <p>Existing rows</p>
      </TableCard>,
    );
    const content = screen.getByText("Existing rows");
    rerender(
      <TableCard title="Example" loading onReload={() => {}}>
        <p>Existing rows</p>
      </TableCard>,
    );
    expect(
      screen.getByRole("progressbar", { name: "Updating data" }),
    ).toBeVisible();
    expect(screen.getByText("Existing rows")).toBe(content);
    expect(screen.getByRole("button", { name: "Reload table" })).toBeDisabled();
    rerender(
      <TableCard title="Example" onReload={() => {}}>
        <p>Updated rows</p>
      </TableCard>,
    );
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.getByText("Updated rows")).toBeVisible();
  });
  it("renders custom cells, expanded content and a caller-provided footer", () => {
    render(
      <DataTable
        columns={[
          { key: "name", header: "Name" },
          {
            key: "amount",
            header: "Amount",
            render: (row) => `BDT ${row.amount}`,
          },
        ]}
        data={[{ id: 7, name: "Example", amount: 125 }]}
        renderExpandedRow={(row) => <span>Details for {row.id}</span>}
        footer={
          <TableFooter>
            <tr>
              <td colSpan={2}>Total 125</td>
            </tr>
          </TableFooter>
        }
      />,
    );
    expect(screen.getByText("BDT 125")).toBeInTheDocument();
    expect(screen.getByText("Details for 7").closest("td")).toHaveAttribute(
      "colspan",
      "2",
    );
    expect(document.querySelector("tfoot")).toHaveTextContent("Total 125");
    expect(document.querySelector("thead")).toHaveClass("bg-amber-500");
  });

  it("distinguishes loading from an empty response", () => {
    const { rerender } = render(
      <DataTable columns={[{ key: "id", header: "ID" }]} loading />,
    );
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    rerender(
      <DataTable
        columns={[{ key: "id", header: "ID" }]}
        emptyMessage="Nothing found"
      />,
    );
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
  });

  it("submits filters, prevents duplicate searches while loading and resets independently", () => {
    const search = vi.fn(),
      reset = vi.fn();
    const { rerender } = render(
      <TableFilters onSearch={search} onReset={reset}>
        <input aria-label="Keyword" />
      </TableFilters>,
    );
    fireEvent.submit(screen.getByLabelText("Keyword").closest("form"));
    expect(search).toHaveBeenCalledTimes(1);
    rerender(
      <TableFilters onSearch={search} onReset={reset} loading>
        <input aria-label="Keyword" />
      </TableFilters>,
    );
    fireEvent.submit(screen.getByLabelText("Keyword").closest("form"));
    expect(search).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Search" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(reset).toHaveBeenCalledOnce();
  });

  it("filters unauthorized actions and passes the row to an enabled action", () => {
    localStorage.setItem(
      "user",
      JSON.stringify({ permissions: ["item.read"] }),
    );
    const onAction = vi.fn(),
      row = { id: 9 };
    render(
      <RowActions
        row={row}
        onAction={onAction}
        actions={[
          { value: "view", label: "View", permission: "item.read" },
          { value: "delete", label: "Delete", permission: "item.delete" },
          { value: "locked", label: "Locked", disabled: true },
        ]}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Delete" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
    expect(screen.getByRole("button", { name: "Locked" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(onAction).toHaveBeenCalledWith("view", row);
    expect(screen.getByRole("button", { name: "Row actions" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});

it("numbers displayed rows continuously after sorting without changing record IDs", () => {
  render(
    <GroupedRecordsTable
      data={[{ id: 6313 }, { id: 6314 }]}
      schema={[
        {
          key: "order",
          label: "Order",
          fields: [
            { key: "id", label: "SL", rowNumber: true, value: (row) => row.id },
          ],
        },
      ]}
      sortFields={[{ key: "id", label: "ID", value: (row) => row.id }]}
      pagination={{ first: 10, rows: 10, page: 1, totalRecords: 50 }}
      showStatus={false}
      defaultAscending={false}
      actionCell={({ row }) => <button>Record {row.id}</button>}
      renderFooter={() => null}
    />,
  );
  const rows = document.querySelectorAll("tbody tr");
  expect(rows[0]).toHaveTextContent("SL: 11");
  expect(rows[1]).toHaveTextContent("SL: 12");
  expect(rows[0]).toHaveTextContent("Record 6314");
  fireEvent.click(screen.getByRole("button", { name: /Descending/ }));
  expect(document.querySelector("tbody tr")).toHaveTextContent("SL: 11");
  expect(document.querySelector("tbody tr")).toHaveTextContent("Record 6313");
});
