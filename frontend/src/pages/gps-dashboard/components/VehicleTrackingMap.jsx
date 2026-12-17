import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { renderToStaticMarkup } from "react-dom/server";
import { createHtmlMarker } from "../data/htmlMarker";
import TrackingTelemetry from "./TrackingTelemetry";
import GoogleMapTools from "./GoogleMapTools";
import { googleMapsLink } from "../data/mapFeatures";
import VehicleStatusIcons from "./VehicleStatusIcons";
import useGpsTranslation from "../useGpsTranslation";
import { routeDays, routeDistanceKm, validPoint } from "../data/tracking";
import { groupLocations } from "../data/locationGroups";
import {
  GOOGLE_MAPS_AUTH_ERROR,
  loadGoogleMaps,
  projectGooglePoint,
} from "../data/googleMapsLoader";

const API_KEY = "AIzaSyAlYUnlVuqbvT9GalVRLWx75kqxJoHSqLk";
const DEFAULT_CENTER = { lat: 23.8103, lng: 90.4125 };
const positionOf = (point) => ({ lat: point.latitude, lng: point.longitude });
const hasNumber = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

function markerContent(
  label,
  color,
  focused,
  point,
  grouped = false,
  showLabel = true,
) {
  const content = document.createElement("div");
  content.style.cssText =
    "display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;transform:translateY(7px)";
  const caption = document.createElement("div");
  caption.style.cssText = `max-width:220px;padding:4px 8px;border-radius:6px;background:${grouped ? "#0f172a" : "#fff"};color:${grouped ? "#fff" : "#1e293b"};box-shadow:0 1px 5px #0003;font:600 11px/1.4 sans-serif;text-align:center;white-space:normal`;
  const text = document.createElement("div");
  text.textContent = label;
  caption.append(text);
  if (point) {
    const status = document.createElement("div");
    status.style.cssText = "display:flex;justify-content:center;margin-top:2px";
    // Only static SVG icons become markup; API labels use textContent.
    status.innerHTML = renderToStaticMarkup(
      <VehicleStatusIcons point={point} compact />,
    );
    caption.append(status);
  }
  const dot = document.createElement("div");
  dot.style.cssText = `width:${grouped ? 22 : 16}px;height:${grouped ? 22 : 16}px;border-radius:50%;background:${color};border:3px solid ${focused ? "#f59e0b" : "#fff"};box-shadow:0 1px 4px #0004`;
  if (showLabel) content.append(caption);
  content.append(dot);
  return content;
}

function RouteSummary({ points, fuelEfficiency, t }) {
  const distance = routeDays(points).reduce(
    (total, day) => total + routeDistanceKm(day.points),
    0,
  );
  const efficiency = Number(fuelEfficiency) > 0 ? Number(fuelEfficiency) : 8;
  const first = points[0]?.fuelLevel;
  const last = points.at(-1)?.fuelLevel;
  const hasFuel = hasNumber(first) && hasNumber(last);
  const used = hasFuel ? Math.max(0, Number(first) - Number(last)) : 0;
  return (
    <div className="mt-3 border-t border-gray-200 pt-2 text-xs">
      <strong>{t("Route summary")}</strong>
      <div>
        {t("Distance:")} {distance.toFixed(2)} {t("km")}
      </div>
      {hasFuel ? (
        <>
          <div>
            {t("Fuel at start:")} {Number(first).toFixed(2)} {t("L")}
          </div>
          <div>
            {t("Fuel now:")} {Number(last).toFixed(2)} {t("L")}
          </div>
          {used > 0 && (
            <div>
              {t("Fuel used:")} {used.toFixed(2)} {t("L")}
            </div>
          )}
        </>
      ) : (
        <>
          <div>
            {t("Estimated fuel used:")} {(distance / efficiency).toFixed(2)}{" "}
            {t("L")}
          </div>
          <small>
            {t(
              "Based on {{efficiency}} km/L average; live fuel level unavailable",
              { efficiency },
            )}
          </small>
        </>
      )}
    </div>
  );
}

const EMPTY_POINTS = [];

export default function VehicleTrackingMap({
  points = EMPTY_POINTS,
  focusPoints,
  historyMode,
  vehicleNo,
  fuelEfficiency = 8,
  className = "",
}) {
  const t = useGpsTranslation();
  const container = useRef(null);
  const [runtime, setRuntime] = useState(null);
  const [phase, setPhase] = useState("loading");
  const [retry, setRetry] = useState(0);
  const [popup, setPopup] = useState(null);
  const [fitRevision, setFitRevision] = useState(0);
  const [settings, setSettings] = useState({
    grouping: true,
    labels: true,
    route: true,
    arrows: true,
  });
  const configured = Boolean(API_KEY);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    let resources;
    const element = container.current;
    setPhase("loading");
    setRuntime(null);
    const onAuthError = () => {
      if (active) setPhase("authorization");
    };
    window.addEventListener(GOOGLE_MAPS_AUTH_ERROR, onAuthError);
    loadGoogleMaps(API_KEY)
      .then(async (maps) => {
        const { Map, InfoWindow, OverlayView } =
          await maps.importLibrary("maps");
        const HtmlMarker = createHtmlMarker({ ...maps, OverlayView });
        if (!active) return;
        const map = new Map(element, {
          center: DEFAULT_CENTER,
          zoom: 7,
          gestureHandling: "greedy",
          scrollwheel: true,
          fullscreenControl: true,
          mapTypeControl: true,
          streetViewControl: true,
          zoomControl: true,
          scaleControl: true,
          rotateControl: true,
          cameraControl: true,
        });
        resources = {
          maps,
          map,
          HtmlMarker,
          infoWindow: new InfoWindow({ maxWidth: 340 }),
        };
        resources.closeListener = resources.infoWindow.addListener(
          "closeclick",
          () => setPopup(null),
        );
        setRuntime(resources);
        setPhase((current) =>
          current === "authorization" ? current : "ready",
        );
      })
      .catch(() => {
        if (active)
          setPhase((current) =>
            current === "authorization" ? current : "error",
          );
      });
    return () => {
      active = false;
      window.removeEventListener(GOOGLE_MAPS_AUTH_ERROR, onAuthError);
      if (resources) {
        resources.infoWindow.close();
        resources.closeListener.remove();
        resources.maps.event.clearInstanceListeners(resources.map);
      }
      element?.replaceChildren();
    };
  }, [configured, retry]);

  useEffect(() => {
    if (!runtime) return;
    const { maps, map, infoWindow, HtmlMarker } = runtime;
    const valid = points.filter(validPoint);
    const ordered = historyMode
      ? valid
          .filter((point) => Number.isFinite(Date.parse(point.recordedAt)))
          .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt))
      : valid;
    const days = historyMode ? routeDays(ordered) : [];
    const focusedIds = new Set(
      (focusPoints || []).map((point) => String(point.vehicleId)),
    );
    const overlays = [];
    const listeners = [];
    let markers = [];
    let markerListeners = [];
    infoWindow.close();
    setPopup(null);

    const openPopup = (marker, members, label, isEnd = false) => {
      const node = document.createElement("div");
      setPopup({ node, members, label, isEnd, route: ordered });
      infoWindow.setContent(node);
      infoWindow.setPosition(marker.position);
      infoWindow.open({ map, shouldFocus: false });
    };
    const addMarker = (
      point,
      label,
      color,
      members,
      isEnd = false,
      showStatus = true,
    ) => {
      const focused = members?.some((item) =>
        focusedIds.has(String(item.vehicleId)),
      );
      const marker = new HtmlMarker({
        map,
        position: positionOf(point),
        title: label,
        zIndex: focused ? 1000 : 10,
        content: markerContent(
          label,
          color,
          focused,
          showStatus ? point : null,
          members?.length > 1,
          settings.labels,
        ),
      });
      markers.push(marker);
      if (members)
        markerListeners.push(
          marker.addListener("click", () =>
            openPopup(
              marker,
              members,
              historyMode
                ? isEnd
                  ? t("End")
                  : ordered.length === 1
                    ? t("Recorded point")
                    : t("Start")
                : t("Last known location"),
              isEnd,
            ),
          ),
        );
    };
    const clearMarkers = () => {
      markerListeners.forEach((listener) => listener.remove());
      markers.forEach((marker) => {
        marker.setMap(null);
      });
      markerListeners = [];
      markers = [];
    };
    const drawMarkers = () => {
      clearMarkers();
      infoWindow.close();
      setPopup(null);
      if (!historyMode) {
        const groups = settings.grouping
          ? groupLocations(ordered, (position) =>
              projectGooglePoint(position, map.getZoom() ?? 7),
            )
          : ordered.map((point) => ({ points: [point] }));
        groups.forEach(({ points: members }) => {
          const sorted = [...members].sort(
            (a, b) =>
              Number(focusedIds.has(String(b.vehicleId))) -
              Number(focusedIds.has(String(a.vehicleId))),
          );
          const label = `${members.length > 1 ? `${members.length} · ` : ""}${members.map((point) => point.vehicleNo ?? point.vehicleId).join(" • ")}`;
          addMarker(
            members[0],
            label,
            members.length > 1 ? "#047857" : "#16a34a",
            sorted,
          );
        });
      } else {
        days
          .filter((day) => day.divider || day.points.length === 1)
          .forEach((day) => {
            addMarker(
              day.divider ?? day.points[0],
              `${t(day.label)} · ${day.date} (UTC)`,
              "#fff",
              null,
              false,
              false,
            );
          });
        if (ordered.length)
          addMarker(
            ordered[0],
            `${vehicleNo ?? ordered[0].vehicleNo ?? ordered[0].vehicleId} · ${ordered.length === 1 ? t("Recorded point") : t("Start")}`,
            "#2563eb",
            [ordered[0]],
          );
        if (ordered.length > 1)
          addMarker(
            ordered.at(-1),
            `${vehicleNo ?? ordered.at(-1).vehicleNo ?? ordered.at(-1).vehicleId} · ${t("End")}`,
            "#16a34a",
            [ordered.at(-1)],
            true,
          );
      }
    };

    days
      .filter((day) => settings.route && day.points.length > 1)
      .forEach((day) => {
        const line = new maps.Polyline({
          map,
          path: day.points.map(positionOf),
          strokeColor: "#16a34a",
          strokeWeight: 5,
          strokeOpacity: 0.9,
          icons: settings.arrows
            ? [
                {
                  icon: {
                    path: maps.SymbolPath.FORWARD_CLOSED_ARROW,
                    scale: 2.5,
                  },
                  offset: "50px",
                  repeat: "100px",
                },
              ]
            : [],
        });
        overlays.push(line);
        listeners.push(
          line.addListener("click", (event) => {
            const node = document.createElement("div");
            node.textContent = `${t(day.label)} · ${day.date} (UTC)`;
            setPopup(null);
            infoWindow.setContent(node);
            infoWindow.setPosition(event.latLng);
            infoWindow.open({ map, shouldFocus: false });
          }),
        );
      });
    drawMarkers();
    if (!historyMode)
      listeners.push(map.addListener("zoom_changed", drawMarkers));
    return () => {
      infoWindow.close();
      clearMarkers();
      overlays.forEach((overlay) => overlay.setMap(null));
      listeners.forEach((listener) => listener.remove());
    };
  }, [runtime, points, focusPoints, historyMode, vehicleNo, t, settings]);

  const boundsKey = JSON.stringify(
    (focusPoints?.length ? focusPoints : points)
      .filter(validPoint)
      .map(positionOf),
  );
  useEffect(() => {
    if (!runtime) return;
    const positions = JSON.parse(boundsKey);
    const { map, maps } = runtime;
    if (!positions.length) {
      map.setCenter(DEFAULT_CENTER);
      map.setZoom(7);
      return;
    }
    const bounds = new maps.LatLngBounds();
    positions.forEach((position) => bounds.extend(position));
    if (
      positions.every(
        (point) =>
          point.lat === positions[0].lat && point.lng === positions[0].lng,
      )
    ) {
      map.setCenter(positions[0]);
      map.setZoom(15);
    } else {
      const listener = maps.event.addListenerOnce(map, "idle", () => {
        if (map.getZoom() > 16) map.setZoom(16);
      });
      map.fitBounds(bounds, 40);
      return () => listener.remove();
    }
  }, [runtime, boundsKey, fitRevision]);

  const message = !configured
    ? t("The vehicle map is not configured. Please contact your administrator.")
    : phase === "authorization"
      ? t("Google Maps access was denied. Please contact your administrator.")
      : phase === "error"
        ? t(
            "Unable to load Google Maps. Please check your connection and retry.",
          )
        : t("Loading map…");
  return (
    <div
      className={`relative z-0 flex w-full flex-1 flex-col ${className}`}
      aria-label={t("Vehicle tracking map")}
      aria-busy={configured && phase === "loading"}
    >
      {runtime && phase === "ready" && (
        <GoogleMapTools
          runtime={runtime}
          points={points}
          historyMode={historyMode}
          vehicleNo={vehicleNo}
          settings={settings}
          onSettingsChange={setSettings}
          onFit={() => setFitRevision((value) => value + 1)}
        />
      )}
      <div className="relative min-h-[380px] flex-1 sm:min-h-[460px] lg:min-h-[520px]">
        <div ref={container} className="absolute inset-0" />
        {(!configured || phase !== "ready") && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gray-50 p-6 text-center text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300"
            role={phase === "loading" && configured ? "status" : "alert"}
          >
            <p>{message}</p>
            {configured && phase === "error" && (
              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-white"
              >
                {t("Retry")}
              </button>
            )}
          </div>
        )}
      </div>
      {popup &&
        createPortal(
          <div className="max-h-72 overflow-y-auto text-gray-900">
            {popup.members.length > 1 && (
              <strong>
                {t("{{count}} vehicles nearby", {
                  count: popup.members.length,
                })}
              </strong>
            )}
            {popup.members.map((point, index) => (
              <section
                key={`${point.vehicleId}-${index}`}
                className="border-b border-gray-200 py-2 last:border-0"
              >
                <strong>
                  {point.vehicleNo ?? vehicleNo ?? point.vehicleId}
                </strong>
                <div className="text-xs text-gray-500">{popup.label}</div>
                <div className="text-xs">
                  {Number.isFinite(Date.parse(point.recordedAt))
                    ? new Date(point.recordedAt).toLocaleString()
                    : t("GPS time unavailable")}
                </div>
                <TrackingTelemetry point={point} />
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-emerald-700">
                  <a
                    href={googleMapsLink(point)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Open in Google Maps")}
                  </a>
                  <a
                    href={googleMapsLink(point, "directions")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Driving directions")}
                  </a>
                  <a
                    href={googleMapsLink(point, "streetview")}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("Street View")}
                  </a>
                </div>
                {popup.isEnd && (
                  <RouteSummary
                    points={popup.route}
                    fuelEfficiency={fuelEfficiency}
                    t={t}
                  />
                )}
              </section>
            ))}
          </div>,
          popup.node,
        )}
    </div>
  );
}
