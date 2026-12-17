import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import useDarkMode from "@/hooks/useDarkMode";
import useSidebar from "@/hooks/useSidebar";
import useSemiDark from "@/hooks/useSemiDark";
import useSkin from "@/hooks/useSkin";

// import images
import MobileLogo from "@/assets/images/logo/MfondLoaderLOgo.png";
import MobileLogoWhite from "@/assets/images/logo/MfondLoaderLOgo.png";

const SidebarLogo = ({ menuHover }) => {
  const [isDark] = useDarkMode();
  const [collapsed, setMenuCollapsed] = useSidebar();
  // semi dark
  const [isSemiDark] = useSemiDark();
  // skin
  const [skin] = useSkin();
  return (
    <div
      className={`logo-segment z-[9] flex items-center justify-between bg-white px-4 py-6 dark:bg-slate-800 ${menuHover ? "logo-hovered" : ""} ${
        skin === "bordered"
          ? "border-b border-r-0 border-slate-200 dark:border-slate-700"
          : "border-none"
      } `}
    >
      <Link to="/dashboard">
        <div className="flex items-center space-x-4">
          <div className="logo-icon">
            {!isDark && !isSemiDark ? (
              <img src={MobileLogo} alt="" />
            ) : (
              <img src={MobileLogoWhite} alt="" />
            )}
          </div>

          {(!collapsed || menuHover) && (
            <div className="group relative select-none leading-none">
              <h1 className="flex flex-col whitespace-nowrap">
                <span className="flex items-start gap-1.5">
                  <span className="bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 bg-clip-text text-[25px] font-black italic tracking-[0.10em] text-transparent drop-shadow-sm dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-400">
                    SALES
                  </span>
                  <span className="mt-0.5 h-1.5 w-1.5 flex-none rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.65)]" />
                </span>
                <span className="mt-1 flex items-center gap-1.5 pl-0.5">
                  <span className="h-px w-2 bg-gradient-to-r from-emerald-500 to-teal-400" />
                  <span className="text-[8px] font-extrabold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-300">
                    Sales &amp; Accounting
                  </span>
                  <span className="h-px w-2 bg-gradient-to-r from-teal-400 to-cyan-500" />
                </span>
              </h1>
            </div>
          )}
        </div>
      </Link>

      {(!collapsed || menuHover) && (
        <div
          onClick={() => setMenuCollapsed(!collapsed)}
          className={`h-4 w-4 rounded-full border-[1.5px] border-slate-900 transition-all duration-150 dark:border-slate-700 ${
            collapsed
              ? ""
              : "bg-slate-900 ring-2 ring-inset ring-black-900 ring-offset-4 dark:bg-slate-400 dark:ring-slate-400 dark:ring-offset-slate-700"
          } `}
        ></div>
      )}
    </div>
  );
};

export default SidebarLogo;
