import React from "react";
import { Link } from "react-router-dom";
import Lock from "./common/lock";
import useDarkMode from "@/hooks/useDarkMode";

// image import
import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
import Illustration from "@/assets/images/auth/ils1.svg";
import UserImage from "@/assets/images/all-img/user-big.png";
const LockScreen = () => {
  const [isDark] = useDarkMode();
  return (
    <div className="loginwrapper">
      <div className="lg-inner-column">
        <div className="left-column relative z-[1]">
          <div className="max-w-[520px] pt-20 ltr:pl-20 rtl:pr-20">
            <Link to="/">
              <img src={isDark ? LogoWhite : Logo} alt="" className="mb-10" />
            </Link>

            <h4>
              Unlock your Project
              <span className="font-bold text-slate-800 dark:text-slate-400">
                performance
              </span>
            </h4>
          </div>
          <div className="absolute bottom-[-130px] left-0 z-[-1] h-full w-full 2xl:bottom-[-160px]">
            <img
              src={Illustration}
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
        </div>
        <div className="right-column relative">
          <div className="inner-content flex h-full flex-col bg-white dark:bg-slate-800">
            <div className="auth-box2 flex h-full flex-col justify-center">
              <div className="mobile-logo mb-6 block text-center lg:hidden">
                <Link to="/">
                  <img src={Logo} alt="" className="mx-auto" />
                </Link>
              </div>
              <div className="mb-10 text-center">
                <h4 className="mb-4 font-medium">Lock Screen</h4>
                <div className="text-base text-slate-500 dark:text-slate-400">
                  Enter your password to unlock the screen!
                </div>
              </div>
              <div className="author-bio mb-8 text-center">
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

              <div className="mx-auto mt-12 text-sm font-normal uppercase text-slate-500 dark:text-slate-400 md:max-w-[345px]">
                Not you ? return
                <Link
                  to="/"
                  className="font-medium text-slate-900 hover:underline dark:text-white"
                >
                  Sign In
                </Link>
              </div>
            </div>
            <div className="auth-footer text-center">
              Copyright 2021, Dashcode All Rights Reserved.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LockScreen;
