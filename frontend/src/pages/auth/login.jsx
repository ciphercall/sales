import React from "react";
import { Icon } from "@iconify/react";
import LoginForm from "./common/login-form";
import useDarkMode from "@/hooks/useDarkMode";

import LogoWhite from "@/assets/images/logo/logo-white.svg";
import Logo from "@/assets/images/logo/logo.svg";
import comBlack from "@/assets/images/logo/logo-white.svg";
import comWhite from "@/assets/images/logo/logo.svg";

const Login = () => {
  const [isDark] = useDarkMode();
  const animatedLogo = isDark ? comBlack : comWhite;

  return (
    <main className="app-login">
      <div className="app-login__glow app-login__glow--one" />
      <div className="app-login__glow app-login__glow--two" />

      <div className="app-login__runners" aria-hidden="true">
        {[0, 1, 2, 3].map((lane) => (
          <div
            className={"app-login__runner app-login__runner--" + (lane + 1)}
            key={lane}
          >
            <img src={animatedLogo} alt="" />
            <img src={animatedLogo} alt="" />
            <img src={animatedLogo} alt="" />
          </div>
        ))}
      </div>

      <section className="app-login__shell">
        <div className="app-login__visual">
          <div className="app-login__brand">
            <img src={isDark ? LogoWhite : Logo} alt="Sales & Accounts" />
            <div className="select-none leading-none">
              <div className="relative inline-block bg-gradient-to-r from-emerald-700 via-teal-600 to-cyan-600 bg-clip-text text-[28px] font-black italic tracking-[0.10em] text-transparent drop-shadow-sm dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-400">
                SALES
                <span className="absolute -right-3 top-0 h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.65)]" />
              </div>
              <div className="mt-1.5 flex items-center gap-2 pl-1">
                <span className="h-px w-6 bg-gradient-to-r from-emerald-500 to-teal-400" />
                <span className="text-[9px] font-extrabold uppercase tracking-[0.32em] text-slate-500 dark:text-slate-300">
                  Sales &amp; Accounting
                </span>
                <span className="h-px w-6 bg-gradient-to-r from-teal-400 to-cyan-500" />
              </div>
            </div>
          </div>

          <div className="app-login__visual-copy">
            <span className="app-login__eyebrow">
              One workspace. Better decisions.
            </span>
            <h1>Run your business with clarity and confidence.</h1>
            <p>
              Sales, accounts, and everyday operations—connected in one secure
              place built for your team.
            </p>
          </div>

          <div className="app-login__animation-wrap">
            <img
              src={animatedLogo}
              alt="Sales & Accounts business management illustration"
              className="app-login__animation"
            />
          </div>

          <div className="app-login__trust">
            <span>
              <Icon icon="solar:shield-check-bold-duotone" /> Secure access
            </span>
            <span>
              <Icon icon="solar:chart-2-bold-duotone" /> Real-time insights
            </span>
          </div>
        </div>

        <div className="app-login__form-side">
          <div className="app-login__card">
            <div className="app-login__mobile-brand">
              <img src={animatedLogo} alt="Sales & Accounts" />
            </div>
            <div className="app-login__icon" aria-hidden="true">
              <Icon icon="solar:user-rounded-bold-duotone" />
            </div>
            <span className="app-login__welcome">Welcome back</span>
            <h2>Sign in to your account</h2>
            <p className="app-login__subtitle">
              Enter your credentials to continue to Sales &amp; Accounts.
            </p>
            <LoginForm />
            <div className="app-login__security-note">
              <Icon icon="solar:lock-keyhole-minimalistic-linear" />
              <span>Your login information is protected.</span>
            </div>
          </div>
          <footer className="app-login__footer">
            &copy; 2026 Sales &amp; Accounts. All rights reserved.
          </footer>
        </div>
      </section>
    </main>
  );
};

export default Login;
