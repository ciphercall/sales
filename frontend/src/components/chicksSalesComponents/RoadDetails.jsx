import { useEffect, useMemo, useState, useRef } from "react";
import { Icon } from "@iconify/react";
import dayjs from "dayjs";
import DeliveryService from "../../services/ChicksDeliveryService";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { SelectField } from "@/components/ui/FromField.jsx";

const routeService = new DeliveryService();
const HEADS = ["Route", "S.Qty", "D.Qty"];

export default function RoadDetailsCard({
  startDate,
  endDate,
  routeId,
  pId,
  routes = [],
  status,
  checkoutLoading,
}) {
  const [range, setRange] = useState({
    startDate: startDate || today(),
    endDate: endDate || today(),
  });
  const [routeText, setRouteText] = useState(routeId ? String(routeId) : "");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const routeInputRef = useRef(null);

  const fmt = (n) =>
    Number(n ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const toYMD = (d) => (d ? dayjs(d).format("YYYY-MM-DD") : null);

  const totals = useMemo(() => {
    const sale = rows.reduce((s, r) => s + Number(r.totalSaleQty || 0), 0);
    const del = rows.reduce((s, r) => s + Number(r.totalDeliveryQty || 0), 0);
    return { sale, del };
  }, [rows]);

  async function fetchData() {
    setLoading(true);
    setErr("");
    try {
      const start = toYMD(range?.startDate);
      const end = toYMD(range?.endDate);

      const parsed = Number(routeText);
      const routeIdParam =
        !Number.isNaN(parsed) && routeText.trim() !== "" ? parsed : undefined;

      const { rows: rws } = await routeService.getRouteSaleQty({
        routeId: routeIdParam,
        startDate: start,
        endDate: end,
        pId,
        status,
      });

      console.log("rws", rws);

      setRows(Array.isArray(rws) ? rws : []);
    } catch (e) {
      console.error(e);
      setRows([]);
      setErr(e?.message || "Failed to load route sales.");
    } finally {
      setLoading(false);
    }
  }

  // fetch data on changes
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, routeText, pId, status, checkoutLoading]);

  // press Enter in route field to search
  function handleKeyDown(e) {
    if (e.key === "Enter") fetchData();
  }

  // Reset all filters to show all data
  function handleShowAll() {
    setRouteText("");
    setRange({
      startDate: "", // Empty string will remove the date filter
      endDate: "", // Empty string will remove the date filter
    });
  }

  console.log("rowsRoute", rows);

  return (
    <div className="h-[33rem] overflow-hidden rounded-md border border-gray-400 shadow-xl dark:border-gray-500 dark:bg-gray-800">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 via-sky-500 to-cyan-500 px-1 py-4 text-white sm:px-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-1 flex-row justify-between">
            <h2 className="text-base font-extrabold tracking-tight sm:text-xl">
              Road Details
            </h2>
            <div className="relative">
              <input
                type="date"
                className="input input-bordered bg-base-100 h-10 w-36 rounded border border-gray-300 bg-neutral-700 px-2 text-sm text-white"
                value={range.startDate}
                onChange={(e) =>
                  setRange({ ...range, startDate: e.target.value })
                }
                max={today()}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={fetchData}
            className="btn btn-ghost btn-sm text-white"
            title="Refresh"
          >
            <ArrowPathIcon
              className={clsx("h-6 w-6", loading && "animate-spin")}
            />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-base-200 relative px-2 py-4">
        <div className="lg:col-span-6">
          <button
            onClick={handleShowAll}
            className="btn btn-ghost btn-sm absolute right-2 top-1 mb-2 bg-red-600 text-white"
          >
            Cencel
          </button>
          <p>Route</p>
          <div className="relative">
            <SelectField
              className="w-full dark:bg-gray-700"
              ref={routeInputRef}
              options={routes.map((r) => ({
                value: String(r.id),
                label: r.name,
              }))}
              value={routeText}
              onChange={(val) => setRouteText(val?.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search by route name"
            />
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-base-200 grid grid-cols-2 gap-2 px-2 pb-2 text-white dark:text-gray-400">
        <div className="flex items-center space-x-2 rounded bg-gradient-to-r from-neutral-600 via-gray-600 to-slate-600 px-2 py-2 shadow-md shadow-gray-700">
          <label className="label p-0">
            <span className="text-sm">Total Sale Qty:</span>
          </label>
          <p className="text-2xl font-semibold">{fmt(totals.sale)}</p>
        </div>
        <div className="flex items-center space-x-2 rounded bg-gradient-to-r from-neutral-600 via-gray-600 to-slate-600 px-2 py-2 shadow-md shadow-gray-700">
          <label className="label p-0">
            <span className="text-sm">Total Delivered:</span>
          </label>
          <p className="text-2xl font-semibold">{fmt(totals.del)}</p>
        </div>
      </div>

      <div className="bg-base-200 pb-6">
        <div className="overflow-x-auto pt-4">
          <table className="table w-full text-sm">
            <thead className="bg-base-300 bg-neutral-700/50">
              <tr>
                {HEADS.map((h) => (
                  <th
                    key={h}
                    className={`px-4 py-3 font-semibold ${
                      ["S.Qty", "D.Qty"].includes(h)
                        ? "text-right"
                        : "text-left"
                    }`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          </table>

          {/* tbody separated with its own scroll */}
          <div className="max-h-64 overflow-y-auto">
            <table className="table w-full text-sm">
              <tbody className="[&>tr:hover]:bg-base-200/40">
                {loading && (
                  <tr>
                    <td colSpan={HEADS.length} className="py-10 text-center">
                      <span className="loading loading-spinner loading-lg" />
                    </td>
                  </tr>
                )}

                {!loading && err && (
                  <tr>
                    <td
                      colSpan={HEADS.length}
                      className="text-error py-8 text-center"
                    >
                      {err}
                    </td>
                  </tr>
                )}

                {!loading && !err && rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={HEADS.length}
                      className="py-8 text-center opacity-70"
                    >
                      No routes found for the selected range.
                    </td>
                  </tr>
                )}

                {!loading &&
                  !err &&
                  rows.map((r) => (
                    <tr key={r.routeId} className="border-b border-gray-600">
                      <td className="whitespace-nowrap px-4 py-3">
                        {r.routeName || `#${r.routeId}`}
                      </td>
                      <td className="px-4 py-3 text-left">
                        <span className="bg-primary/10 text-primary inline-flex items-center rounded-lg px-3 py-1 font-extrabold">
                          {fmt(r.totalSaleQty)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {fmt(r.totalDeliveryQty)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
