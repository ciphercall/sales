import { useState } from "react";
import { FiMapPin } from "react-icons/fi";
import { SelectField } from "@/pages/gps-dashboard/components/FromField.jsx";
import RouteCalendar from "./RouteCalendar";
import useFinderHistory from "../hooks/useFinderHistory";
import VehicleTrackingMap from "./VehicleTrackingMap";
import VehicleStatusIcons from "./VehicleStatusIcons";
import latestLocationsIllustration from "@/assets/images/gps/latest-locations.png";
import { filterHistory, validPoint } from "../data/tracking";

const todayUTC = () => new Date().toISOString().slice(0, 10);

export default function VehicleTrackingPanel({
  vehicles = [],
  loading = false,
  live,
}) {
  const [vehicleIds, setVehicleIds] = useState([]);
  const [mode, setMode] = useState("location");
  const [dates, setDates] = useState(() => [todayUTC()]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const resetDates = () => setDates([todayUTC()]);
  const selectedVehicles = vehicles.filter((vehicle) =>
    vehicleIds.includes(String(vehicle.vehicleId)),
  );
  const selected = selectedVehicles[0];
  const selectedPoint = selected
    ? live.points.find(
        (point) => String(point.vehicleId) === String(selected.vehicleId),
      )
    : null;
  const invalidRange =
    !dates.length ||
    (dates.length === 1 && startTime && endTime && startTime >= endTime);
  const route = useFinderHistory(
    selected?.vehicleId,
    dates,
    mode === "history",
    startTime,
    endTime,
  );
  const history = route.points;
  const locationById = new Map(
    live.points.map((point) => [String(point.vehicleId), point]),
  );
  const locations = vehicles.flatMap((vehicle) => {
    const point = locationById.get(String(vehicle.vehicleId));
    return validPoint(point)
      ? [{ ...point, vehicleNo: vehicle.vehicleNo }]
      : [];
  });
  const points =
    mode === "history"
      ? dates
          .flatMap((date) =>
            filterHistory(history, `${date}T00:00:00`, `${date}T23:59:59`),
          )
          .sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt))
      : locations.filter(validPoint);
  const missing = (
    selectedVehicles.length ? selectedVehicles : vehicles
  ).filter(
    (vehicle) =>
      !points.some(
        (point) => String(point.vehicleId) === String(vehicle.vehicleId),
      ),
  );
  const message =
    mode === "history" && !selected
      ? "Select vehicles to view their latest locations or a vehicle's route history."
      : mode === "location" && (loading || live.loading)
        ? "Loading latest vehicle locations…"
        : mode === "location" && live.error
          ? live.error
          : mode === "history" && invalidRange
            ? "Select at least one day on the calendar."
            : mode === "history" && route.loading
              ? "Loading route history…"
              : mode === "history" && route.error
                ? route.error
                : !points.length
                  ? mode === "history"
                    ? "No route history available for this vehicle and date range."
                    : "No location available for the selected vehicles."
                  : mode === "history" && points.length === 1
                    ? "Only one recorded point is available. A route needs at least two points."
                    : mode === "location" && missing.length
                      ? `Location unavailable: ${missing.map((vehicle) => vehicle.vehicleNo).join(", ")}`
                      : null;
  const options = vehicles.map((vehicle) => ({
    value: String(vehicle.vehicleId),
    label: vehicle.vehicleNo,
    point: live.points.find(
      (point) => String(point.vehicleId) === String(vehicle.vehicleId),
    ),
  }));

  return (
    <section
      className="overflow-hidden rounded-2xl border-[1.5px] border-emerald-400/70 bg-gradient-to-br from-emerald-400/10 via-white/50 to-emerald-100/10 shadow-sm dark:border dark:border-emerald-400/15 dark:from-emerald-400/5 dark:via-white/[0.02] dark:to-transparent"
      aria-label="Vehicle location and history"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 bg-emerald-50/50 p-5 dark:border-gray-700 dark:bg-emerald-950/40">
        <div>
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
            Tracking workspace
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            View all vehicle locations, or search for a vehicle to focus the
            map.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-100/70 text-emerald-600 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300"
        >
          <span className="absolute inset-1 rounded-full border border-emerald-400/50 motion-safe:animate-ping motion-safe:[animation-duration:2.8s]" />
          <FiMapPin
            size={21}
            className="relative motion-safe:animate-pulse motion-safe:[animation-duration:2.8s]"
          />
        </div>
      </div>
      <div className="grid min-w-0 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 border-b border-gray-100 p-4 dark:border-gray-700 lg:border-b-0 lg:border-r">
          <div className="min-w-0 space-y-4">
            <div
              className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1 dark:bg-gray-900"
              role="group"
              aria-label="Tracking mode"
            >
              {[
                { value: "location", label: "Latest locations" },
                { value: "history", label: "Route history" },
              ].map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={mode === item.value}
                  onClick={() => {
                    setMode(item.value);
                    if (item.value === "history" && mode !== "history") {
                      setVehicleIds((ids) => ids.slice(0, 1));
                      resetDates();
                    }
                  }}
                  className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 ${mode === item.value ? "bg-emerald-600 text-white shadow-sm" : "text-gray-500 hover:text-emerald-700 dark:text-gray-400 dark:hover:text-emerald-400"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">
              <label htmlFor="tracking-vehicles">
                {mode === "location" ? "Vehicles" : "Vehicle"}
              </label>
              <SelectField
                name="tracking-vehicles"
                options={options}
                value={mode === "location" ? vehicleIds : (vehicleIds[0] ?? "")}
                isMultiple={mode === "location"}
                disabled={loading}
                isSearchable
                isClearable
                onChange={(event) => {
                  setVehicleIds(
                    mode === "location"
                      ? event.target.value
                      : event.target.value
                        ? [event.target.value]
                        : [],
                  );
                  resetDates();
                }}
                placeholder={
                  mode === "location" ? "Select vehicles…" : "Select vehicle…"
                }
                formatOptionLabel={(option, { context }) =>
                  context === "menu" ? (
                    <span className="flex items-center justify-between gap-3">
                      <span>{option.label}</span>
                      <VehicleStatusIcons point={option.point} compact />
                    </span>
                  ) : (
                    option.label
                  )
                }
              />
              {mode === "location" && selectedPoint && (
                <div className="mt-2 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <span>{selected?.vehicleNo}</span>
                  <VehicleStatusIcons point={selectedPoint} />
                  <span className="sr-only">
                    Battery, moving and ignition status
                  </span>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {mode === "history"
                ? "Select one vehicle and calendar days to view its full route in UTC."
                : "All vehicles are shown. Search and select vehicles to focus the map; clear the selection to see the full fleet."}
            </p>
          </div>
          {mode === "location" && (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-transparent to-emerald-100/40 px-4 py-5 text-center dark:to-emerald-400/5">
              <img
                src={latestLocationsIllustration}
                alt="Cartoon truck on a map with a green location pin"
                width={260}
                height={260}
                className="h-40 w-40 object-contain lg:h-auto lg:w-full lg:max-w-[260px]"
              />
              <p className="mt-2 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                Your fleet, on the map
              </p>
              <p className="mt-1 max-w-[250px] text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                Latest available GPS locations load automatically. Select a
                vehicle above to bring it into focus.
              </p>
            </div>
          )}
          {mode === "history" && (
            <div className="w-full min-w-0">
              <RouteCalendar
                dates={dates}
                today={todayUTC()}
                startTime={startTime}
                endTime={endTime}
                onStartTimeChange={setStartTime}
                onEndTimeChange={setEndTime}
                onChange={(values) => {
                  setDates(values);
                  if (mode !== "history") {
                    setMode("history");
                    setVehicleIds((ids) => ids.slice(0, 1));
                  }
                }}
              />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3 text-xs text-gray-500 dark:border-gray-700 dark:text-gray-400">
            <span>
              {selectedVehicles.length
                ? selectedVehicles
                    .map((vehicle) => vehicle.vehicleNo)
                    .join(", ")
                : mode === "location"
                  ? `All vehicles (${vehicles.length})`
                  : "No vehicle selected"}
              {points.length > 0 &&
                ` · ${points.length} recorded point${points.length > 1 ? "s" : ""}`}
            </span>
            {mode === "history" ? (
              <span>
                <span className="text-blue-600">● Start</span> ·{" "}
                <span className="text-green-600">● End / ━ Route</span> · ○ Day
                divider (UTC) · GPS popup times shown in your local timezone
                {selected && (
                  <button
                    type="button"
                    onClick={route.refresh}
                    disabled={route.loading || invalidRange}
                    className="ml-3 text-green-700 underline disabled:opacity-50 dark:text-green-400"
                  >
                    {route.loading ? "Loading…" : "Refresh route"}
                  </button>
                )}
              </span>
            ) : (
              <span className="flex items-center gap-3">
                Latest available GPS positions
                {vehicles.length > 0 && (
                  <button
                    type="button"
                    onClick={live.refresh}
                    disabled={live.loading}
                    className="text-green-700 underline disabled:opacity-50 dark:text-green-400"
                  >
                    {live.loading ? "Loading…" : "Refresh locations"}
                  </button>
                )}
              </span>
            )}
          </div>
          {message && (
            <p
              role="status"
              className="shrink-0 border-t border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              {message}
            </p>
          )}
          <VehicleTrackingMap
            className="z-0 min-h-[380px] w-full flex-1 sm:min-h-[460px] lg:min-h-[520px]"
            points={points}
            focusPoints={
              mode === "location" && selectedVehicles.length
                ? locations.filter((point) =>
                    vehicleIds.includes(String(point.vehicleId)),
                  )
                : undefined
            }
            historyMode={mode === "history"}
            vehicleNo={selected?.vehicleNo}
            fuelEfficiency={
              selected?.fuelEfficiency ?? selected?.fuel_efficiency
            }
          />
        </div>
      </div>
    </section>
  );
}
