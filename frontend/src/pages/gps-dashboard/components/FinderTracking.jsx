import VehicleTrackingPanel from "./VehicleTrackingPanel";

export default function FinderTracking({
  vehicles,
  loading,
  error,
  refresh,
  live,
}) {
  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 text-sm text-red-600 dark:text-red-400"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="underline disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}
      <VehicleTrackingPanel vehicles={vehicles} loading={loading} live={live} />
    </div>
  );
}
