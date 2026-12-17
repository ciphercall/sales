import React from "react";
import { Link } from "react-router-dom";
import Social from "./common/social";
import LoginForm from "./common/login-form";
import { ToastContainer } from "react-toastify";
import useDarkMode from "@/hooks/useDarkMode";
// image import
import bgImage from "@/assets/images/all-img/page-bg.png";
import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
const login3 = () => {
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
              <img src={LogoWhite} alt="" />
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
            <div className="mb-5 text-center 2xl:mb-10">
              <h4 className="font-medium">Sign In</h4>
              <div className="text-base text-slate-500 dark:text-slate-400">
                Sign in to your account to start using Dashcode
              </div>
            </div>
            <LoginForm />
            <div className="relative border-b border-b-[#9AA2AF] border-opacity-[16%] pt-6">
              <div className="dark:text-slate-400font-normal absolute left-1/2 top-1/2 inline-block min-w-max -translate-x-1/2 transform bg-white px-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Or continue with
              </div>
            </div>
            <div className="mx-auto mt-8 w-full max-w-[242px]">
              <Social />
            </div>
            <div className="mx-auto mt-6 text-center text-sm font-normal uppercase text-slate-500 dark:text-slate-400 2xl:mt-12">
              Already registered?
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

export default login3;
