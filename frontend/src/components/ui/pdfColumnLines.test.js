import { test } from "vitest";
import assert from "node:assert/strict";
import {
  pdfColumnLines,
  pdfSelectedColumnLines,
  pdfColumnWidths,
} from "./pdfColumnLines.js";

test("PDF supports multi-line columns and scalar value columns", () => {
  const row = { amount: 0, name: "Employee" };
  assert.deepEqual(pdfColumnLines({ lines: (r) => [r.name, r.amount] }, row), [
    "Employee",
    0,
  ]);
  assert.deepEqual(pdfColumnLines({ value: (r) => r.amount }, row), [0]);
  assert.deepEqual(pdfColumnLines({ value: (r) => r.name }, row), ["Employee"]);
  assert.deepEqual(pdfColumnLines({ lines: () => "Single line" }, row), [
    "Single line",
  ]);
  assert.deepEqual(pdfColumnLines({ selector: (r) => r.name }, row), [
    "Employee",
  ]);
  assert.deepEqual(pdfColumnLines({ key: "amount" }, row), [0]);
  assert.deepEqual(pdfColumnLines({ key: "missing" }, row), ["—"]);
});

test("grouped print fields retain labels, missing values and zero after selection", () => {
  const fields = [
    { key: "period", label: "Period", value: (r) => r.period },
    { key: "year", label: "Year", value: (r) => r.year },
    { key: "amount", label: "Amount", value: (r) => r.amount },
    { key: "from", label: "From", value: (r) => r.from },
  ];
  assert.deepEqual(
    pdfSelectedColumnLines(
      { fields },
      fields,
      { period: "monthly", year: 2026, amount: 0 },
      new Set(["year"]),
    ),
    [
      { label: "Period", value: "monthly" },
      { label: "Amount", value: 0 },
      { label: "From", value: "—" },
    ],
  );
  assert.deepEqual(
    pdfSelectedColumnLines({ fields: [fields[0]] }, [fields[0]], {
      period: "monthly",
    }),
    [{ label: "Period", value: "monthly" }],
  );
});
test("inferred lines and structured formatting are preserved", () => {
  const fields = [
    { key: "line-0", label: "Value 1", value: () => "Date: 2026-09-01" },
  ];
  assert.deepEqual(pdfSelectedColumnLines({}, fields, {}), [
    "Date: 2026-09-01",
  ]);
  const structured = [
    {
      key: "amount",
      label: "Amount",
      value: () => ({ value: 0, boldValue: true }),
    },
  ];
  assert.deepEqual(
    pdfSelectedColumnLines({ fields: structured }, structured, {}),
    [{ label: "Amount", value: 0, boldValue: true }],
  );
});

test("status print columns stay narrow while other columns retain their proportions", () => {
  assert.deepEqual(
    pdfColumnWidths([{ key: "status" }, { key: "name" }, { key: "amount" }]),
    ["5%", "47.5%", "47.5%"],
  );
  const widths = pdfColumnWidths([
    { key: "status", width: 6 },
    { key: "people", width: 60 },
    { key: "target", width: 34 },
  ]).map(parseFloat);
  assert.equal(widths[0], 5);
  assert.ok(Math.abs(widths.reduce((a, b) => a + b, 0) - 100) < 0.00001);
  assert.ok(Math.abs(widths[1] / widths[2] - 60 / 34) < 0.00001);
  assert.deepEqual(pdfColumnWidths([{ key: "status" }]), ["100%"]);
});
