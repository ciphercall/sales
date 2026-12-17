import React from "react";
import { Link } from "react-router-dom";
import useDarkMode from "@/hooks/useDarkMode";
import RegForm from "./common/reg-from";
import Social from "./common/social";
import { ToastContainer } from "react-toastify";
// image import
import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
import Illustration from "@/assets/images/auth/ils1.svg";

const register = () => {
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
          <div className="absolute bottom-[-130px] left-0 z-[-1] h-full w-full">
            <img
              src={Illustration}
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
        </div>
        <div className="right-column relative bg-white dark:bg-slate-800">
          <div className="inner-content flex h-full flex-col bg-white dark:bg-slate-800">
            <div className="auth-box flex h-full flex-col justify-center">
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
                <h4 className="font-medium">Sign up</h4>
                <div className="text-base text-slate-500 dark:text-slate-400">
                  Create an account to start using Dashcode
                </div>
              </div>
              <RegForm />
              <div className="relative border-b border-b-[#9AA2AF] border-opacity-[16%] pt-6">
                <div className="dark:text-slate-400font-normal absolute left-1/2 top-1/2 inline-block min-w-max -translate-x-1/2 transform bg-white px-4 text-sm text-slate-500 dark:bg-slate-800">
                  Or continue with
                </div>
              </div>
              <div className="mx-auto mt-8 w-full max-w-[242px]">
                <Social />
              </div>
              <div className="mx-auto mt-6 max-w-[215px] text-sm font-normal uppercase text-slate-500 dark:text-slate-400 2xl:mt-12">
                Already registered?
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

export default register;
