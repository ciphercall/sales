// @vitest-environment node

import { renderToBuffer } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import TablePdfDocument from "@/components/ui/TablePdfDocument";
import {
  pdfColumnWidths,
  pdfSelectedColumnLines,
} from "@/components/ui/pdfColumnLines";
import {
  receivePrintColumns,
  receivePrintDetails,
  receiveTableColumns,
} from "./receiveColumns";

it("fits 72 receive records into a compact PDF with balanced column widths", async () => {
  expect(receivePrintColumns.map((column) => column.label)).toEqual([
    "Status",
    ...receiveTableColumns.map((column) => column.label),
  ]);
  expect(
    receivePrintColumns
      .flatMap((column) => column.fields || [])
      .map((field) => field.key),
  ).not.toContain("items");
  const widths = pdfColumnWidths(receivePrintColumns);
  expect(widths.map((width) => Math.round(parseFloat(width)))).toEqual([
    8, 16, 21, 13, 16, 10, 16,
  ]);
  const columns = receivePrintColumns.map((column, index) => ({
    ...column,
    width: widths[index],
    ...(column.fields && {
      lines: (row) => pdfSelectedColumnLines(column, column.fields, row),
    }),
  }));
  const data = Array.from({ length: 72 }, (_, index) => ({
    id: index + 1,
    recId: `ER-${index + 1}`,
    date: "2026-11-22",
    transferFrom: { name: "Main Farm" },
    recStore: { name: "Sales Store" },
    details: [{ product: { productName: "Egg" }, rQty: 120 }],
    status: "approved",
  }));

  const details = receivePrintDetails[0];
  expect(details.footerValue([{ rQty: "120" }, { rQty: "80.5" }], "rQty")).toBe(
    "200.50",
  );
  expect(details.footerValue([], "product")).toBe("Total");
  expect(details.footerValue([], "batchNo")).toBe("");
  const buffer = await renderToBuffer(
    <TablePdfDocument
      title="Egg Receive"
      data={data}
      columns={columns}
      recordTables={receivePrintDetails}
    />,
  );
  const document = await PDFDocument.load(buffer);
  expect(document.getPageCount()).toBeLessThan(22);
});
