import LocationMarkers from "./LocationMarkers";
import TrackingTelemetry from "./TrackingTelemetry";
import DetailedMapLayer from "./DetailedMapLayer";
import { useEffect, useState } from "react";
import { FiMaximize2, FiMinimize2 } from "react-icons/fi";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  Tooltip,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { routeDays, routeDistanceKm } from "../data/tracking";

function FitRoute({ points, viewRequest, latestPoint }) {
  const map = useMap();
  const boundsKey = JSON.stringify(points);
  const latestKey = latestPoint
    ? JSON.stringify([latestPoint.latitude, latestPoint.longitude])
    : "";
  useEffect(() => {
    const points = JSON.parse(boundsKey);
    if (viewRequest?.mode === "location" && latestKey) {
      map.flyTo(JSON.parse(latestKey), 18, { animate: true, duration: 0.8 });
    } else if (points.length > 1) {
      map.fitBounds(points, {
        padding: [40, 40],
        maxZoom: 16,
        animate: true,
        duration: 0.8,
      });
    } else if (points.length === 1) {
      map.flyTo(points[0], Math.max(map.getZoom(), 15), {
        animate: true,
        duration: 0.8,
        easeLinearity: 0.25,
      });
    } else {
      map.setView([23.8103, 90.4125], 7);
    }
  }, [map, boundsKey, latestKey, viewRequest]);
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function WheelZoom() {
  const map = useMap();
  useEffect(() => {
    // Apply to existing maps too: MapContainer options only run at creation.
    map.scrollWheelZoom.enable();
    return () => map.scrollWheelZoom.disable();
  }, [map]);
  return null;
}

function FullscreenControl() {
  const map = useMap();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const container = map.getContainer();
    const fullscreenElement = () =>
      document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
    const properties = [
      "height",
      "width",
      "max-height",
      "max-width",
      "border-radius",
    ];
    const originalStyles = new Map(
      properties.map((property) => [
        property,
        [
          container.style.getPropertyValue(property),
          container.style.getPropertyPriority(property),
        ],
      ]),
    );
    const syncFullscreen = () => {
      const active = fullscreenElement() === container;
      setIsFullscreen(active);
      if (active) {
        container.style.setProperty("height", "100vh", "important");
        container.style.setProperty("width", "100vw", "important");
        container.style.setProperty("max-height", "100vh", "important");
        container.style.setProperty("max-width", "100vw", "important");
        container.style.setProperty("border-radius", "0", "important");
        requestAnimationFrame(() => map.invalidateSize());
      } else {
        for (const [property, [value, priority]] of originalStyles) {
          if (value) container.style.setProperty(property, value, priority);
          else container.style.removeProperty(property);
        }
        requestAnimationFrame(() => map.invalidateSize());
      }
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("webkitfullscreenchange", syncFullscreen);
      for (const [property, [value, priority]] of originalStyles) {
        if (value) container.style.setProperty(property, value, priority);
        else container.style.removeProperty(property);
      }
    };
  }, [map]);

  const toggleFullscreen = async (event) => {
    event.stopPropagation();
    const container = map.getContainer();
    try {
      if (
        (document.fullscreenElement ?? document.webkitFullscreenElement) ===
        container
      ) {
        const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
        await exit?.call(document);
      } else {
        const request =
          container.requestFullscreen ?? container.webkitRequestFullscreen;
        await request?.call(container);
      }
    } catch {
      // Fullscreen can be denied by the browser; leave the map at its current size.
    }
  };

  return (
    <button
      type="button"
      onClick={toggleFullscreen}
      aria-label={
        isFullscreen ? "পূর্ণ পর্দা থেকে বের হন" : "ম্যাপ পূর্ণ পর্দায় দেখুন"
      }
      aria-pressed={isFullscreen}
      title={
        isFullscreen
          ? "পূর্ণ পর্দা থেকে বের হন (Esc)"
          : "ম্যাপ পূর্ণ পর্দায় দেখুন"
      }
      className="absolute right-2 top-2 z-[1000] flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-700 shadow-md transition hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100 dark:hover:bg-emerald-950"
    >
      {isFullscreen ? (
        <FiMinimize2 size={19} aria-hidden="true" />
      ) : (
        <FiMaximize2 size={19} aria-hidden="true" />
      )}
    </button>
  );
}

export default function VehicleTrackingMap({
  points,
  focusPoints,
  historyMode,
  vehicleNo,
  fuelEfficiency = 8,
  viewRequest,
  latestPoint,
  detailedPlaces = false,
  className = "z-0 h-[380px] sm:h-[460px] lg:h-[520px] w-full",
}) {
  const days = historyMode ? routeDays(points) : [];
  const distanceKm = historyMode
    ? days.reduce((total, day) => total + routeDistanceKm(day.points), 0)
    : 0;
  const efficiency = Number(fuelEfficiency) > 0 ? Number(fuelEfficiency) : 8;
  const fuelLiters = distanceKm / efficiency;
  const routePoints = days
    .flatMap((day) => day.points)
    .filter((point, index, list) => index === 0 || point !== list[index - 1]);
  const startingFuel = Number(routePoints[0]?.fuelLevel);
  const currentFuel = Number(routePoints.at(-1)?.fuelLevel);
  const hasFuelLevels =
    Number.isFinite(startingFuel) && Number.isFinite(currentFuel);
  const fuelUsed = hasFuelLevels ? Math.max(0, startingFuel - currentFuel) : 0;
  const positions = (focusPoints?.length ? focusPoints : points).map(
    (point) => [point.latitude, point.longitude],
  );
  const endpoints = !historyMode
    ? points.map((point) => ({
        point,
        label: "Last known location",
        color: "#16a34a",
      }))
    : points.length > 1
      ? [
          { point: points[0], label: "Start", color: "#2563eb" },
          { point: points.at(-1), label: "End", color: "#16a34a" },
        ]
      : points.length
        ? [
            {
              point: points[0],
              label: historyMode ? "Recorded point" : "Last known location",
              color: "#16a34a",
            },
          ]
        : [];
  return (
    <MapContainer
      center={[23.8103, 90.4125]}
      zoom={7}
      minZoom={2}
      maxZoom={19}
      maxBounds={[
        [-85, -180],
        [85, 180],
      ]}
      maxBoundsViscosity={1}
      scrollWheelZoom={true}
      className={className}
      aria-label="Vehicle tracking map"
    >
      {detailedPlaces ? (
        <DetailedMapLayer />
      ) : (
        <TileLayer
          maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
      )}
      <FitRoute
        points={positions}
        viewRequest={viewRequest}
        latestPoint={latestPoint}
      />
      <WheelZoom />
      <FullscreenControl />
      {latestPoint && viewRequest?.mode === "location" && (
        <CircleMarker
          center={[latestPoint.latitude, latestPoint.longitude]}
          radius={10}
          pathOptions={{
            color: "white",
            weight: 3,
            fillColor: "#d97706",
            fillOpacity: 1,
          }}
        >
          <Tooltip permanent direction="top">
            {vehicleNo} — সর্বশেষ GPS অবস্থান
          </Tooltip>
          <Popup>
            সর্বশেষ GPS অবস্থান
            <br />
            {latestPoint.recordedAt &&
            Number.isFinite(Date.parse(latestPoint.recordedAt))
              ? new Date(latestPoint.recordedAt).toLocaleString("bn-BD", {
                  timeZone: "Asia/Dhaka",
                })
              : "সময় পাওয়া যায়নি"}
          </Popup>
        </CircleMarker>
      )}
      {days
        .filter((day) => day.points.length > 1)
        .map((day) => (
          <Polyline
            key={day.date}
            positions={day.points.map((point) => [
              point.latitude,
              point.longitude,
            ])}
            pathOptions={{ color: "#16a34a", weight: 5, opacity: 0.9 }}
          >
            <Tooltip sticky>
              {day.label} · {day.date} (UTC)
            </Tooltip>
          </Polyline>
        ))}
      {days
        .filter((day) => day.divider || day.points.length === 1)
        .map((day) => (
          <CircleMarker
            key={`divider-${day.date}`}
            center={[
              (day.divider ?? day.points[0]).latitude,
              (day.divider ?? day.points[0]).longitude,
            ]}
            radius={6}
            pathOptions={{
              color: "#166534",
              weight: 2,
              fillColor: "white",
              fillOpacity: 1,
            }}
          >
            <Tooltip direction="top">
              {day.label} · {day.date} (UTC) — first recorded point of the day
            </Tooltip>
          </CircleMarker>
        ))}
      {!historyMode && (
        <LocationMarkers points={points} focusPoints={focusPoints} />
      )}
      {historyMode &&
        endpoints.map(({ point, label, color }) => (
          <CircleMarker
            key={`${point.vehicleId ?? vehicleNo}-${label}`}
            center={[point.latitude, point.longitude]}
            radius={8}
            pathOptions={{
              color: "white",
              weight: 3,
              fillColor: color,
              fillOpacity: 1,
            }}
          >
            <Tooltip permanent direction="top" offset={[0, -10]} opacity={1}>
              {point.vehicleNo ?? vehicleNo}
            </Tooltip>
            <Popup>
              <strong>{point.vehicleNo ?? vehicleNo}</strong>
              <br />
              {label}
              <br />
              {point.recordedAt && Number.isFinite(Date.parse(point.recordedAt))
                ? new Date(point.recordedAt).toLocaleString()
                : "GPS time unavailable"}
              <TrackingTelemetry point={point} />
              {historyMode && label === "End" && (
                <>
                  <br />
                  <br />
                  <strong>Route summary</strong>
                  <br />
                  Distance: {distanceKm.toFixed(2)} km
                  {hasFuelLevels && (
                    <>
                      <br />
                      Fuel at start: {startingFuel.toFixed(2)} L<br />
                      Fuel now: {currentFuel.toFixed(2)} L
                      {fuelUsed > 0 && (
                        <>
                          <br />
                          Fuel used: {fuelUsed.toFixed(2)} L
                        </>
                      )}
                    </>
                  )}
                  {!hasFuelLevels && (
                    <>
                      <br />
                      Estimated fuel used: {fuelLiters.toFixed(2)} L<br />
                      <small>
                        Based on {efficiency} km/L average; live fuel level
                        unavailable
                      </small>
                    </>
                  )}
                </>
              )}
            </Popup>
          </CircleMarker>
        ))}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[1000] rounded-md bg-white/90 px-2 py-1 text-[11px] text-gray-600 shadow-sm dark:bg-gray-900/90 dark:text-gray-300">
        Mouse wheel to zoom
      </div>
    </MapContainer>
  );
}
