import { useState } from "react";
import { CircleMarker, Popup, Tooltip, useMapEvents } from "react-leaflet";
import TrackingTelemetry from "./TrackingTelemetry";
import VehicleStatusIcons from "./VehicleStatusIcons";
import { groupLocations } from "../data/locationGroups";

export default function LocationMarkers({ points, focusPoints = [] }) {
  const [, setZoomRevision] = useState(0);
  const map = useMapEvents({
    zoomend: () => setZoomRevision((value) => value + 1),
  });
  const groups = groupLocations(points, (position) =>
    map.project(position, map.getZoom()),
  );
  const focusedIds = new Set(
    focusPoints.map((point) => String(point.vehicleId)),
  );
  return groups.map(({ points: members }) => {
    const point = members[0];
    const grouped = members.length > 1;
    const focused = members.some((item) =>
      focusedIds.has(String(item.vehicleId)),
    );
    const ordered = [...members].sort(
      (a, b) =>
        Number(focusedIds.has(String(b.vehicleId))) -
        Number(focusedIds.has(String(a.vehicleId))),
    );
    return (
      <CircleMarker
        key={members.map((item) => item.vehicleId).join("|")}
        center={[point.latitude, point.longitude]}
        radius={grouped ? 12 : 6}
        pathOptions={{
          color: focused ? "#f59e0b" : "white",
          weight: 3,
          fillColor: grouped ? "#047857" : "#16a34a",
          fillOpacity: 1,
        }}
      >
        {grouped ? (
          <Tooltip
            permanent
            direction="top"
            offset={[0, -12]}
            className="!rounded-md !border-0 !bg-slate-900/90 !px-2 !py-1 !text-white !shadow-lg"
            opacity={1}
          >
            <span className="flex max-w-[220px] flex-col items-center gap-0.5 leading-tight">
              <strong className="text-xs">{members.length}</strong>
              <span className="max-w-full truncate text-[10px] font-medium">
                {members.map((item) => item.vehicleNo).join(" • ")}
              </span>
              <VehicleStatusIcons point={point} compact />
            </span>
          </Tooltip>
        ) : (
          <Tooltip
            permanent
            direction="top"
            offset={[0, -10]}
            className="!whitespace-nowrap !rounded-md !border-0 !bg-white/90 !px-2 !py-0.5 !font-semibold !text-slate-800 !shadow-sm dark:!bg-slate-900/90 dark:!text-white"
            opacity={1}
          >
            <span className="flex flex-col items-center gap-0.5">
              <span>{point.vehicleNo ?? point.vehicleId}</span>
              <VehicleStatusIcons point={point} compact />
            </span>
          </Tooltip>
        )}
        <Popup minWidth={240} maxWidth={320}>
          {grouped && (
            <div className="mb-2 border-b border-gray-200 pb-2 font-semibold">
              {members.length} vehicles nearby
            </div>
          )}
          <div className="max-h-72 overflow-y-auto overscroll-contain">
            {ordered.map((item) => (
              <section
                key={item.vehicleId}
                className={`border-b border-gray-200 py-3 last:border-0 ${focusedIds.has(String(item.vehicleId)) ? "rounded bg-amber-50 px-2" : ""}`}
              >
                <strong>{item.vehicleNo}</strong>
                <div className="text-xs text-gray-500">Last known location</div>
                <div className="text-xs">
                  {item.recordedAt &&
                  Number.isFinite(Date.parse(item.recordedAt))
                    ? new Date(item.recordedAt).toLocaleString()
                    : "GPS time unavailable"}
                </div>
                <TrackingTelemetry point={item} />
              </section>
            ))}
          </div>
        </Popup>
      </CircleMarker>
    );
  });
}
