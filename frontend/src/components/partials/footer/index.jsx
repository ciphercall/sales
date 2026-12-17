import React from "react";
import useFooterType from "@/hooks/useFooterType";

const APP_VERSION = import.meta.env?.VITE_APP_VERSION || "1.0.0";
const APP_BUILD = import.meta.env?.VITE_APP_BUILD || "0";
const APP_BUILT_AT = import.meta.env?.VITE_APP_BUILT_AT || "dev";

const Footer = ({ className = "custom-class" }) => {
  const [footerType] = useFooterType();
  const footerclassName = () => {
    switch (footerType) {
      case "sticky":
        return "sticky bottom-0 z-[999]";
      case "static":
        return "static";
      case "hidden":
        return "hidden";
    }
  };
  return (
    <footer className={className + " " + footerclassName()}>
      <div className="site-footer bg-white px-6 py-4 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-5">
          <div className="text-center text-sm ltr:md:text-start rtl:md:text-right">
            <div>
              COPYRIGHT &copy; 2026 Sales &amp; Accounts. All rights reserved.
            </div>
            <div className="mt-1 text-xs">
              v{APP_VERSION} (build {APP_BUILD} &middot; {APP_BUILT_AT})
            </div>
          </div>
          <div className="text-center text-sm ltr:md:text-right rtl:md:text-end">
            <a
              href="https://sales.ciphercall.dev/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-primary-500"
            >
              Sales &amp; Accounts
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
