import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import DropdownMenu from "./DropdownMenu";
function Wrapper({ children }) { return <>{children}</>; }
describe("DropdownMenu", () => {
  it("supports nested action arrays and closes after a wrapped action", () => {
    const onClick = vi.fn();
    render(<DropdownMenu><Wrapper><button onClick={onClick}>Invoice / Challan</button></Wrapper>{["View", "Delete"].map(label => <button key={label}>{label}</button>)}{false}</DropdownMenu>);
    const toggle = screen.getByRole("button", { name: "Actions" });
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "View" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Invoice / Challan" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    cleanup();
  });
});
