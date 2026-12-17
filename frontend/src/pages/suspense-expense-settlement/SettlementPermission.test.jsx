import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import AuthorizationService from "@/services/AuthorizationService";
import SettlementPermission from "./SettlementPermission";
import permissions from "@/constant/permissions";
const auth = vi.hoisted(() => ({ user: { permissions: [] } }));
vi.mock("react-redux", () => ({ useSelector: (select) => select({ auth }) }));
afterEach(() => {
  cleanup();
  localStorage.removeItem("user");
});
function login(grants, extra = {}) {
  auth.user = { permissions: grants, ...extra };
  localStorage.setItem("user", JSON.stringify(auth.user));
}
it("matches all settlement permission keys consistently in Renderer and action checks", () => {
  const svc = new AuthorizationService();
  for (const permission of Object.values(permissions.exSettle)) {
    login([permission.toLowerCase()]);
    expect(svc.canShow(permission)).toBe(true);
    expect(svc.canRender([permission], auth.user.permissions)).toBe(true);
    login([]);
    expect(svc.canShow(permission)).toBe(false);
    expect(svc.canRender([permission], auth.user.permissions)).toBe(false);
  }
});
it("blocks direct settlement page access without the required permission", () => {
  login([permissions.exSettle.read]);
  render(
    <SettlementPermission permission={permissions.exSettle.create}>
      <span>Create form</span>
    </SettlementPermission>,
  );
  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(screen.queryByText("Create form")).not.toBeInTheDocument();
});
it("allows the granted page and preserves administrator access", () => {
  login(["exsettle.create"]);
  const { rerender } = render(
    <SettlementPermission permission={permissions.exSettle.create}>
      <span>Create form</span>
    </SettlementPermission>,
  );
  expect(screen.getByText("Create form")).toBeInTheDocument();
  login([], { isSuperAdmin: 1 });
  rerender(
    <SettlementPermission permission={permissions.exSettle.read}>
      <span>Settlement list</span>
    </SettlementPermission>,
  );
  expect(screen.getByText("Settlement list")).toBeInTheDocument();
});
