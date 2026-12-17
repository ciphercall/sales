import { useEffect, useMemo, useRef, useState } from "react";
import useGpsTranslation from "../useGpsTranslation";
import { routeDistanceKm, validPoint } from "../data/tracking";
import {
  googleMapsLink,
  orderedHistory,
  parseCoordinates,
  routeGeoJson,
} from "../data/mapFeatures";

const buttonClass =
  "rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-emerald-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200";
const positionOf = (point) => ({ lat: point.latitude, lng: point.longitude });

function RoutePlayback({ runtime, points }) {
  const t = useGpsTranslation();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [follow, setFollow] = useState(true);
  const marker = useRef(null);
  const current = points[Math.min(index, points.length - 1)];
  useEffect(() => {
    const content = document.createElement("div");
    content.textContent = "▶";
    content.style.cssText =
      "border:3px solid white;border-radius:50%;background:#f59e0b;color:#111827;width:30px;height:30px;display:grid;place-items:center;box-shadow:0 2px 8px #0005";
    marker.current = new runtime.HtmlMarker({
      map: runtime.map,
      position: positionOf(points[0]),
      content,
      title: t("Route playback"),
      zIndex: 2000,
    });
    return () => {
      marker.current.setMap(null);
    };
  }, [runtime, points, t]);
  useEffect(() => {
    if (marker.current) marker.current.position = positionOf(current);
    if (follow) runtime.map.panTo(positionOf(current));
  }, [runtime, current, follow]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setIndex((value) => Math.min(value + 1, points.length - 1)),
      500 / speed,
    );
    return () => clearInterval(timer);
  }, [playing, speed, points.length]);
  useEffect(() => {
    if (index === points.length - 1) setPlaying(false);
  }, [index, points.length]);
  return (
    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="mr-auto text-xs">{t("Route playback")}</strong>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            if (index === points.length - 1) setIndex(0);
            setPlaying((value) => !value);
          }}
        >
          {playing ? t("Pause") : t("Play")}
        </button>
        <button
          type="button"
          className={buttonClass}
          onClick={() => {
            setPlaying(false);
            setIndex(0);
          }}
        >
          {t("Reset playback")}
        </button>
        <label className="text-xs">
          {t("Playback speed")}{" "}
          <select
            aria-label={t("Playback speed")}
            className="rounded border bg-white p-1 dark:bg-gray-800"
            value={speed}
            onChange={(event) => setSpeed(Number(event.target.value))}
          >
            {[0.5, 1, 2, 4].map((value) => (
              <option key={value} value={value}>
                {value}×
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={follow}
            onChange={(event) => setFollow(event.target.checked)}
          />
          {t("Follow vehicle")}
        </label>
      </div>
      <input
        aria-label={t("Playback position")}
        type="range"
        min={0}
        max={points.length - 1}
        value={index}
        onChange={(event) => {
          setPlaying(false);
          setIndex(Number(event.target.value));
        }}
        className="mt-2 w-full accent-emerald-600"
      />
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        <span>
          {index + 1} / {points.length} ·{" "}
          {new Date(current.recordedAt).toLocaleString()}
        </span>
        <span>
          {Number.isFinite(Number(current.speed)) && current.speed !== null
            ? `${current.speed} ${t("km/h")}`
            : t("Not available")}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-gray-500">
        {t(
          "Playback steps through recorded GPS points; it is not live tracking.",
        )}
      </p>
    </div>
  );
}

export default function GoogleMapTools({
  runtime,
  points,
  historyMode,
  vehicleNo,
  settings,
  onSettingsChange,
  onFit,
}) {
  const t = useGpsTranslation();
  const [mapType, setMapType] = useState("roadmap");
  const [layers, setLayers] = useState({
    traffic: false,
    transit: false,
    bicycle: false,
  });
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [location, setLocation] = useState(null);
  const [locating, setLocating] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [measurement, setMeasurement] = useState([]);
  const [searchPoint, setSearchPoint] = useState(null);
  const request = useRef(0);
  const history = useMemo(
    () => (historyMode ? orderedHistory(points) : []),
    [points, historyMode],
  );
  const playbackKey = JSON.stringify(
    history.map((point) => [point.latitude, point.longitude, point.recordedAt]),
  );

  useEffect(() => {
    runtime.map.setMapTypeId(mapType);
  }, [runtime, mapType]);
  useEffect(() => {
    const constructors = {
      traffic: runtime.maps.TrafficLayer,
      transit: runtime.maps.TransitLayer,
      bicycle: runtime.maps.BicyclingLayer,
    };
    const overlays = Object.entries(layers)
      .filter(([, enabled]) => enabled)
      .map(([name]) => {
        const overlay = new constructors[name]();
        overlay.setMap(runtime.map);
        return overlay;
      });
    return () => overlays.forEach((overlay) => overlay.setMap(null));
  }, [runtime, layers]);
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );
  useEffect(() => {
    if (!location) return;
    const content = document.createElement("div");
    content.style.cssText =
      "width:18px;height:18px;border-radius:50%;background:#2563eb;border:3px solid white;box-shadow:0 1px 5px #0005";
    const marker = new runtime.HtmlMarker({
      map: runtime.map,
      position: positionOf(location),
      content,
      title: t("My location"),
      zIndex: 1500,
    });
    const circle = new runtime.maps.Circle({
      map: runtime.map,
      center: positionOf(location),
      radius: location.accuracy,
      strokeColor: "#2563eb",
      strokeOpacity: 0.5,
      fillColor: "#2563eb",
      fillOpacity: 0.12,
      clickable: false,
    });
    return () => {
      marker.setMap(null);
      circle.setMap(null);
    };
  }, [runtime, location, t]);
  useEffect(() => {
    if (!searchPoint) return;
    const marker = new runtime.HtmlMarker({
      map: runtime.map,
      position: positionOf(searchPoint),
      title: t("Search result"),
    });
    return () => {
      marker.setMap(null);
    };
  }, [runtime, searchPoint, t]);
  useEffect(() => {
    if (!measuring) return;
    const listener = runtime.map.addListener("click", (event) => {
      if (!event.latLng) return;
      const point = {
        latitude: event.latLng.lat(),
        longitude: event.latLng.lng(),
      };
      if (validPoint(point)) setMeasurement((previous) => [...previous, point]);
    });
    runtime.map.setOptions({
      draggableCursor: "crosshair",
      disableDoubleClickZoom: true,
    });
    return () => {
      listener.remove();
      runtime.map.setOptions({
        draggableCursor: null,
        disableDoubleClickZoom: false,
      });
    };
  }, [runtime, measuring]);
  useEffect(() => {
    if (!measurement.length) return;
    const line = new runtime.maps.Polyline({
      map: runtime.map,
      path: measurement.map(positionOf),
      strokeColor: "#7c3aed",
      strokeWeight: 3,
      clickable: false,
    });
    const markers = measurement.map((point, index) => {
      const content = document.createElement("div");
      content.textContent = String(index + 1);
      content.style.cssText =
        "border:2px solid white;border-radius:50%;background:#7c3aed;color:white;width:22px;height:22px;text-align:center;font:600 12px/18px sans-serif";
      return new runtime.HtmlMarker({
        map: runtime.map,
        position: positionOf(point),
        content,
        title: `${t("Measurement point")} ${index + 1}`,
      });
    });
    return () => {
      line.setMap(null);
      markers.forEach((marker) => {
        marker.setMap(null);
      });
    };
  }, [runtime, measurement, t]);

  const locate = () => {
    if (!navigator.geolocation) {
      setNotice(t("Your browser does not support location access."));
      return;
    }
    const currentRequest = ++request.current;
    setLocating(true);
    setNotice("");
    navigator.geolocation.getCurrentPosition(
      (result) => {
        if (request.current !== currentRequest) return;
        const point = {
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          accuracy: result.coords.accuracy,
        };
        setLocating(false);
        if (!validPoint(point)) {
          setNotice(t("Unable to find your location."));
          return;
        }
        setLocation(point);
        runtime.map.panTo(positionOf(point));
        runtime.map.setZoom(16);
      },
      (error) => {
        if (request.current !== currentRequest) return;
        setLocating(false);
        setNotice(
          error.code === 1
            ? t(
                "Location permission was denied. Allow location access in your browser.",
              )
            : t("Unable to find your location. Please retry."),
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  };
  const search = (event) => {
    event.preventDefault();
    setNotice("");
    const point =
      parseCoordinates(query) ||
      points.find(
        (point) =>
          validPoint(point) &&
          String(point.vehicleNo ?? point.vehicleId)
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      );
    if (!query.trim() || !point) {
      setNotice(t("Enter a vehicle number or valid latitude, longitude."));
      return;
    }
    setSearchPoint(point);
    runtime.map.panTo(positionOf(point));
    runtime.map.setZoom(16);
  };
  const download = () => {
    const data = routeGeoJson(history, vehicleNo);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], {
        type: "application/geo+json",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "gps-route.geojson";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const selectedPoint = history.at(-1) || points.find(validPoint);
  return (
    <div className="shrink-0 border-b border-gray-200 bg-white p-3 text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="gps-map-type">
          {t("Map view")}
        </label>
        <select
          id="gps-map-type"
          className={buttonClass}
          value={mapType}
          onChange={(event) => setMapType(event.target.value)}
        >
          {[
            ["roadmap", "Road map"],
            ["satellite", "Satellite"],
            ["hybrid", "Satellite with labels"],
            ["terrain", "Terrain"],
          ].map(([value, label]) => (
            <option key={value} value={value}>
              {t(label)}
            </option>
          ))}
        </select>
        <button type="button" className={buttonClass} onClick={onFit}>
          {t("Fit vehicles / route")}
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={locating}
          onClick={locate}
        >
          {locating ? t("Locating…") : t("My location")}
        </button>
        {selectedPoint && (
          <a
            className={buttonClass}
            href={googleMapsLink(selectedPoint, "directions")}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("Driving directions")}
          </a>
        )}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          {t("More map tools")}
        </summary>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {[
            ["traffic", "Traffic"],
            ["transit", "Public transport"],
            ["bicycle", "Bicycle routes"],
          ].map(([name, label]) => (
            <label key={name} className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={layers[name]}
                onChange={(event) =>
                  setLayers((value) => ({
                    ...value,
                    [name]: event.target.checked,
                  }))
                }
              />
              {t(label)}
            </label>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-gray-500">
          {t(
            "Layer details and Street View depend on coverage in the selected area.",
          )}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {[
            ["grouping", "Group nearby vehicles"],
            ["labels", "Vehicle labels"],
            ["route", "Show route"],
            ["arrows", "Route direction arrows"],
          ]
            .filter(([name]) =>
              historyMode
                ? name !== "grouping"
                : name === "grouping" || name === "labels",
            )
            .map(([name, label]) => (
              <label key={name} className="flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={settings[name]}
                  onChange={(event) =>
                    onSettingsChange((previous) => ({
                      ...previous,
                      [name]: event.target.checked,
                    }))
                  }
                />
                {t(label)}
              </label>
            ))}
        </div>
        <form className="mt-3 flex flex-wrap gap-2" onSubmit={search}>
          <label htmlFor="gps-map-search" className="sr-only">
            {t("Find vehicle or coordinates")}
          </label>
          <input
            id="gps-map-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Vehicle number or latitude, longitude")}
            className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-gray-600 dark:bg-gray-800"
          />
          <button type="submit" className={buttonClass}>
            {t("Find on map")}
          </button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={buttonClass}
            aria-pressed={measuring}
            onClick={() => setMeasuring((value) => !value)}
          >
            {measuring ? t("Stop measuring") : t("Measure distance")}
          </button>
          <button
            type="button"
            className={buttonClass}
            disabled={!measurement.length}
            onClick={() => setMeasurement((previous) => previous.slice(0, -1))}
          >
            {t("Undo point")}
          </button>
          <button
            type="button"
            className={buttonClass}
            disabled={!measurement.length}
            onClick={() => setMeasurement([])}
          >
            {t("Clear measurement")}
          </button>
          {measurement.length > 0 && (
            <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
              {routeDistanceKm(measurement).toFixed(2)} {t("km")} ·{" "}
              {t("Straight-line segments")}
            </span>
          )}
          {history.length > 0 && (
            <button type="button" className={buttonClass} onClick={download}>
              {t("Download route")}
            </button>
          )}
        </div>
        {measuring && (
          <p className="mt-2 text-xs" role="status">
            {t("Click the map to add distance measurement points.")}
          </p>
        )}
      </details>
      {notice && (
        <p
          role="alert"
          className="mt-2 text-xs text-amber-700 dark:text-amber-300"
        >
          {notice}
        </p>
      )}
      {history.length > 1 && (
        <RoutePlayback key={playbackKey} runtime={runtime} points={history} />
      )}
    </div>
  );
}
