import React from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import SwitchDark from "./Tools/SwitchDark";
import HorizentalMenu from "./Tools/HorizentalMenu";
import useWidth from "@/hooks/useWidth";
import useSidebar from "@/hooks/useSidebar";
import useNavbarType from "@/hooks/useNavbarType";
import useMenulayout from "@/hooks/useMenulayout";
import useSkin from "@/hooks/useSkin";
// import Logo from "./Tools/Logo";
import Logo from "@/assets/images/logo/MfondLoaderLOgo.png";
import SearchModal from "./Tools/SearchModal";
import Profile from "./Tools/Profile";
import Notification from "./Tools/Notification";
import Message from "./Tools/Message";
import Language from "./Tools/Language";
import useRtl from "@/hooks/useRtl";
import useMobileMenu from "@/hooks/useMobileMenu";
import MonoChrome from "./Tools/MonoChrome";
import HeaderCart from "./Tools/cart";
import LiveDateTime from "@/components/others/LiveDateTime.jsx";

const Header = ({ className = "custom-class" }) => {
  const [collapsed, setMenuCollapsed] = useSidebar();
  const { width, breakpoints } = useWidth();
  const [navbarType] = useNavbarType();
  const navbarTypeClass = () => {
    switch (navbarType) {
      case "floating":
        return "floating  has-sticky-header";
      case "sticky":
        return "sticky top-0 z-[999]";
      case "static":
        return "static";
      case "hidden":
        return "hidden";
      default:
        return "sticky top-0";
    }
  };
  const [menuType] = useMenulayout();
  const [skin] = useSkin();
  const [isRtl] = useRtl();

  const [mobileMenu, setMobileMenu] = useMobileMenu();

  const handleOpenMobileMenu = () => {
    setMobileMenu(!mobileMenu);
  };

  const borderSwicthClass = () => {
    if (skin === "bordered" && navbarType !== "floating") {
      return "border-b border-slate-200 dark:border-slate-700";
    } else if (skin === "bordered" && navbarType === "floating") {
      return "border border-slate-200 dark:border-slate-700";
    } else {
      return "dark:border-b dark:border-slate-700 dark:border-opacity-60";
    }
  };

  return (
    <header className={className + " relative z-[1000]" + navbarTypeClass()}>
      <div
        className={`app-header header-background-glow bg-white px-[15px] shadow-base dark:bg-slate-800 dark:shadow-base3 md:px-6 ${borderSwicthClass()} ${
          menuType === "horizontal" && width > breakpoints.xl ? "py-1" : "py-1"
        } `}
      >
        <div className="relative flex h-full items-center justify-between">
          {/* For Vertical  */}

          {menuType === "vertical" && (
            <div className="relative z-20 flex min-w-0 flex-1 items-center justify-start space-x-2 md:space-x-4 rtl:space-x-reverse">
              {collapsed && width >= breakpoints.xl && (
                <button
                  className="text-xl text-slate-900 dark:text-white"
                  onClick={() => setMenuCollapsed(!collapsed)}
                >
                  {isRtl ? (
                    <Icon icon="akar-icons:arrow-left" />
                  ) : (
                    <Icon icon="akar-icons:arrow-right" />
                  )}
                </button>
              )}
              {width < breakpoints.xl && (
                <Link to="/dashboard" aria-label="Go to dashboard">
                  <img
                    src={Logo}
                    alt="company logo"
                    className="w-8 cursor-pointer"
                  />
                </Link>
              )}
              {width < breakpoints.xl && width > breakpoints.md && (
                <button
                  type="button"
                  aria-label="Toggle sidebar"
                  aria-expanded={mobileMenu}
                  className="shrink-0 text-2xl text-slate-900 dark:text-white"
                  onClick={handleOpenMobileMenu}
                >
                  <Icon icon="heroicons-outline:menu-alt-3" />
                </button>
              )}
              {/*<SearchModal />*/}
              {width >= breakpoints.lg && <HorizentalMenu />}
            </div>
          )}
          {/* For Horizontal  */}
          {menuType === "horizontal" && (
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Link to="/dashboard" aria-label="Go to dashboard">
                <img
                  src={Logo}
                  alt="company logo"
                  className="w-8 cursor-pointer"
                />
              </Link>

              {/* open mobile menu handlaer*/}
              {width <= breakpoints.xl && (
                <div
                  className="cursor-pointer text-2xl text-slate-900 dark:text-white"
                  onClick={handleOpenMobileMenu}
                >
                  <Icon icon="heroicons-outline:menu-alt-3" />
                </div>
              )}
            </div>
          )}
          {/*  Horizontal  Main Menu */}
          {menuType === "horizontal" && width >= breakpoints.xl ? (
            <HorizentalMenu />
          ) : null}
          {width >= breakpoints.xl && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
              <div className="pointer-events-auto">
                <SearchModal />
              </div>
            </div>
          )}
          {/* Nav Tools  */}
          <div className="nav-tools relative z-20 ml-auto flex shrink-0 items-center space-x-3 pl-3 lg:space-x-4 rtl:ml-0 rtl:mr-auto rtl:space-x-reverse rtl:pl-0 rtl:pr-3">
            <LiveDateTime />
            <Language />
            <SwitchDark />
            {/*<MonoChrome />*/}
            {/*<HeaderCart />*/}
            {width >= breakpoints.md && <Message />}
            {width >= breakpoints.md && <Notification />}
            {width >= breakpoints.md && <Profile />}
            {width <= breakpoints.md && (
              <div
                className="cursor-pointer text-2xl text-slate-900 dark:text-white"
                onClick={handleOpenMobileMenu}
              >
                <Icon icon="heroicons-outline:menu-alt-3" />
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
