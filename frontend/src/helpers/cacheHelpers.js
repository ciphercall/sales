import { toast } from "react-toastify";
import DashboardService from "@/services/DashboardService";
import store from "@/store";
import { apiSlice } from "@/store/api/apiSlice";
import {
  getCacheState,
  updateCacheState,
  resetMemoryCaches,
} from "./cacheState";

let pending;

export function isNewerVersion(latest, current) {
  const valid = (meta) =>
    /^\d+\.\d+\.\d+$/.test(meta?.version) && /^\d+$/.test(String(meta?.build));
  if (!valid(latest) || !valid(current)) return false;
  const next = [...latest.version.split(".").map(Number), Number(latest.build)];
  const previous = [
    ...current.version.split(".").map(Number),
    Number(current.build),
  ];
  for (let i = 0; i < next.length; i++) {
    if (next[i] !== previous[i]) return next[i] > previous[i];
  }
  return false;
}

async function checkForUpdate() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(
      `${import.meta.env.BASE_URL}app-version.json?t=${Date.now()}`,
      {
        cache: "no-store",
        signal: controller.signal,
      },
    );
    if (!response.ok) return false;
    return isNewerVersion(await response.json(), {
      version: import.meta.env.VITE_APP_VERSION,
      build: import.meta.env.VITE_APP_BUILD,
    });
  } catch {
    toast.info("Could not check for an app update. Data will still refresh.");
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export function clearCache() {
  if (pending) return pending;
  updateCacheState({ clearing: true });
  const notification = toast.loading("Clearing cache…");
  pending = (async () => {
    try {
      await new DashboardService().cacheClear();
      const newerVersion = await checkForUpdate();
      resetMemoryCaches();
      // Remove only the known company data cache, never session/preferences.
      try {
        localStorage.removeItem("approved_company_list");
      } catch {
        /* Storage may be unavailable. */
      }
      store.dispatch(apiSlice.util.resetApiState());
      if (
        newerVersion &&
        window.confirm(
          "A new app version is available. Reload now? Unsaved changes will be lost.",
        )
      ) {
        window.location.reload();
        return true;
      }
      updateCacheState({ revision: getCacheState().revision + 1 });
      toast.success("Cache cleared. Refreshing data…");
      return true;
    } catch (error) {
      console.error("Cache clear failed:", error);
      toast.error("Could not clear cache. Please try again.");
      return false;
    } finally {
      toast.dismiss(notification);
      updateCacheState({ clearing: false });
      pending = undefined;
    }
  })();
  return pending;
}
