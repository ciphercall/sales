import { expect, it } from "vitest";
import {
  findActiveMenuLink,
  getMenuPath,
  hasActiveMenuLink,
} from "./menuActive";
import { routeMenuLinks } from "./routeMenuLinks";

it.each(Object.entries(routeMenuLinks))(
  "maps %s to its module menu",
  (route, menu) => {
    const pathname = route.replace(/:\w+/g, "42");
    const leaf = { childlink: menu.slice(1) };
    const parent = { child: [{ multi_menu: [leaf] }] };
    expect(getMenuPath(pathname)).toBe(menu);
    expect(findActiveMenuLink(parent, pathname)).toBe(leaf);
  },
);

it("keeps sibling modules and similar URL prefixes separate", () => {
  expect(
    hasActiveMenuLink({ childlink: "suspense-issues" }, "/expense-settles"),
  ).toBe(false);
  expect(
    hasActiveMenuLink({ childlink: "feed-orders" }, "/update-lb-order/42"),
  ).toBe(false);
  expect(hasActiveMenuLink({ childlink: "users" }, "/users-extra")).toBe(false);
  expect(hasActiveMenuLink({ link: "/" }, "/create-user")).toBe(false);
  expect(getMenuPath("/unknown-page")).toBe("/unknown-page");
});

it("supports nested routes, leading slashes and disabled multi links", () => {
  expect(
    hasActiveMenuLink(
      { childlink: "/sales-target-plans" },
      "/sales-target-plans/42/edit",
    ),
  ).toBe(true);
  expect(
    hasActiveMenuLink({ multiLink: "users", badge: "Soon" }, "/create-user"),
  ).toBe(false);
});
