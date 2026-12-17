import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import JournalVoucherFields from "./JournalVoucherFields";
afterEach(cleanup);
const props = {
  inputData: { voucherNo: "J001", voucherDate: "2026-11-24", companyId: 1, sectorId: 3, note: "Journal note" },
  companyOptions: [{ value: 1, label: "Company One" }, { value: 2, label: "Company Two" }],
  sectorOptions: [{ value: 3, label: "Central office" }],
};
it("preserves numeric company IDs and date values when editing shared fields", () => {
  const handleInputChange = vi.fn();
  render(<JournalVoucherFields {...props} handleInputChange={handleInputChange} />);
  expect(screen.getByLabelText("Journal No")).toHaveValue("J001");
  expect(screen.getByLabelText("Journal No")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Company"), { target: { value: "2" } });
  expect(handleInputChange).toHaveBeenCalledWith("companyId", 2);
  fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-11-25" } });
  expect(handleInputChange).toHaveBeenCalledWith("voucherDate", "2026-11-25");
});
it("keeps the existing sector selected when edit data contains a string ID", () => {
  render(<JournalVoucherFields {...props} inputData={{ ...props.inputData, sectorId: "3" }} isEdit handleInputChange={vi.fn()} />);
  expect(screen.getByText("Central office")).toBeInTheDocument();
  expect(screen.getByLabelText("Note")).toHaveValue("Journal note");
});
