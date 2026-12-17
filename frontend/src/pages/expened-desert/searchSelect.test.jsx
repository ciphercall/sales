import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SearchSelect } from "./ExpenedDesertForm";

afterEach(cleanup);

it("closes the previous dropdown when another opens and closes outside", () => {
  render(<>
    <SearchSelect label="Company" options={[]} onChange={vi.fn()} />
    <SearchSelect label="Sector" options={[]} onChange={vi.fn()} />
  </>);
  const [company, sector] = screen.getAllByRole("button", { name: "Search and select..." });
  fireEvent.click(company);
  expect(screen.queryByPlaceholderText("Search company...")).not.toBeNull();
  fireEvent.pointerDown(sector);
  fireEvent.click(sector);
  expect(screen.queryByPlaceholderText("Search company...")).toBeNull();
  expect(screen.queryByPlaceholderText("Search sector...")).not.toBeNull();
  fireEvent.pointerDown(document.body);
  expect(screen.queryByPlaceholderText("Search sector...")).toBeNull();
});

it("closes with Escape and still selects the original option ID", () => {
  const onChange = vi.fn();
  render(<SearchSelect label="Company" options={[{ value: 7, label: "Fair Farms" }]} onChange={onChange} />);
  const trigger = screen.getByRole("button", { name: "Search and select..." });
  fireEvent.click(trigger);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByPlaceholderText("Search company...")).toBeNull();
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: /Fair Farms/ }));
  expect(onChange).toHaveBeenCalledWith(7);
  expect(screen.queryByPlaceholderText("Search company...")).toBeNull();
});
