import { matchPath } from "react-router-dom";
import { routeMenuLinks } from "./routeMenuLinks";

export const getMenuPath = (pathname) => {
  const route = Object.keys(routeMenuLinks).find((path) =>
    matchPath({ path, end: true }, pathname),
  );
  return route ? routeMenuLinks[route] : pathname;
};

export const findActiveMenuLink = (item, pathname) => {
  for (const child of [...(item.child || []), ...(item.multi_menu || [])]) {
    const active = findActiveMenuLink(child, pathname);
    if (active) return active;
  }
  const link = item.childlink || (!item.badge && item.multiLink) || item.link;
  if (typeof link === "string" && link && link !== "#") {
    const path = `/${link.replace(/^\/+/, "").split(/[?#]/)[0]}`;
    if (matchPath({ path, end: path === "/" }, getMenuPath(pathname)))
      return item;
  }

  return null;
};

export const hasActiveMenuLink = (item, pathname) =>
  Boolean(findActiveMenuLink(item, pathname));
