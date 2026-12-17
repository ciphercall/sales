import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  clear: vi.fn(),
  dispatch: vi.fn(),
  loading: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  dismiss: vi.fn(),
}));
vi.mock("@/services/DashboardService", () => ({
  default: class {
    cacheClear = mocks.clear;
  },
}));
vi.mock("@/store", () => ({ default: { dispatch: mocks.dispatch } }));
vi.mock("@/store/api/apiSlice", () => ({
  apiSlice: { util: { resetApiState: () => ({ type: "api/reset" }) } },
}));
vi.mock("react-toastify", () => ({ toast: { ...mocks, info: vi.fn() } }));
import { clearCache, isNewerVersion } from "./cacheHelpers";
import { getCacheState, registerCacheReset } from "./cacheState";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("VITE_APP_VERSION", "1.2.3");
  vi.stubEnv("VITE_APP_BUILD", "9");
  localStorage.clear();
  localStorage.setItem("user", "keep-session");
  localStorage.setItem("approved_company_list", "stale");
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({
        ok: true,
        json: async () => ({ version: "1.0.0", build: "1" }),
      }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("cache clear", () => {
  it("shares pending work, resets data caches, refreshes once and preserves session", async () => {
    let resolve;
    mocks.clear.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const reset = vi.fn();
    const unregister = registerCacheReset(reset);
    const revision = getCacheState().revision;
    const first = clearCache();
    expect(clearCache()).toBe(first);
    expect(mocks.clear).toHaveBeenCalledTimes(1);
    expect(getCacheState().clearing).toBe(true);
    resolve();
    expect(await first).toBe(true);
    expect(reset).toHaveBeenCalledOnce();
    expect(mocks.dispatch).toHaveBeenCalledWith({ type: "api/reset" });
    expect(getCacheState()).toEqual({
      clearing: false,
      revision: revision + 1,
    });
    expect(localStorage.getItem("user")).toBe("keep-session");
    expect(localStorage.getItem("approved_company_list")).toBeNull();
    unregister();
  });
  it("preserves data on server failure and allows retry", async () => {
    const revision = getCacheState().revision;
    mocks.clear
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await clearCache()).toBe(false);
    expect(mocks.dispatch).not.toHaveBeenCalled();
    expect(getCacheState()).toEqual({ clearing: false, revision });
    expect(localStorage.getItem("approved_company_list")).toBe("stale");
    expect(await clearCache()).toBe(true);
    log.mockRestore();
  });
  it("asks before loading a new version and refreshes without reload when declined", async () => {
    mocks.clear.mockResolvedValue();
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ version: "1.2.3", build: "10" }),
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const revision = getCacheState().revision;
    expect(await clearCache()).toBe(true);
    expect(confirm).toHaveBeenCalledOnce();
    expect(getCacheState().revision).toBe(revision + 1);
    expect(localStorage.getItem("user")).toBe("keep-session");
  });
  it("refreshes data even when version discovery fails", async () => {
    mocks.clear.mockResolvedValue();
    fetch.mockRejectedValue(new Error("offline"));
    const revision = getCacheState().revision;
    expect(await clearCache()).toBe(true);
    expect(getCacheState().revision).toBe(revision + 1);
  });
});
it("compares semantic versions and builds without prompting on older or malformed releases", () => {
  const current = { version: "1.2.3", build: "9" };
  expect(isNewerVersion({ version: "1.2.3", build: "10" }, current)).toBe(true);
  expect(isNewerVersion({ version: "1.3.0", build: "1" }, current)).toBe(true);
  expect(isNewerVersion({ version: "1.2.2", build: "99" }, current)).toBe(
    false,
  );
  expect(isNewerVersion(current, current)).toBe(false);
  expect(isNewerVersion({}, current)).toBe(false);
});
