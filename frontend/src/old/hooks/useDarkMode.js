import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { handleDarkMode } from "@/store/layout.js";

const useDarkmode = () => {
  const dispatch = useDispatch();
  const darkMode = useSelector((state) => state.layout.darkMode);
  const { pathname } = useLocation();
  // Print previews must stay light without changing the saved dashboard theme.
  const isPrintRoute =
    pathname === "/_print" || pathname.startsWith("/_print/");
  const isDark = darkMode && !isPrintRoute;

  // ** Return a wrapped version of useState's setter function
  const setDarkMode = (mode) => {
    dispatch(handleDarkMode(mode));
  };

  useLayoutEffect(() => {
    // ** Get Body Tag
    const body = window.document.body;
    // define classNames
    const classNames = {
      dark: "dark",
      light: "light",
    };
    // ** Check if dark mode is enabled
    if (isDark) {
      body.classList.add(classNames.dark);
      body.classList.remove(classNames.light);
    } else {
      body.classList.add(classNames.light);
      body.classList.remove(classNames.dark);
    }
  }, [isDark]);

  // Controls reflect the saved theme even when the print document stays light.
  return [darkMode, setDarkMode];
};

export default useDarkmode;
