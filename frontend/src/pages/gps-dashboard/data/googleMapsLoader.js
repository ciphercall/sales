let loadingPromise;
let authError;
let attempt = 0;
export const GOOGLE_MAPS_AUTH_ERROR = "gps:google-maps-auth-error";

// Share a script between dashboard mounts, including React Strict Mode.
export function loadGoogleMaps(apiKey) {
  if (!apiKey?.trim())
    return Promise.reject(new Error("Google Maps API key is missing."));
  if (authError) return Promise.reject(authError);
  if (loadingPromise) return loadingPromise;
  if (window.google?.maps?.importLibrary)
    return Promise.resolve(window.google.maps);
  let installedAuthHandler;
  const previousAuthHandler = window.gm_authFailure;
  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const callback = `__gpsGoogleMapsReady${++attempt}`;
    let settled = false;
    let timer;
    const finish = (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      delete window[callback];
      script.onerror = null;
      if (error) {
        script.remove();
        reject(error);
      } else resolve(window.google.maps);
    };
    installedAuthHandler = () => {
      authError = new Error("Google Maps authorization failed.");
      finish(authError);
      window.dispatchEvent(new Event(GOOGLE_MAPS_AUTH_ERROR));
      previousAuthHandler?.();
    };
    window.gm_authFailure = installedAuthHandler;
    window[callback] = () =>
      window.google?.maps?.importLibrary
        ? finish()
        : finish(new Error("Google Maps did not initialize."));
    script.async = true;
    script.dataset.gpsGoogleMaps = "true";
    const params = new URLSearchParams({
      key: apiKey.trim(),
      callback,
      loading: "async",
      v: "quarterly",
      region: "BD",
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.nonce = document.querySelector("script[nonce]")?.nonce || "";
    script.onerror = () =>
      finish(new Error("Google Maps could not be loaded."));
    timer = setTimeout(
      () => finish(new Error("Google Maps loading timed out.")),
      20000,
    );
    document.head.append(script);
  });
  loadingPromise = promise.catch((error) => {
    loadingPromise = undefined;
    if (!authError && window.gm_authFailure === installedAuthHandler)
      window.gm_authFailure = previousAuthHandler;
    throw error;
  });
  return loadingPromise;
}

// Match Leaflet's grouping radius with Web Mercator screen coordinates.
export function projectGooglePoint([latitude, longitude], zoom) {
  const radians =
    (Math.max(-85.05112878, Math.min(85.05112878, latitude)) * Math.PI) / 180;
  const scale = 256 * 2 ** zoom;
  return {
    x: ((longitude + 180) / 360) * scale,
    y:
      (0.5 - Math.log(Math.tan(Math.PI / 4 + radians / 2)) / (2 * Math.PI)) *
      scale,
  };
}
