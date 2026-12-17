import React, { useState } from "react";
import { Collapse } from "react-collapse";
import { Link, useLocation } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Multilevel from "./Multi";
import AuthorizationService from "@/services/AuthorizationService";
import { hasActiveMenuLink } from "./menuActive";

const Submenu = ({
  activeSubmenu,
  item,
  i,
  toggleMultiMenu,
  activeMultiMenu,
}) => {
  const svc = new AuthorizationService();
  const { pathname } = useLocation();

  return (
    <Collapse isOpened={activeSubmenu === i}>
      <ul className="sub-menu space-y-4">
        {item.child
          ?.map((item) => ({
            ...item,
            canShow: item?.public || svc.canShow(item?.permission),
          }))
          ?.filter((item) => item?.canShow)
          ?.map((subItem, j) => (
            <li key={j} className="block pl-4 pr-1 first:pt-4 last:pb-4">
              {subItem?.multi_menu ? (
                <div>
                  <div
                    onClick={() => toggleMultiMenu(j)}
                    className={`${
                      activeMultiMenu
                        ? "text-black font-medium dark:text-white"
                        : "text-slate-600 dark:text-slate-300"
                    } flex cursor-pointer items-center space-x-3 text-sm transition-all duration-150 rtl:space-x-reverse`}
                  >
                    <span
                      className={`${
                        activeMultiMenu === j
                          ? "bg-slate-900 ring-4 ring-black-500 ring-opacity-[15%] dark:bg-slate-300 dark:ring-slate-300 dark:ring-opacity-20"
                          : ""
                      } inline-block h-2 w-2 flex-none rounded-full border border-slate-600 dark:border-white`}
                    ></span>
                    <span className="flex-1">{subItem.childtitle}</span>
                    <span className="flex-none">
                      <span
                        className={`menu-arrow transform transition-all duration-300 ${
                          activeMultiMenu === j ? "rotate-90" : ""
                        } ${
                          activeMultiMenu === j ||
                          hasActiveMenuLink(subItem, pathname)
                            ? "menu-arrow-active"
                            : ""
                        }`}
                      >
                        <Icon icon="ph:caret-right" />
                      </span>
                    </span>
                  </div>
                  <Multilevel
                    activeMultiMenu={activeMultiMenu}
                    j={j}
                    subItem={subItem}
                  />
                </div>
              ) : (
                <Link
                  aria-current={
                    hasActiveMenuLink(subItem, pathname) ? "page" : undefined
                  }
                  to={"/" + (subItem.childlink || "").replace(/^\/+/, "")}
                >
                  {(() => (
                    <span
                      className={`${
                        hasActiveMenuLink(subItem, pathname)
                          ? "text-black font-medium dark:text-white"
                          : "text-slate-600 dark:text-slate-300"
                      } flex items-center space-x-3 text-sm transition-all duration-150 rtl:space-x-reverse`}
                    >
                      {subItem?.childicon ? (
                        <span className="menu-icon">
                          <Icon icon={subItem.childicon} />
                        </span>
                      ) : (
                        <span
                          className={`${
                            hasActiveMenuLink(subItem, pathname)
                              ? "bg-slate-900 ring-4 ring-black-500 ring-opacity-[15%] dark:bg-slate-300 dark:ring-slate-300 dark:ring-opacity-20"
                              : ""
                          } inline-block h-2 w-2 flex-none rounded-full border border-slate-600 dark:border-white`}
                        ></span>
                      )}
                      <span className="flex-1">{subItem.childtitle}</span>
                    </span>
                  ))()}
                </Link>
              )}
            </li>
          ))}
      </ul>
    </Collapse>
  );
};

export default Submenu;
