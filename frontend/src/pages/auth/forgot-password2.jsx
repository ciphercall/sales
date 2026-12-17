import React from "react";

import { Link } from "react-router-dom";
import ForgotPass from "./common/forgot-pass";
import useDarkMode from "@/hooks/useDarkMode";

import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
import bgImage from "@/assets/images/all-img/login-bg.png";
const ForgotPass2 = () => {
  const [isDark] = useDarkMode();
  return (
    <div className="loginwrapper">
      <div className="lg-inner-column">
        <div className="right-column relative">
          <div className="inner-content flex h-full flex-col bg-white dark:bg-slate-800">
            <div className="auth-box2 flex h-full flex-col justify-center">
              <div className="mobile-logo mb-6 block text-center lg:hidden">
                <Link to="/">
                  <img
                    src={isDark ? LogoWhite : Logo}
                    alt=""
                    className="mx-auto"
                  />
                </Link>
              </div>
              <div className="mb-5 text-center 2xl:mb-10">
                <h4 className="mb-4 font-medium">Forgot Your Password?</h4>
                <div className="text-base text-slate-500 dark:text-slate-400">
                  Reset Password with Dashcode.
                </div>
              </div>
              <div className="mb-4 mt-10 rounded bg-slate-100 px-2 py-3 text-center text-base font-normal text-slate-500 dark:bg-slate-600 dark:text-slate-400">
                Enter your Email and instructions will be sent to you!
              </div>

              <ForgotPass />
              <div className="mx-auto mt-8 text-sm font-normal uppercase text-slate-500 dark:text-slate-400 md:max-w-[345px] 2xl:mt-12">
                Forget It,
                <Link
                  to="/"
                  className="font-medium text-slate-900 hover:underline dark:text-white"
                >
                  Send me Back
                </Link>
                to The Sign In
              </div>
            </div>
            <div className="auth-footer text-center">
              Copyright 2021, Dashcode All Rights Reserved.
            </div>
          </div>
        </div>
        <div
          className="left-column bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url(${bgImage})`,
          }}
        >
          <div className="flex h-full flex-col justify-center">
            <div className="flex flex-1 flex-col items-center justify-center">
              <Link to="/">
                <img src={LogoWhite} alt="" className="mb-10" />
              </Link>
            </div>
            <div>
              <div className="black-500-title mx-auto max-w-[525px] pb-20 text-center">
                Unlock your Project
                <span className="font-bold text-white">performance</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPass2;
