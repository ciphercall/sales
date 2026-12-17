import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, test } from "vitest";
import {
  AccountsLink,
  accountsRoutes,
  useAccountsNavigate,
} from "@/components/accounts/AccountsNavigation";

afterEach(cleanup);

function ListPage() {
  return <AccountsLink to="/pr-info-create">Create</AccountsLink>;
}

function CreatePage({ legacy = false }) {
  const navigate = useAccountsNavigate();
  return (
    <>
      <h1>{legacy ? "Legacy create" : "Current create"}</h1>
      <AccountsLink to="/pr-infos">Back</AccountsLink>
      <AccountsLink to="/_print/pr-info-print?status=pending#report">
        Print
      </AccountsLink>
      <button onClick={() => navigate("/pr-infos")}>Save</button>
    </>
  );
}

function CurrentPath() {
  const { pathname, search, hash } = useLocation();
  return (
    <output>
      {pathname}
      {search}
      {hash}
    </output>
  );
}

test.each([
  ["/pr-infos", "", "/_print/"],
  ["/old-accounts/pr-infos", "/old-accounts", "/_print/old-accounts/"],
  ["/old-pr-infos", "/old-pr-infos", "/_print/old-pr-infos/"],
])(
  "returns to the originating payment list %s",
  (listPath, prefix, printPrefix) => {
    render(
      <MemoryRouter initialEntries={[listPath]}>
        <CurrentPath />
        <Routes>
          {accountsRoutes("pr-infos", <ListPage />, <ListPage />)}
          <Route path="/old-pr-infos" element={<ListPage />} />
          {accountsRoutes(
            "pr-info-create",
            <CreatePage />,
            <CreatePage legacy />,
            true,
          )}
          <Route path="/_print">
            {accountsRoutes(
              "pr-info-print",
              <AccountsLink to="/pr-infos">Back</AccountsLink>,
              <AccountsLink to="/pr-infos">Back</AccountsLink>,
              true,
            )}
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Create" }));
    expect(screen.getByRole("status").textContent).toBe(
      `${prefix}/pr-info-create`,
    );
    expect(
      screen.getByRole("heading", {
        name: prefix === "/old-accounts" ? "Legacy create" : "Current create",
      }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(screen.getByRole("status").textContent).toBe(listPath);

    fireEvent.click(screen.getByRole("link", { name: "Create" }));
    fireEvent.click(screen.getByRole("link", { name: "Print" }));
    expect(screen.getByRole("status").textContent).toBe(
      `${printPrefix}pr-info-print?status=pending#report`,
    );
    fireEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(screen.getByRole("status").textContent).toBe(listPath);

    fireEvent.click(screen.getByRole("link", { name: "Create" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("status").textContent).toBe(listPath);
  },
);
