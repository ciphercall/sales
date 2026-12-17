import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import BatchPrintPreview from "./BatchPrintPreview";
import { printPartBounds, printPartData } from "./pdfBatchParts";
vi.mock("react-redux", () => ({
  useSelector: (selector) => selector({ layout: { skin: "default" } }),
}));
afterEach(cleanup);
const data = Array.from({ length: 1201 }, (_, index) => ({ id: index + 1 }));
const preview = (props) => (
  <div data-testid="preview">
    {props.data.length} records, first {props.data[0].id}, last{" "}
    {props.data.at(-1).id}
    <span>{props.summarySections.at(-1)?.title}</span>
  </div>
);
it("never renders a large PDF until a part is selected and renders only that part", () => {
  const renderPdf = vi.fn(preview);
  render(
    <BatchPrintPreview
      title="Test report"
      data={data}
      summarySections={[{ title: "Summary", fields: [] }]}
      renderPreview={renderPdf}
    />,
  );
  expect(renderPdf).not.toHaveBeenCalled();
  expect(
    screen.queryByRole("radio", { name: "Current page" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(screen.getByTestId("preview")).toHaveTextContent(
    "500 records, first 1, last 500",
  );
  expect(screen.getByTestId("preview")).toHaveTextContent(
    "Summary (full report)",
  );
  fireEvent.click(screen.getByRole("button", { name: "Next part" }));
  expect(screen.getByTestId("preview")).toHaveTextContent(
    "500 records, first 501, last 1000",
  );
  fireEvent.click(screen.getByRole("button", { name: "Next part" }));
  expect(screen.getByTestId("preview")).toHaveTextContent(
    "201 records, first 1001, last 1201",
  );
});
it("honors record ranges and keeps duplicate records", () => {
  const duplicate = Array.from({ length: 1201 }, () => ({ id: 9 }));
  render(
    <BatchPrintPreview
      title="Range report"
      data={duplicate}
      renderPreview={preview}
    />,
  );
  fireEvent.click(screen.getByRole("radio", { name: "Record range" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "From record" }), {
    target: { value: "501" },
  });
  fireEvent.change(screen.getByRole("spinbutton", { name: "To record" }), {
    target: { value: "510" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Generate Preview" }));
  expect(screen.getByTestId("preview")).toHaveTextContent(
    "10 records, first 9, last 9",
  );
});
it("carries ledger BF into later parts without recalculating balances", () => {
  const ledger = [
    { isBF: true, balance: 10 },
    ...Array.from({ length: 1000 }, (_, index) => ({
      id: index + 1,
      openingBalance: 10 + index,
      balance: 11 + index,
    })),
  ];
  const bounds = printPartBounds(ledger.length, { mode: "all", size: 500 }, 1);
  const rows = printPartData(ledger, bounds);
  expect(rows[0]).toMatchObject({ isBF: true, balance: 509 });
  expect(rows).toHaveLength(501);
  expect(rows[1].openingBalance).toBe(509);
  expect(ledger[0].balance).toBe(10);
});
