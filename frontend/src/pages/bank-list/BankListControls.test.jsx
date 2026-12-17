import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { BankActionCell } from "./BankListControls";
const { getOne } = vi.hoisted(() => ({
  getOne: vi.fn().mockResolvedValue({ id: 7, shortName: "ABL" }),
}));
vi.mock("@/services/BankListService", () => ({
  default: class {
    getOne = getOne;
  },
}));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/authorization/Renderer", () => ({
  default: ({ children }) => children,
}));
vi.mock("@/components/ui/Modal", () => ({
  default: ({ activeModal, children }) =>
    activeModal ? <div role="dialog">{children}</div> : null,
}));
vi.mock("@/components/encaps/banklists/BankListDetails", () => ({
  default: ({ details }) => <p>Bank details: {details.shortName}</p>,
}));
vi.mock("@/components/encaps/banklists/UpdateBankListModal", () => ({
  default: ({ open }) =>
    open ? <div role="dialog">Edit bank modal</div> : null,
}));
vi.mock("@/components/encaps/banklists/UpdateBankListStatus", () => ({
  default: ({ open }) =>
    open ? <div role="dialog">Status bank modal</div> : null,
}));
vi.mock("@/components/encaps/banklists/DeleteBankListDialog", () => ({
  default: ({ open }) =>
    open ? <div role="dialog">Delete bank modal</div> : null,
}));
afterEach(cleanup);
it("opens View through the shared three-dot menu", async () => {
  render(
    <BankActionCell row={{ id: 7, status: "active" }} onReload={() => {}} />,
  );
  expect(
    screen.queryByRole("button", { name: "View" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  fireEvent.click(screen.getByRole("button", { name: "View" }));
  expect(await screen.findByText("Bank details: ABL")).toBeInTheDocument();
  expect(getOne).toHaveBeenCalledWith(7);
});
it.each(["Status", "Edit", "Delete"])(
  "opens %s through the action menu",
  (label) => {
    render(
      <BankActionCell row={{ id: 7, status: "active" }} onReload={() => {}} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
    fireEvent.click(screen.getByRole("button", { name: label }));
    expect(screen.getByRole("dialog")).toHaveTextContent(`${label} bank modal`);
  },
);
