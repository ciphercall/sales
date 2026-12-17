import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import Navmenu from "./Navmenu";

const noop = vi.hoisted(() => vi.fn());
vi.mock("react-redux", () => ({ useDispatch: () => noop }));
vi.mock("@/hooks/useMobileMenu", () => ({ default: () => [false, noop] }));
vi.mock("@/services/AuthorizationService", () => ({
  default: class {
    hide() {
      return false;
    }
    canShow() {
      return true;
    }
  },
}));
vi.mock("@/components/ui/Icon", () => ({ default: () => null }));
vi.mock("react-collapse", () => ({
  Collapse: ({ isOpened, children }) =>
    isOpened ? <div>{children}</div> : null,
}));
afterEach(cleanup);

const menus = [
  {
    title: "Transactions",
    child: [
      {
        childtitle: "Suspense Issues",
        childlink: "suspense-issues",
        public: true,
      },
      {
        childtitle: "Settlements & Expenses",
        childlink: "expense-settles-index",
        public: true,
      },
    ],
  },
];

function Navigation() {
  const navigate = useNavigate();
  return (
    <button onClick={() => navigate("/update-expense-settle/42")}>
      Open settlement
    </button>
  );
}

it("opens and highlights the owning menu on direct load and navigation, while allowing collapse", () => {
  render(
    <MemoryRouter initialEntries={["/create-suspense-issue"]}>
      <Navmenu menus={menus} />
      <Navigation />
    </MemoryRouter>,
  );
  const parent = screen.getByRole("button", {
    name: "Transactions → Suspense Issues",
  });
  expect(parent).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("link", { name: "Suspense Issues" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  fireEvent.click(parent);
  expect(parent).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(screen.getByRole("button", { name: "Open settlement" }));
  expect(
    screen.getByRole("button", {
      name: "Transactions → Settlements & Expenses",
    }),
  ).toHaveAttribute("aria-expanded", "true");
  expect(
    screen.getByRole("link", { name: "Settlements & Expenses" }),
  ).toHaveAttribute("aria-current", "page");
  expect(
    screen.getByRole("link", { name: "Suspense Issues" }),
  ).not.toHaveAttribute("aria-current");
});
