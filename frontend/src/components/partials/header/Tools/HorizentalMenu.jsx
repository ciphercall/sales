import React, { useMemo, useState } from "react";
import { menuItems } from "@/constant/data";
import Icon from "@/components/ui/Icon";
import { NavLink } from "react-router-dom";
import AuthorizationService from "@/services/AuthorizationService";
import useSidebar from "@/hooks/useSidebar";
import useMenulayout from "@/hooks/useMenulayout";
import useMenuHidden from "@/hooks/useMenuHidden";
import useWidth from "@/hooks/useWidth";
import useRtl from "@/hooks/useRtl";

const PRIMARY_MENU_COUNT = 2;
const PINNED_MENU_TITLE = "All Sales Report";

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors ${
    isActive
      ? "bg-primary-50 font-semibold text-primary-600 dark:bg-primary-500/10 dark:text-primary-300"
      : "text-slate-600 hover:bg-slate-50 hover:text-primary-500 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-primary-300"
  }`;

function MenuChildren({ item, onNavigate }) {
  return (
    <>
      {item.child.map((child) =>
        child.multi_menu?.length ? (
          <li
            key={child.childtitle}
            className="border-b border-slate-100 pb-2 last:border-0 dark:border-slate-700"
          >
            <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">
              {child.childtitle}
            </div>
            <div className="grid gap-0.5">
              {child.multi_menu.map((nested) => (
                <NavLink
                  key={nested.childlink || nested.link || nested.title}
                  to={
                    "/" +
                    (
                      nested.childlink ||
                      nested.link ||
                      nested.multiLink ||
                      ""
                    ).replace(/^\/+/, "")
                  }
                  className={linkClass}
                  onClick={onNavigate}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
                  <span>{nested.childtitle || nested.title}</span>
                </NavLink>
              ))}
            </div>
          </li>
        ) : (
          <li key={child.childlink || child.childtitle}>
            <NavLink
              to={"/" + (child.childlink || "").replace(/^\/+/, "")}
              className={linkClass}
              onClick={onNavigate}
            >
              {child.childicon ? (
                <Icon icon={child.childicon} className="text-base" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
              )}
              <span>{child.childtitle}</span>
            </NavLink>
          </li>
        ),
      )}
    </>
  );
}

function TopMenuItem({ item, onNavigate }) {
  if (!item.child?.length) {
    return (
      <li>
        <NavLink to={"/" + (item.link || "").replace(/^\/+/, "")}>
          <div className="flex flex-1 items-center gap-1.5">
            <Icon icon={item.icon} className="icon-box" />
            <span className="text-box">{item.title}</span>
          </div>
        </NavLink>
      </li>
    );
  }

  return (
    <li className="menu-item-has-children">
      <a href="#" onClick={(event) => event.preventDefault()}>
        <div className="flex flex-1 items-center gap-1.5">
          <Icon icon={item.icon} className="icon-box" />
          <span className="text-box">{item.title}</span>
        </div>
        <Icon
          icon="heroicons-outline:chevron-down"
          className="relative top-1 ml-2 text-sm"
        />
      </a>
      <ul className="sub-menu max-h-[70vh] overflow-y-auto">
        <MenuChildren item={item} onNavigate={onNavigate} />
      </ul>
    </li>
  );
}

function MoreMenuSection({ item, onNavigate, isOpen, onToggle }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-md border border-slate-100 dark:border-slate-700">
      <button
        type="button"
        className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-bold transition-colors ${
          isOpen
            ? "bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300"
            : "text-slate-900 hover:bg-slate-50 hover:text-primary-500 dark:text-white dark:hover:bg-slate-700/60 dark:hover:text-primary-300"
        }`}
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <Icon icon={item.icon} className="text-lg text-primary-500" />
        <span className="min-w-0 flex-1 truncate">{item.title}</span>
        <Icon
          icon="heroicons-outline:chevron-down"
          className={`shrink-0 text-sm transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="border-t border-slate-100 bg-slate-50/50 px-2 py-2 dark:border-slate-700 dark:bg-slate-800/40">
          {item.child?.length ? (
            <ul className="grid gap-0.5 border-l border-slate-200 pl-2 dark:border-slate-600">
              <MenuChildren item={item} onNavigate={onNavigate} />
            </ul>
          ) : (
            <NavLink
              to={"/" + (item.link || "").replace(/^\/+/, "")}
              className={linkClass}
              onClick={onNavigate}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
              <span>{item.title}</span>
            </NavLink>
          )}
        </div>
      )}
    </section>
  );
}

const HorizentalMenu = () => {
  const [isMoreClosing, setIsMoreClosing] = useState(false);
  const [openMoreMenu, setOpenMoreMenu] = useState(null);
  const [collapsed] = useSidebar();
  const [menuType] = useMenulayout();
  const [menuHidden] = useMenuHidden();
  const [isRtl] = useRtl();
  const { width, breakpoints } = useWidth();
  const hasDesktopSidebar =
    menuType === "vertical" && width > breakpoints.xl && !menuHidden;
  const sidebarOffset = hasDesktopSidebar ? (collapsed ? 72 : 248) : 0;
  const filteredMenus = useMemo(() => {
    const svc = new AuthorizationService();

    return menuItems
      .filter((item) => !item.isHeadr && !svc.hide(item?.hideFor))
      .map((item) => {
        if (!Array.isArray(item.child)) return item;

        const child = item.child
          .filter(
            (entry) =>
              entry?.childtitle &&
              (entry?.public || svc.canShow(entry?.permission)),
          )
          .map((entry) => ({
            ...entry,
            multi_menu: Array.isArray(entry.multi_menu)
              ? entry.multi_menu.filter(
                  (nested) => nested && !svc.hide(nested?.hideFor),
                )
              : entry.multi_menu,
          }));

        return child.length ? { ...item, child } : null;
      })
      .filter(Boolean);
  }, []);

  const pinnedMenu = filteredMenus.find(
    (item) => item.title === PINNED_MENU_TITLE,
  );
  const primaryMenus = [
    ...filteredMenus.slice(0, PRIMARY_MENU_COUNT),
    ...(pinnedMenu ? [pinnedMenu] : []),
  ].filter(
    (item, index, list) =>
      list.findIndex((entry) => entry.title === item.title) === index,
  );
  const primaryTitles = new Set(primaryMenus.map((item) => item.title));
  const moreMenus = filteredMenus.filter(
    (item) => !primaryTitles.has(item.title),
  );

  return (
    <nav
      className="main-menu relative z-20 min-w-0"
      aria-label="Main navigation"
    >
      <ul className="whitespace-nowrap">
        {primaryMenus.map((item) => (
          <TopMenuItem
            key={item.title || item.link}
            item={item}
            onNavigate={() => setIsMoreClosing(true)}
          />
        ))}

        {moreMenus.length > 0 && (
          <li
            className={`menu-item-has-children has-megamenu ${isMoreClosing ? "is-closing" : ""}`}
            onMouseLeave={() => setIsMoreClosing(false)}
          >
            <a href="#" onClick={(event) => event.preventDefault()}>
              <div className="flex flex-1 items-center gap-1.5">
                <Icon
                  icon="heroicons-outline:squares-2x2"
                  className="icon-box"
                />
                <span className="text-box">More</span>
              </div>
              <Icon
                icon="heroicons-outline:chevron-down"
                className="relative top-1 ml-2 text-sm"
              />
            </a>
            <div
              className="rt-mega-menu z-[1001] max-h-[calc(100vh-72px)] overflow-y-auto overscroll-contain rounded-none scrollbar-thin"
              style={{
                position: "absolute",
                top: "100%",
                right: isRtl ? "auto" : 0,
                left: isRtl ? 0 : "auto",
                width: "min(420px, calc(100vw - 32px))",
                maxWidth: "420px",
                transform: "none",
              }}
            >
              <div
                className="grid w-full gap-3 px-4 py-2"
                style={{
                  gridTemplateColumns: "minmax(0, 1fr)",
                }}
              >
                {moreMenus.map((item) => (
                  <MoreMenuSection
                    key={item.title || item.link}
                    item={item}
                    isOpen={openMoreMenu === (item.title || item.link)}
                    onToggle={() =>
                      setOpenMoreMenu((current) =>
                        current === (item.title || item.link)
                          ? null
                          : item.title || item.link,
                      )
                    }
                    onNavigate={() => setIsMoreClosing(true)}
                  />
                ))}
              </div>
            </div>
          </li>
        )}
      </ul>
    </nav>
  );
};

export default HorizentalMenu;
