import axios from "axios";
import { annotateError, AUTH_UNAUTHORIZED_EVENT } from "@/lib/errorEnvelope";
import { notifyError } from "@/lib/toast";

/**
 * Base class for every service in src/services/*.
 *
 * API base URL
 * ------------
 * `VITE_API_BASE_URL` (build arg `FE_API_BASE_URL` in deploy/Dockerfile) is
 * compiled into the bundle. Leaving it empty — the default for this stack —
 * means same-origin: every `${this.baseURL}/api/v2/...` call goes to `/api/...`
 * on the host that served the SPA, and nginx forwards /api to php-fpm. Set it
 * only for a cross-origin setup (e.g. a Vite dev server on another port).
 *
 * This file used to be gitignored and machine-local, hard-coding a production
 * host. It is now tracked, generic, and has no host baked in.
 */
const DEFAULT_API_BASE = "";

class ServiceBase {
  constructor() {
    // A dedicated instance: the previous code mutated the global axios defaults,
    // so one component's token leaked into every other client on the page.
    this.axios = axios.create({
      timeout: 30000,
      headers: { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" },
    });
    const configuredBase = (import.meta.env?.VITE_API_BASE_URL || DEFAULT_API_BASE).trim();
    this.baseURL = configuredBase.replace(/\/+$/, "");

    this.axios.interceptors.request.use((config) => {
      const next = { ...config };
      next.headers = next.headers || {};
      const token = localStorage.getItem("token");
      if (token) {
        next.headers.Authorization = `Bearer ${token}`;
      }
      return next;
    });

    this.axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error?.response?.status;
        const url = String(error?.config?.url || "");
        const isLoginCall = /\/a\/login|\/login/i.test(url);

        // Session expiry is handled once here; without it every page just
        // rendered an empty table with no explanation.
        if (status === 401 && !isLoginCall) {
          notifyError("Your session has expired. Please sign in again.", { id: "session-expired" });
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
          }
        }

        return Promise.reject(annotateError(error));
      },
    );
  }

  get multipartConfig() {
    // Do not set Content-Type by hand: the browser must add the boundary.
    return { timeout: 120000 };
  }

  // The API validates `salesPerson` as a string. Employee selects hand back a
  // numeric id, so every sale payload is normalized here in one place.
  normalizeSalesPerson(payload) {
    if (!payload || payload instanceof FormData) return payload;
    if (!("salesPerson" in payload)) return payload;

    const value = payload.salesPerson;
    payload.salesPerson =
      value === "" || value === null || value === undefined
        ? null
        : String(value);

    return payload;
  }
}

export default ServiceBase;
