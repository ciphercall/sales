// components/TopVehiclePanels.jsx

import Card from "./PanelCard.jsx";

function EmptyState({ message = "No GPS data yet" }) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <span className="mb-2 text-3xl opacity-30">📡</span>
      <p className="text-[13px] text-gray-400">{message}</p>
    </div>
  );
}

function Panel({ icon, title, items, renderValue }) {
  return (
    <Card>
      <p className="mb-3 text-[13px] font-medium text-gray-800 dark:text-gray-100">
        <span className="mr-1.5 text-gray-400">{icon}</span>
        {title}
      </p>
      {!items || items.length === 0 ? (
        <EmptyState />
      ) : (
        items.map((v) => (
          <div
            key={v.vehicleId}
            className="flex justify-between border-b border-gray-100 py-1 text-[13px] last:border-0 dark:border-white/10"
          >
            <span className="truncate text-gray-700 dark:text-gray-200">
              {v.vehicleNo}
            </span>
            <span className="ml-2 shrink-0 font-medium">{renderValue(v)}</span>
          </div>
        ))
      )}
    </Card>
  );
}

export default function TopVehiclePanels({
  topSpeedVehicles = [],
  topDistanceVehicles = [],
  lowSignalVehicles = [],
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <Panel
        icon="⚡"
        title="Top speed vehicles"
        items={topSpeedVehicles}
        renderValue={(v) => (
          <span className="text-red-600 dark:text-red-400">{v.speed} km/h</span>
        )}
      />
      <Panel
        icon="🛣"
        title="Top distance vehicles"
        items={topDistanceVehicles}
        renderValue={(v) => (
          <span className="text-blue-600 dark:text-blue-400">
            {v.distance} km
          </span>
        )}
      />
      <Panel
        icon="📶"
        title="Low signal vehicles"
        items={lowSignalVehicles}
        renderValue={(v) => (
          <span className="text-amber-600 dark:text-amber-400">
            {v.signal}%
          </span>
        )}
      />
    </div>
  );
}
