// components/VehicleTable.jsx
import { useState, useMemo } from "react";
import Card from "./PanelCard.jsx";

// ── constants ────────────────────────────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const GPS_BADGE = {
  no_gps: {
    label: "No GPS",
    cls: "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  },
  moving: {
    label: "Moving",
    cls: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  },
  idle: {
    label: "Idle",
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  stopped: {
    label: "Stopped",
    cls: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  },
  offline: {
    label: "Offline",
    cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  },
};

const STATUS_BADGE = {
  active: {
    label: "Active",
    cls: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  },
  maintenance: {
    label: "Maintenance",
    cls: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  inactive: {
    label: "Inactive",
    cls: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  },
};

const COLUMNS = [
  "#",
  "Vehicle no.",
  "Type",
  "Company",
  "Odometer",
  "Status",
  "GPS",
];

// ── sub-components ────────────────────────────────────────────────────────────

function Badge({ map, value }) {
  const def = map[value] ?? map.active;
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${def.cls}`}
    >
      {def.label}
    </span>
  );
}

function PageSizeSelect({ value, onChange }) {
  return (
    <div className="flex items-center gap-2 text-[12px] text-gray-500 dark:text-gray-400">
      <span>Show</span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded border border-gray-200 bg-white px-2 py-1 text-[12px] text-gray-700 outline-none hover:border-gray-300 focus:border-green-500 dark:border-white/10 dark:bg-gray-800 dark:bg-white/5 dark:text-gray-200"
      >
        {PAGE_SIZE_OPTIONS.map((n) => (
          <option
            className="bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-200"
            key={n}
            value={n}
          >
            {n}
          </option>
        ))}
      </select>
      <span>entries</span>
    </div>
  );
}

function PaginationBar({ currentPage, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;

  // build page numbers: always show first, last, current ±1, with ellipsis
  const pages = [];
  const add = (n) => {
    if (!pages.includes(n) && n >= 1 && n <= totalPages) pages.push(n);
  };

  add(1);
  add(currentPage - 1);
  add(currentPage);
  add(currentPage + 1);
  add(totalPages);

  pages.sort((a, b) => a - b);

  // insert ellipsis markers
  const withGaps = [];
  for (let i = 0; i < pages.length; i++) {
    if (i > 0 && pages[i] - pages[i - 1] > 1) withGaps.push("...");
    withGaps.push(pages[i]);
  }

  const btnBase =
    "flex h-7 min-w-[28px] items-center justify-center rounded px-2 text-[12px] transition-colors";
  const btnActive = "bg-green-600 text-white font-medium";
  const btnInactive =
    "border border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";
  const btnDisabled =
    "border border-gray-100 text-gray-300 cursor-not-allowed dark:border-white/5 dark:text-gray-600";

  return (
    <div className="flex items-center gap-1">
      {/* Prev */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={`${btnBase} ${currentPage === 1 ? btnDisabled : btnInactive}`}
      >
        ‹
      </button>

      {withGaps.map((p, i) =>
        p === "..." ? (
          <span key={`gap-${i}`} className="px-1 text-[12px] text-gray-400">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`${btnBase} ${p === currentPage ? btnActive : btnInactive}`}
          >
            {p}
          </button>
        ),
      )}

      {/* Next */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={`${btnBase} ${currentPage === totalPages ? btnDisabled : btnInactive}`}
      >
        ›
      </button>
    </div>
  );
}

function VehicleRow({ vehicle, globalIndex }) {
  return (
    <tr className="border-t border-gray-100 hover:bg-gray-50 dark:border-white/5 dark:hover:bg-white/5">
      <td className="px-3 py-2 text-[12px] text-gray-400">{globalIndex}</td>
      <td className="px-3 py-2 text-[12px] font-medium text-gray-800 dark:text-gray-100">
        {vehicle.vehicleNo}
      </td>
      <td className="px-3 py-2 text-[12px]">
        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] text-gray-600 dark:bg-white/10 dark:text-gray-300">
          {vehicle.vehicleTypeName}
        </span>
      </td>
      <td className="px-3 py-2 text-[12px] text-gray-500 dark:text-gray-400">
        {vehicle.companyName}
      </td>
      <td className="px-3 py-2 text-[12px] text-gray-600 dark:text-gray-300">
        {vehicle.currentOdometer != null
          ? vehicle.currentOdometer.toLocaleString() + " km"
          : "—"}
      </td>
      <td className="px-3 py-2">
        <Badge map={STATUS_BADGE} value={vehicle.vehicleStatus} />
      </td>
      <td className="px-3 py-2">
        <Badge map={GPS_BADGE} value={vehicle.gps?.status ?? "no_gps"} />
      </td>
    </tr>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export default function VehicleTable({ vehicles = [] }) {
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(vehicles.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const pageVehicles = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return vehicles.slice(start, start + pageSize);
  }, [vehicles, safePage, pageSize]);

  const firstEntry = vehicles.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const lastEntry = Math.min(safePage * pageSize, vehicles.length);

  const handlePageSize = (size) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  return (
    <Card>
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
        <p className="text-[13px] font-medium text-gray-800 dark:text-gray-100">
          Vehicle list
          <span className="ml-1.5 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-normal text-gray-500 dark:bg-white/10 dark:text-gray-400">
            {vehicles.length}
          </span>
        </p>
        <PageSizeSelect value={pageSize} onChange={handlePageSize} />
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 dark:bg-white/5">
              {COLUMNS.map((h) => (
                <th
                  key={h}
                  className="px-3 py-2 text-left text-[11px] font-medium text-gray-500 dark:text-gray-400"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageVehicles.length === 0 ? (
              <tr>
                <td
                  colSpan={COLUMNS.length}
                  className="py-10 text-center text-[13px] text-gray-400"
                >
                  No vehicles found
                </td>
              </tr>
            ) : (
              pageVehicles.map((v, idx) => (
                <VehicleRow
                  key={v.vehicleId}
                  vehicle={v}
                  globalIndex={firstEntry + idx}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Footer: info + pagination ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 dark:border-white/10">
        <p className="text-[12px] text-gray-400 dark:text-gray-500">
          {vehicles.length === 0
            ? "No entries"
            : `Showing ${firstEntry}–${lastEntry} of ${vehicles.length} entries`}
        </p>
        <PaginationBar
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </Card>
  );
}
