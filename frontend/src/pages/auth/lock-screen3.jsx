import React from "react";
import Lock from "./common/lock";
import { Link } from "react-router-dom";
import useDarkMode from "@/hooks/useDarkMode";
// image import
import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
import bgImage from "@/assets/images/all-img/login-bg.png";
import UserImage from "@/assets/images/all-img/user-big.png";
const LockScreen3 = () => {
  const [isDark] = useDarkMode();
  return (
    <div
      className="loginwrapper bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: `url(${bgImage})`,
      }}
    >
      <div className="lg-inner-column">
        <div className="left-columns hidden lg:block lg:w-1/2">
          <div className="logo-box-3">
            <Link to="/" className="">
              <img src={LogoWhite} alt="" className="mb-10" />
            </Link>
          </div>
        </div>
        <div className="flex w-full flex-col items-center justify-center lg:w-1/2">
          <div className="auth-box-3">
            <div className="mobile-logo mb-6 block text-center lg:hidden">
              <Link to="/">
                <img
                  src={isDark ? LogoWhite : Logo}
                  alt=""
                  className="mx-auto"
                />
              </Link>
            </div>
            <div className="mb-10 text-center">
              <h4 className="mb-4 font-medium">Lock Screen</h4>
              <div className="text-base text-slate-500 dark:text-slate-400">
                Enter your password to unlock the screen!
              </div>
            </div>
            <div className="author-bio mb-8 mt-10 text-center">
              <div className="mx-auto h-14 w-14 rounded-full">
                <img
                  src={UserImage}
                  alt=""
                  className="block h-full w-full object-cover"
                />
              </div>
              <div className="mt-4 text-base font-medium text-slate-900 dark:text-white">
                Kathryn Murphy
              </div>
            </div>
            <Lock />

            <div className="mx-auto mt-12 w-full text-center text-sm font-normal uppercase text-slate-500 dark:text-slate-400">
              Not you ? return
              <Link
                to="/"
                className="font-medium text-slate-900 hover:underline dark:text-white"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
        <div className="auth-footer3 w-full px-5 py-5 text-xl text-white">
          Unlock your Project performance
        </div>
      </div>
    </div>
  );
};

export default LockScreen3;
