import FleetOverviewCards from "./components/FleetOverviewCards.jsx";
import { FiArrowDownRight, FiMapPin } from "react-icons/fi";
import FinderTracking from "./components/FinderTracking.jsx";
import useFinderVehicles from "./hooks/useFinderVehicles.js";
import useFinderLocations from "./hooks/useFinderLocations.js";
import { finderOverviewCards } from "./data/finderOverview.js";
import fleetLocationIllustration from "@/assets/images/gps/latest-locations.png";

function SectionLabel({ children, description, id }) {
  return (
    <div id={id} className="mb-4 flex scroll-mt-28 items-center gap-3">
      <span
        className="h-6 w-1 rounded-full bg-emerald-500"
        aria-hidden="true"
      />
      <div>
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          {children}
        </h2>
        {description && (
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

export default function GpsDashboard() {
  const fleet = useFinderVehicles();
  const live = useFinderLocations(
    fleet.vehicles.map((vehicle) => String(vehicle.vehicleId)),
    !fleet.loading && !fleet.error,
  );
  const cards = finderOverviewCards(fleet, live);

  return (
    <div className="min-w-0 space-y-6 pb-6">
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-green-700 p-5 text-white shadow-sm sm:p-7">
        <img
          src={fleetLocationIllustration}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-0 hidden w-72 select-none object-contain opacity-[0.12] sm:block lg:right-40 lg:w-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[40px] border-white/5"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="rounded-2xl border border-white/20 bg-white/10 p-3">
              <FiMapPin size={26} />
            </span>
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-200">
                Fleet operations
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                GPS Dashboard
              </h1>
              <p className="mt-2 text-sm text-emerald-100">
                Fleet health, vehicle locations and the journeys behind the
                numbers.
              </p>
            </div>
          </div>
          <a
            href="#gps-tracking"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Open tracking <FiArrowDownRight />
          </a>
        </div>
      </header>

      <section
        aria-label="Fleet overview"
        aria-busy={fleet.loading || live.loading}
      >
        <SectionLabel description="All Finder vehicles · counts use the latest available GPS records, which may be older than today.">
          Fleet overview
        </SectionLabel>
        <FleetOverviewCards cards={cards} loading={fleet.loading} />
        {live.error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-600 dark:text-red-400"
          >
            {live.error}
            <button
              type="button"
              onClick={live.refresh}
              className="ml-2 underline"
            >
              Retry
            </button>
          </p>
        )}
      </section>

      <section aria-label="Vehicle tracking">
        <SectionLabel
          id="gps-tracking"
          description="Latest positions and route history · uses its own vehicle and date selection."
        >
          Vehicle tracking
        </SectionLabel>
        <FinderTracking {...fleet} live={live} />
      </section>
    </div>
  );
}
