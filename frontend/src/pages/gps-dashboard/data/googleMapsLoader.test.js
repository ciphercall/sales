import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  delete window.google;
  delete window.gm_authFailure;
});
afterEach(() => {
  document
    .querySelectorAll("script[data-gps-google-maps]")
    .forEach((script) => script.remove());
  Object.keys(window)
    .filter((key) => key.startsWith("__gpsGoogleMapsReady"))
    .forEach((key) => delete window[key]);
  delete window.google;
  delete window.gm_authFailure;
  vi.useRealTimers();
});

it("does not request Google when the key is missing", async () => {
  const { loadGoogleMaps } = await import("./googleMapsLoader");
  await expect(loadGoogleMaps(" ")).rejects.toThrow("missing");
  expect(document.querySelector("script[data-gps-google-maps]")).toBeNull();
});

it("shares one async script across concurrent map mounts", async () => {
  const { loadGoogleMaps } = await import("./googleMapsLoader");
  const first = loadGoogleMaps("test-browser-key");
  expect(loadGoogleMaps("test-browser-key")).toBe(first);
  const script = document.querySelector("script[data-gps-google-maps]");
  const url = new URL(script.src);
  expect(url.searchParams.get("loading")).toBe("async");
  expect(url.searchParams.get("key")).toBe("test-browser-key");
  window.google = { maps: { importLibrary: vi.fn() } };
  window[url.searchParams.get("callback")]();
  expect(await first).toBe(window.google.maps);
  expect(await loadGoogleMaps("test-browser-key")).toBe(window.google.maps);
  expect(
    document.querySelectorAll("script[data-gps-google-maps]"),
  ).toHaveLength(1);
});

it("allows retry after a network failure and restores an existing auth handler", async () => {
  const previous = vi.fn();
  window.gm_authFailure = previous;
  const { loadGoogleMaps } = await import("./googleMapsLoader");
  const failed = loadGoogleMaps("test-browser-key");
  const assertion = expect(failed).rejects.toThrow("could not be loaded");
  document.querySelector("script[data-gps-google-maps]").onerror();
  await assertion;
  expect(window.gm_authFailure).toBe(previous);
  const retried = loadGoogleMaps("test-browser-key");
  const script = document.querySelector("script[data-gps-google-maps]");
  window.google = { maps: { importLibrary: vi.fn() } };
  window[new URL(script.src).searchParams.get("callback")]();
  await expect(retried).resolves.toBe(window.google.maps);
});

it("times out and removes the failed script", async () => {
  vi.useFakeTimers();
  const { loadGoogleMaps } = await import("./googleMapsLoader");
  const failed = loadGoogleMaps("test-browser-key");
  const assertion = expect(failed).rejects.toThrow("timed out");
  await vi.advanceTimersByTimeAsync(20000);
  await assertion;
  expect(document.querySelector("script[data-gps-google-maps]")).toBeNull();
});

it("reports authorization failures even after the script finishes loading", async () => {
  const { loadGoogleMaps, GOOGLE_MAPS_AUTH_ERROR } = await import(
    "./googleMapsLoader"
  );
  const listener = vi.fn();
  window.addEventListener(GOOGLE_MAPS_AUTH_ERROR, listener);
  const loaded = loadGoogleMaps("test-browser-key");
  const script = document.querySelector("script[data-gps-google-maps]");
  window.google = { maps: { importLibrary: vi.fn() } };
  window[new URL(script.src).searchParams.get("callback")]();
  await loaded;
  window.gm_authFailure();
  expect(listener).toHaveBeenCalledOnce();
  await expect(loadGoogleMaps("test-browser-key")).rejects.toThrow(
    "authorization failed",
  );
  window.removeEventListener(GOOGLE_MAPS_AUTH_ERROR, listener);
});

it("projects nearby points for grouping and separates them when zoomed in", async () => {
  const { projectGooglePoint } = await import("./googleMapsLoader");
  const { groupLocations } = await import("./locationGroups");
  const points = [
    { latitude: 23.81, longitude: 90.41 },
    { latitude: 23.81, longitude: 90.42 },
  ];
  expect(
    groupLocations(points, (point) => projectGooglePoint(point, 7)),
  ).toHaveLength(1);
  expect(
    groupLocations(points, (point) => projectGooglePoint(point, 16)),
  ).toHaveLength(2);
  expect(Number.isFinite(projectGooglePoint([90, 0], 7).y)).toBe(true);
});
