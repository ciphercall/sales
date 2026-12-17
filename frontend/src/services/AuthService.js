// AuthService.js

import { jwtDecode } from "jwt-decode";
import ServiceBase from "./ServiceBase";
import dayjs from "dayjs";

class AuthService extends ServiceBase {
  constructor() {
    super();
    this.activityEvents = ["mousemove", "keydown", "click"]; // Track these events for user activity
    this.inactivityLimit = 60 * 60 * 1000; // 60 minutes in milliseconds
    this.setupActivityListeners(); // Set up the activity listeners
    this.syncActivityAcrossTabs(); // Synchronize activity across tabs
  }

  async login(payload) {
    // Let the caller classify the real failure (wrong password, disabled
    // account, offline, server fault) — do not fabricate "Invalid credentials!"
    // for a network error.
    const url = `${this.baseURL}/api/v2/a/login`;
    const res = await this.axios.post(url, payload, this.multipartConfig);
    return res?.data;
  }

  async register(payload) {
    try {
      const url = `${this.baseURL}/api/v2/register`;
      const res = await this.axios.post(url, payload);
      return res?.data;
    } catch (err) {
      throw err;
    }
  }

  async getCurrentUser() {
    try {
      const url = `${this.baseURL}/api/v2/get-my-info`;
      const res = await this.axios.get(url);
      return res?.data?.user;
    } catch (err) {
      throw err;
    }
  }

  // Track user activity and reset last activity time
  setupActivityListeners() {
    const resetActivityTime = () => {
      const currentTime = new Date().getTime();
      localStorage.setItem("lastActivityTime", currentTime.toString());
    };

    // Attach event listeners for user activity
    this.activityEvents.forEach((event) => {
      window.addEventListener(event, resetActivityTime);
    });
  }

  // Synchronize activity across tabs
  syncActivityAcrossTabs() {
    window.addEventListener("storage", (event) => {
      if (event.key === "lastActivityTime") {
        // Optional: Log synchronization for debugging
        // console.log("Activity synchronized across tabs:", event.newValue);
      }
    });
  }

  // Validate the token and check for user inactivity.
  // Returns { valid, reason } so the caller can explain WHY the user was signed
  // out instead of silently teleporting them to the login screen.
  validateToken() {
    try {
      const token = localStorage.getItem("token");
      const loginTime = localStorage.getItem("loginTime");
      const lastActivityTime = parseInt(
        localStorage.getItem("lastActivityTime") || "0",
        10,
      );

      if (!token || !loginTime) return { valid: false, reason: "missing" };

      const currentTime = new Date().getTime();
      const timeSinceLastActivity = currentTime - lastActivityTime;

      if (timeSinceLastActivity > this.inactivityLimit) {
        localStorage.removeItem("user");
        localStorage.removeItem("loginTime");
        return { valid: false, reason: "inactive" };
      }

      let data;
      try {
        data = jwtDecode(token);
      } catch {
        return { valid: false, reason: "malformed" };
      }

      const expirationTime = dayjs(data?.exp * 1000);
      const isTokenStillValid = dayjs().isBefore(expirationTime);
      return { valid: isTokenStillValid, reason: isTokenStillValid ? null : "expired" };
    } catch {
      // localStorage itself can be unavailable (private mode / blocked storage).
      return { valid: false, reason: "storage_unavailable" };
    }
  }

  static signOutMessage(reason) {
    switch (reason) {
      case "inactive":
        return "You were signed out after a period of inactivity.";
      case "expired":
        return "Your session has expired. Please sign in again.";
      case "malformed":
        return "Your saved session was invalid. Please sign in again.";
      case "storage_unavailable":
        return "Your browser blocked local storage, so the session could not be checked. Please enable storage and sign in.";
      default:
        return "Please sign in to continue.";
    }
  }
}

export default AuthService;
