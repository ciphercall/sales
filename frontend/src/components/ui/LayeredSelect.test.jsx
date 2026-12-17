import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Modal from "./Modal";
import LayeredSelect from "./LayeredSelect";
afterEach(cleanup);
it("portals filter menus above sticky table headers and preserves selection", () => {
  const { container } = render(
    <div style={{ position: "relative", zIndex: 1 }}>
      <LayeredSelect
        classNamePrefix="select"
        options={[{ value: 1, label: "North" }]}
      />
    </div>,
  );
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
  const menu = screen.getByRole("listbox");
  expect(container.contains(menu)).toBe(false);
  expect(menu.closest(".select__menu-portal")).toHaveStyle({
    zIndex: "100000",
  });
  fireEvent.click(screen.getByRole("option", { name: "North" }));
  expect(container).toHaveTextContent("North");
});
it("keeps modal menus inside the dialog for focus trapping", () => {
  render(
    <div role="dialog">
      <LayeredSelect options={[{ value: 2, label: "South" }]} />
    </div>,
  );
  fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
  expect(screen.getByRole("dialog").contains(screen.getByRole("listbox"))).toBe(
    true,
  );
});

it("selecting an option inside a real modal does not trigger outside-close", async () => {
  const close = vi.fn();
  const change = vi.fn();
  render(
    <Modal
      activeModal
      centered
      title="Status"
      onClose={close}
      labelClass="hidden"
    >
      <LayeredSelect
        options={[{ value: "approved", label: "Approved" }]}
        onChange={change}
      />
    </Modal>,
  );
  const input = await screen.findByRole("combobox");
  fireEvent.keyDown(input, { key: "ArrowDown" });
  const list = await screen.findByRole("listbox");
  expect(list.closest("[data-modal-panel]")).not.toBeNull();
  const option = screen.getByRole("option", { name: "Approved" });
  fireEvent.mouseDown(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
  expect(change).toHaveBeenCalled();
  expect(close).not.toHaveBeenCalled();
});
