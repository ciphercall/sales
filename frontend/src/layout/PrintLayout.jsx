import React, { useEffect, Suspense } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import Header from "@/components/partials/header";
import Sidebar from "@/components/partials/sidebar";
import MobileMenu from "@/components/partials/sidebar/MobileMenu";
import Footer from "@/components/partials/footer";
import Loading from "@/components/Loading";
import Icon from "@/components/ui/Icon";
import useWidth from "@/hooks/useWidth";
import useDarkMode from "@/hooks/useDarkMode";
import useSidebar from "@/hooks/useSidebar";
import useMenulayout from "@/hooks/useMenulayout";
import useMenuHidden from "@/hooks/useMenuHidden";
import useMobileMenu from "@/hooks/useMobileMenu";

const PrintLayout = () => {
  const [isDark] = useDarkMode();
  const { width, breakpoints } = useWidth();
  const [collapsed] = useSidebar();
  const [menuType] = useMenulayout();
  const [menuHidden] = useMenuHidden();
  const [mobileMenu, setMobileMenu] = useMobileMenu();
  const navigate = useNavigate();
  const { isAuth, user } = useSelector((state) => state.auth);
  const desktop = width >= Number(breakpoints.xl);
  const showSidebar = desktop && menuType === "vertical" && !menuHidden;
  const offset = showSidebar
    ? collapsed
      ? "ltr:ml-[72px] rtl:mr-[72px]"
      : "ltr:ml-[248px] rtl:mr-[248px]"
    : "";

  useEffect(() => {
    if (!isAuth || !user) navigate("/");
  }, [isAuth, user, navigate]);

  return (
    <>
      {/* Keep navigation themed while the report remains outside the dark scope. */}
      <div className={`print-navigation print:hidden ${isDark ? "dark" : ""}`}>
        <Header className={offset} />
        {showSidebar && <Sidebar />}
        {!desktop && (
          <>
            <button
              type="button"
              className="m-3 flex items-center gap-2 rounded bg-slate-100 px-3 py-2 text-slate-900 dark:bg-slate-800 dark:text-white"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
            >
              <Icon icon="heroicons-outline:menu-alt-3" />
              Menu
            </button>
            <MobileMenu
              className={
                mobileMenu
                  ? "visible left-0 z-[9999] opacity-100"
                  : "invisible left-[-300px] z-[-999] opacity-0"
              }
            />
            {mobileMenu && (
              <div
                className="fixed inset-0 z-[999] bg-slate-900/50 backdrop-blur-sm"
                onClick={() => setMobileMenu(false)}
              />
            )}
          </>
        )}
      </div>
      <main
        className={`print-report content-wrapper transition-all duration-150 ${offset}`}
      >
        <div className="print-report-content page-content page-min-height overflow-x-auto bg-white text-slate-900">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <div className={`print-navigation print:hidden ${isDark ? "dark" : ""}`}>
        <Footer className={offset} />
      </div>
    </>
  );
};

export default PrintLayout;
