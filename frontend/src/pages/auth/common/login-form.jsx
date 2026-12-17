import React, { useEffect, useState } from "react";
import Textinput from "@/components/ui/Textinput";
import Checkbox from "@/components/ui/Checkbox";
import { useNavigate } from "react-router-dom";
import Button from "@/components/ui/Button";
import { useDispatch } from "react-redux";
import { setUser } from "@/store/api/auth/authSlice";
import { toast } from "react-toastify";
import AuthService from "@/services/AuthService";
import { describeError } from "@/lib/errorEnvelope";

const LoginForm = () => {
  const [isLoading, setIsLoading] = useState(false);

  // Show why the user was signed out, if the app recorded a reason.
  useEffect(() => {
    const reason = sessionStorage.getItem("signOutReason");
    if (reason) {
      sessionStorage.removeItem("signOutReason");
      toast.info(reason);
    }
  }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    if (isLoading) return;
    setIsLoading(true);
    try {
      const svc = new AuthService();
      let token;
      try {
        ({ token } = await svc.login({ email, password }));
      } catch (error) {
        toast.error(describeError(error, { action: "sign in", fallback: "Sign-in failed. Please try again." }).message);
        setIsLoading(false);
        return;
      }

      if (!token) {
        toast.error("Sign-in did not return a session. Please try again.");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("loginTime", new Date().getTime());
      svc.axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

      // A failed profile load is not a failed login: the token is already
      // valid, so say so and keep the user signed in.
      let loggedInUserInfo = null;
      try {
        loggedInUserInfo = await svc.getCurrentUser();
      } catch (error) {
        const described = describeError(error, { action: "load your profile" });
        if (described.kind === "auth") {
          localStorage.removeItem("token");
          localStorage.removeItem("loginTime");
          delete svc.axios.defaults.headers.common["Authorization"];
          toast.error("Your session could not be verified. Please sign in again.");
          setIsLoading(false);
          return;
        }
        toast.warn(`Signed in, but your profile could not be loaded: ${described.message}`);
      }

      if (loggedInUserInfo) {
        localStorage.setItem("user", JSON.stringify(loggedInUserInfo));
        dispatch(setUser(loggedInUserInfo));
      }

      toast.success("Login Successful");
      navigate("/dashboard");
    } catch (error) {
      toast.error(describeError(error, { action: "sign in" }).message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="app-login-form" autoComplete="on">
      <Textinput
        id="login-email"
        label="Email or username"
        placeholder="Enter your email or username"
        type="text"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-[52px]"
        autoComplete="username"
        required
      />
      <Textinput
        id="login-password"
        label="Password"
        placeholder="Enter your password"
        type={showPassword ? "text" : "password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="h-[52px]"
        autoComplete="current-password"
        required
      />
      <div className="app-login-form__options">
        <Checkbox
          id="show-login-password"
          value={showPassword}
          label="Show password"
          onChange={() => setShowPassword((current) => !current)}
        />
      </div>
      <Button
        type="submit"
        text="Sign in to dashboard"
        className="app-login-form__button"
        isLoading={isLoading}
        disabled={isLoading}
      />
    </form>
  );
};

export default LoginForm;
