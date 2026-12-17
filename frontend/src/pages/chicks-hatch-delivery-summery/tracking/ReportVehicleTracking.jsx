import { registerCacheReset } from "@/helpers/cacheState";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Dialog } from "@headlessui/react";
import { FiMapPin, FiRefreshCw, FiX } from "react-icons/fi";
import useFinderVehicles from "@/pages/gps-dashboard/hooks/useFinderVehicles";
import useFinderLocations from "@/pages/gps-dashboard/hooks/useFinderLocations";
import VehicleTrackingMap from "@/pages/gps-dashboard/components/LeafletVehicleTrackingMap";
import { validPoint } from "@/pages/gps-dashboard/data/tracking";
import VtsFinder from "@/services/VtsFinder";
import { matchVehicle, todayDhakaRange } from "./reportTracking";
import { localPlace } from "./localPlace";

const TrackingContext = createContext(null);
const placeCache = new Map();
registerCacheReset(() => {
  placeCache.clear();
});

function usePlace(point) {
  const key = validPoint(point) ? `${point.latitude},${point.longitude}` : "";
  const [state, setState] = useState({ key: "", text: "" });
  useEffect(() => {
    if (!key) return;
    let active = true;
    if (!placeCache.has(key)) {
      const [lat, lon] = key.split(",");
      const fallback = () => localPlace(Number(lat), Number(lon));
      const request = (
        import.meta.env.VITE_VEHICLE_GEOCODING_ENABLED
          ? fetch(
              `/vehicle-geocoding/reverse?${new URLSearchParams({ lat, lon, format: "jsonv2", "accept-language": "bn", zoom: "16" })}`,
            )
              .then(async (response) => {
                if (!response.ok) throw new Error("Place unavailable");
                const data = await response.json();
                if (
                  typeof data.display_name !== "string" ||
                  !/[\u0980-\u09FF]/.test(data.display_name)
                )
                  throw new Error("Bangla name unavailable");
                return data.display_name;
              })
              .catch(fallback)
          : fallback()
      ).catch((error) => {
        placeCache.delete(key);
        throw error;
      });
      placeCache.set(key, request);
      if (placeCache.size > 200)
        placeCache.delete(placeCache.keys().next().value);
    }
    placeCache
      .get(key)
      .then((text) => {
        if (active) setState({ key, text });
      })
      .catch(() => {
        if (active) setState({ key, text: "জায়গার বাংলা নাম পাওয়া যায়নি" });
      });
    return () => {
      active = false;
    };
  }, [key]);
  return !key
    ? "লোকেশন পাওয়া যায়নি"
    : state.key === key
      ? state.text
      : "জায়গার নাম লোড হচ্ছে…";
}

export function ReportTrackingProvider({ rows, children }) {
  const fleet = useFinderVehicles();
  const ids = useMemo(
    () => [
      ...new Set(
        rows.flatMap((row) => {
          const { vehicle } = matchVehicle(fleet.vehicles, row.vehicleNo);
          return vehicle ? [vehicle.vehicleId] : [];
        }),
      ),
    ],
    [rows, fleet.vehicles],
  );
  const live = useFinderLocations(ids, !fleet.loading);
  const [selected, setSelected] = useState(null);
  return (
    <TrackingContext.Provider value={{ fleet, live, setSelected }}>
      {children}
      {selected && (
        <TodayRouteModal vehicle={selected} onClose={() => setSelected(null)} />
      )}
    </TrackingContext.Provider>
  );
}

export function ReportVehicleLocation({ vehicleNo }) {
  const { fleet, live, setSelected } = useContext(TrackingContext);
  const { vehicle, ambiguous } = matchVehicle(fleet.vehicles, vehicleNo);
  const point = live.points.find(
    (item) => String(item.vehicleId) === String(vehicle?.vehicleId),
  );
  const place = usePlace(point);
  const text =
    fleet.loading || live.loading
      ? "লোকেশন লোড হচ্ছে…"
      : fleet.error || live.error
        ? "GPS তথ্য লোড করা যায়নি"
        : ambiguous
          ? "একই নম্বরের একাধিক গাড়ি পাওয়া গেছে"
          : !vehicle
            ? "GPS-এ গাড়ি পাওয়া যায়নি"
            : place;
  return (
    <span className="inline-flex flex-wrap items-center gap-1 text-sm font-normal">
      <span>— অবস্থান: {text}</span>
      {point?.recordedAt && Number.isFinite(Date.parse(point.recordedAt)) && (
        <span className="text-xs opacity-70">
          (সর্বশেষ GPS:{" "}
          {new Date(point.recordedAt).toLocaleString("bn-BD", {
            timeZone: "Asia/Dhaka",
          })}
          )
        </span>
      )}
      {vehicle && (
        <button
          type="button"
          className="rounded p-1.5 text-emerald-700 hover:bg-emerald-100 focus-visible:outline dark:text-emerald-300"
          title="আজকের রুট ম্যাপে দেখুন"
          aria-label={`${vehicleNo} গাড়ির আজকের রুট ম্যাপে দেখুন`}
          onClick={() => setSelected(vehicle)}
        >
          <FiMapPin size={18} />
        </button>
      )}
      {(fleet.error || live.error) && (
        <button
          type="button"
          className="underline"
          onClick={() => (fleet.error ? fleet.refresh() : live.refresh())}
        >
          আবার চেষ্টা করুন
        </button>
      )}
    </span>
  );
}

function TodayRouteModal({ vehicle, onClose }) {
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({
    points: [],
    loading: true,
    error: false,
  });
  useEffect(() => {
    const controller = new AbortController();
    const range = todayDhakaRange();
    setState({ points: [], loading: true, error: false });
    VtsFinder.getVHistroy(
      {
        asset_id: vehicle.vehicleId,
        start_time: range.start_time,
        end_time: range.end_time,
      },
      { signal: controller.signal },
    )
      .then((points) => {
        if (!controller.signal.aborted)
          setState({
            points: points.filter(
              (point) =>
                validPoint(point) &&
                Date.parse(point.recordedAt) >= range.start &&
                Date.parse(point.recordedAt) <= range.end,
            ),
            loading: false,
            error: false,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setState({ points: [], loading: false, error: true });
      });
    return () => controller.abort();
  }, [vehicle.vehicleId, reload]);
  return (
    <Dialog open onClose={onClose} className="relative z-[9999]">
      <div className="bg-black/50 fixed inset-0" aria-hidden="true" />
      <div className="fixed inset-0 overflow-y-auto p-3 sm:p-8">
        <div className="flex min-h-full items-center justify-center">
          <Dialog.Panel className="w-full max-w-5xl overflow-hidden rounded-xl bg-white text-slate-900 shadow-xl dark:bg-slate-900 dark:text-white">
            <div className="flex items-start justify-between gap-3 border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-teal-50 px-4 py-4 dark:border-emerald-900/60 dark:from-emerald-950/50 dark:via-slate-900 dark:to-teal-950/40 sm:px-6">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm shadow-emerald-900/15">
                  <FiMapPin size={21} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                    গাড়ির ট্র্যাকিং
                  </p>
                  <Dialog.Title className="mt-0.5 flex flex-wrap items-center gap-2 text-lg font-bold leading-snug text-slate-900 dark:text-white sm:text-xl">
                    <span>আজকের রুট</span>
                    <span className="rounded-lg border border-emerald-200 bg-white/80 px-2 py-0.5 font-mono text-sm font-semibold text-slate-700 dark:border-emerald-800 dark:bg-slate-800 dark:text-slate-200">
                      {vehicle.vehicleNo}
                    </span>
                  </Dialog.Title>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                    আজ রাত ১২টা থেকে এখন পর্যন্ত{" "}
                    <span className="mx-1 text-slate-400">·</span> বাংলাদেশ সময়
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ম্যাপ বন্ধ করুন"
                title="ম্যাপ বন্ধ করুন"
                className="shrink-0 rounded-xl border border-slate-200 bg-white/80 p-2 text-slate-500 shadow-sm transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/40"
              >
                <FiX size={24} />
              </button>
            </div>
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-100 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-6"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                {state.loading ? (
                  <span className="inline-flex items-center gap-2 font-medium text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                    আজকের রুট লোড হচ্ছে…
                  </span>
                ) : state.error ? (
                  <span className="inline-flex items-center gap-2 font-medium text-rose-600 dark:text-rose-400">
                    <span className="h-2 w-2 rounded-full bg-rose-500" />
                    রুট লোড করা যায়নি
                  </span>
                ) : !state.points.length ? (
                  <span className="inline-flex items-center gap-2 font-medium text-slate-500 dark:text-slate-400">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    আজকের কোনো রুট পাওয়া যায়নি
                  </span>
                ) : state.points.length === 1 ? (
                  <span className="inline-flex items-center gap-2 font-medium text-amber-700 dark:text-amber-300">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    একটি GPS পয়েন্ট পাওয়া গেছে
                  </span>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 dark:text-blue-300">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-blue-100 dark:ring-blue-950" />
                      শুরু
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 ring-2 ring-emerald-100 dark:ring-emerald-950" />
                      শেষ
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {state.points.length}টি GPS পয়েন্ট
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                disabled={state.loading}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 disabled:cursor-wait disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
                onClick={() => setReload((value) => value + 1)}
              >
                <FiRefreshCw
                  size={13}
                  className={state.loading ? "animate-spin" : ""}
                  aria-hidden="true"
                />
                আবার লোড করুন
              </button>
            </div>
            <VehicleTrackingMap
              detailedPlaces
              points={state.points}
              historyMode
              vehicleNo={vehicle.vehicleNo}
              className="z-0 h-[55dvh] min-h-[320px] w-full"
            />
          </Dialog.Panel>
        </div>
      </div>
    </Dialog>
  );
}
