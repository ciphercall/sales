import Badge from "@/components/ui/Badge";
import React from "react";
import { Collapse } from "react-collapse";
import { Link, useLocation } from "react-router-dom";

import { hasActiveMenuLink } from "./menuActive";

const LockLink = ({ to, children, item }) => {
  const { multiTitle, badge } = item;
  const { pathname } = useLocation();
  return (
    <>
      {item.badge ? (
        <span
          className={`flex cursor-not-allowed items-center space-x-3 text-sm text-slate-600 opacity-50 dark:text-slate-300 rtl:space-x-reverse`}
        >
          <span className="inline-block h-2 w-2 flex-none rounded-full border border-slate-600 dark:border-white"></span>
          <span className="flex flex-1 space-x-2 truncate rtl:space-x-reverse">
            <span className="grow truncate">{multiTitle}</span>
            <span className="grow-0">
              <Badge className="rounded-full bg-slate-900 px-2 py-[3px] text-xs font-normal capitalize text-slate-100">
                {badge}
              </Badge>
            </span>
          </span>
        </span>
      ) : (
        <Link
          aria-current={hasActiveMenuLink(item, pathname) ? "page" : undefined}
          to={"/" + (to || "").replace(/^\/+/, "")}
        >
          {children}
        </Link>
      )}
    </>
  );
};

const Multilevel = ({ activeMultiMenu, j, subItem }) => {
  const { pathname } = useLocation();
  return (
    <Collapse isOpened={activeMultiMenu === j}>
      <ul className="space-y-[14px] pl-4">
        {subItem?.multi_menu?.map((item, i) => (
          <li key={i} className="first:pt-[14px]">
            <LockLink to={item.multiLink} item={item}>
              {(() => (
                <span
                  className={`${
                    hasActiveMenuLink(item, pathname)
                      ? "text-black font-medium dark:text-white"
                      : "text-slate-600 dark:text-slate-300"
                  } flex items-center space-x-3 text-sm transition-all duration-150 rtl:space-x-reverse`}
                >
                  <span
                    className={`${
                      hasActiveMenuLink(item, pathname)
                        ? "bg-slate-900 ring-4 ring-black-500 ring-opacity-[15%] dark:bg-slate-300 dark:ring-slate-300 dark:ring-opacity-20"
                        : ""
                    } inline-block h-2 w-2 flex-none rounded-full border border-slate-600 dark:border-white`}
                  ></span>
                  <span className="flex-1">{item.multiTitle}</span>
                </span>
              ))()}
            </LockLink>
          </li>
        ))}
      </ul>
    </Collapse>
  );
};

export default Multilevel;
