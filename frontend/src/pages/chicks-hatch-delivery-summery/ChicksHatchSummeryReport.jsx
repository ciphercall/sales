import React, { useEffect, useMemo, useState, useCallback } from "react";
import Select from "react-select";
import clsx from "clsx";

import ChicksDeliveryService from "@/services/ChicksDeliveryService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import RouteService from "@/services/RouteService";
import { Link } from "react-router-dom";
import Button from "@/components/ui/Button";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";
import {
  ReportTrackingProvider,
  ReportVehicleLocation,
} from "./tracking/ReportVehicleTracking";

/* fixed column widths */
// const COLS = {
//   dealer: 23,
//   address: 22,
//   chicks: 19,
//   sale: 9,
//   delivery: 9,
//   salesPerson: 18,
// };
const COLS = {
  sn: 3,
  dealer: 20,
  address: 21,
  chicks: 26,
  sale: 7,
  delivery: 5,
  salesPerson: 18,
};

const deliverySvc = new ChicksDeliveryService();
const sectorSvc = new SectorService();
const routeSvc = new RouteService();

const ALL = "__ALL__";
const sectorAllOption = { value: ALL, label: "All" };
const routeAllOption = { value: ALL, label: "All" };

/* ---------- theme ---------- */
const useIsDark = () => {
  const get = () => document.documentElement.classList.contains("dark");
  const [isDark, setIsDark] = useState(get);

  useEffect(() => {
    const syncTheme = () => setIsDark(get());
    const observer = new MutationObserver(syncTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    syncTheme();

    return () => observer.disconnect();
  }, []);

  return isDark;
};

const selectStyles = (isDark) => {
  const colors = isDark
    ? {
        background: "#0f172a",
        border: "#475569",
        focus: "#818cf8",
        text: "#f1f5f9",
        muted: "#94a3b8",
        hover: "#1e293b",
        selected: "#4338ca",
        chip: "#334155",
      }
    : {
        background: "#ffffff",
        border: "#cbd5e1",
        focus: "#6366f1",
        text: "#0f172a",
        muted: "#64748b",
        hover: "#eef2ff",
        selected: "#4f46e5",
        chip: "#e0e7ff",
      };

  return {
    control: (base, state) => ({
      ...base,
      minHeight: 36,
      borderRadius: 8,
      backgroundColor: colors.background,
      borderColor: state.isFocused ? colors.focus : colors.border,
      boxShadow: state.isFocused ? `0 0 0 1px ${colors.focus}` : "none",
      ":hover": { borderColor: colors.focus },
    }),
    valueContainer: (base) => ({ ...base, padding: "0 10px" }),
    singleValue: (base) => ({ ...base, color: colors.text }),
    input: (base) => ({ ...base, color: colors.text }),
    placeholder: (base) => ({ ...base, color: colors.muted }),
    indicatorsContainer: (base) => ({ ...base, color: colors.muted }),
    dropdownIndicator: (base, state) => ({
      ...base,
      color: state.isFocused ? colors.focus : colors.muted,
      ":hover": { color: colors.focus },
    }),
    clearIndicator: (base) => ({
      ...base,
      color: colors.muted,
      ":hover": { color: isDark ? "#fca5a5" : "#dc2626" },
    }),
    indicatorSeparator: (base) => ({ ...base, backgroundColor: colors.border }),
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({
      ...base,
      overflow: "hidden",
      border: `1px solid ${colors.border}`,
      borderRadius: 8,
      backgroundColor: colors.background,
      boxShadow: isDark
        ? "0 12px 30px rgba(0, 0, 0, 0.45)"
        : "0 12px 30px rgba(15, 23, 42, 0.16)",
    }),
    menuList: (base) => ({
      ...base,
      paddingTop: 4,
      paddingBottom: 4,
      backgroundColor: colors.background,
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? colors.selected
        : state.isFocused
          ? colors.hover
          : colors.background,
      color: state.isSelected ? "#ffffff" : colors.text,
      cursor: state.isDisabled ? "not-allowed" : "pointer",
      ":active": { backgroundColor: colors.selected, color: "#ffffff" },
    }),
    multiValue: (base) => ({ ...base, backgroundColor: colors.chip }),
    multiValueLabel: (base) => ({ ...base, color: colors.text }),
    multiValueRemove: (base) => ({
      ...base,
      color: colors.muted,
      ":hover": {
        backgroundColor: isDark ? "#7f1d1d" : "#fecaca",
        color: isDark ? "#fecaca" : "#991b1b",
      },
    }),
    noOptionsMessage: (base) => ({ ...base, color: colors.muted }),
  };
};

/* ---------- utils ---------- */
const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const fmtInt = (n) => Number(n || 0).toLocaleString("en-US");

// const mapApiToRows = (groups = []) => {
//   const out = [];
//   groups.forEach((g) => {
//     (g?.deliveries || []).forEach((d) => {
//       const dealer = d?.dealer || d?.mainDelivery?.dealer || {};
//       const sector = d?.sector || d?.mainDelivery?.sector || {};
//       const road = d?.road || d?.mainDelivery?.road || {};
//       const chick = d?.chicks || d?.mainDelivery?.chicks || {};

//       const dds = d?.delivery_details || [];

//       const saleQty = dds.reduce((a, b) => a + toNum(b?.sQty), 0);
//       const dTotal = dds.reduce((a, b) => a + toNum(b?.dQty), 0);

//       // key = product name, val = { pcs, boxes }
//       const totalsByProd = new Map();

//       const chicksDetails = dds.map((dd) => {
//         const p = dd?.product || {};
//         const name = p?.shortName || p?.productName || dd?.invoiceName || "—";
//         const batch = dd?.batchNo || p?.batchNo || "";
//         const pcs = toNum(dd?.sQty);
//         const size = toNum(p?.sizeOrWeight);
//         const boxes = size > 0 ? pcs / size : 0;

//         // total aggregate
//         const acc = totalsByProd.get(name) || { pcs: 0, boxes: 0 };
//         acc.pcs += pcs;
//         acc.boxes += boxes;
//         totalsByProd.set(name, acc);

//         // 👇 space
//         const boxesStr =
//           size > 0 ? `${boxes % 1 === 0 ? boxes : boxes.toFixed(2)}box` : "";
//         const batchStr = batch ? ` [${batch}]` : "";

//         return `${name}${batchStr} — ${fmtInt(pcs)}pcs${
//           boxesStr ? ` (${boxesStr})` : ""
//         }`;
//       });

//       // total section compact spacing
//       const chicksTotals = Array.from(totalsByProd.entries()).map(
//         ([prodName, v]) => {
//           const boxStr = v.boxes % 1 === 0 ? v.boxes : v.boxes.toFixed(2);
//           return `${prodName} — ${fmtInt(v.pcs)}pcs (${boxStr}box)`;
//         },
//       );

//       const driverName =
//         d?.driverInfo?.name ||
//         d?.driver?.name ||
//         d?.mainDelivery?.driverInfo?.name ||
//         d?.mainDelivery?.driver?.name ||
//         "";
//       const driverPhone =
//         d?.driverInfo?.phone ||
//         d?.driver?.phone ||
//         d?.mainDelivery?.driverInfo?.phone ||
//         d?.mainDelivery?.driver?.phone ||
//         d?.outDriverInfo?.phone ||
//         "";

//       const role =
//         String(d?.receiverType || d?.role || "").toLowerCase() === "main"
//           ? "m"
//           : "s";
//       const dealerPhone = dealer?.phone || d?.recPhone || "";
//       const dOrderId = d?.dOrderId ?? null;

//       const helperName =
//         d?.helperInfo?.name || d?.mainDelivery?.helperInfo?.name || "";
//       const helperPhone =
//         d?.helperInfo?.phone || d?.mainDelivery?.helperInfo?.phone || "";

//       out.push({
//         saleId: g?.saleId,
//         invoiceDate: d?.invoiceDate || g?.lastInvoiceDate,
//         sectorId: sector?.id,
//         sectorName: sectorLabel(sector, "—"),
//         routeId: road?.id,
//         routeName: road?.name || "—",
//         dealerName: dealer?.tradeNameBn || dealer?.tradeName || "—",
//         dealerPhone,
//         dAddress: d?.dAddress || d?.mainDelivery?.dAddress || "—",
//         chicksDetails,
//         chicksTotals,
//         saleQty,
//         dQty: dTotal,
//         salesPerson: chick?.employeeName || "",
//         salesPhone: chick?.employeePhone || "",
//         driverName,
//         driverPhone,
//         helperName,
//         helperPhone,
//         role,
//         dOrderId,
//       });
//     });
//   });
//   return out;
// };

// === replace this function ===
const mapApiToRows = (groups = []) => {
  const out = [];

  groups.forEach((g) => {
    (g?.deliveries || []).forEach((d) => {
      const dealer = d?.dealer || d?.mainDelivery?.dealer || {};
      const sector = d?.sector || d?.mainDelivery?.sector || {};
      const road = d?.road || d?.mainDelivery?.road || {};
      const chick = d?.chicks || d?.mainDelivery?.chicks || {};

      const isSub =
        String(d?.receiverType || d?.role || "").toLowerCase() === "sub";

      const dealerName = isSub
        ? d?.recName || dealer?.tradeNameBn || dealer?.tradeName || "—"
        : dealer?.tradeNameBn || dealer?.tradeName || "—";

      const dealerPhone = isSub
        ? d?.recPhone || dealer?.phone || ""
        : dealer?.phone || d?.recPhone || "";

      const ddsRaw = Array.isArray(d?.delivery_details)
        ? d.delivery_details
        : [];

      const dds = ddsRaw.filter((dd) => Number(dd?.sQty) > 0);

      const saleQty = dds.reduce((a, b) => a + Number(b?.sQty || 0), 0);
      const dTotal = dds.reduce((a, b) => a + Number(b?.dQty || 0), 0);

      const totalsByProd = new Map();

      // const chicksDetails = dds.map((dd) => {
      //   const p = dd?.product || {};
      //   const name = dd?.invoiceName ||p?.shortName || p?.productName ||  "—";
      //   const batch = dd?.batchNo || p?.batchNo || "";
      //   const pcs = Number(dd?.sQty || 0);
      //   const size = Number(p?.sizeOrWeight || 0);
      //   const boxes = size > 0 ? pcs / size : 0;

      //   const acc = totalsByProd.get(name) || { pcs: 0, boxes: 0 };
      //   acc.pcs += pcs;
      //   acc.boxes += boxes;
      //   totalsByProd.set(name, acc);

      //   const boxesStr =
      //     size > 0
      //       ? `${Number.isInteger(boxes) ? boxes : boxes.toFixed(2)}box`
      //       : "";
      //   const batchStr = batch ? ` [${batch}]` : "";

      //   return `${name}${batchStr} — ${pcs.toLocaleString("en-US")}pcs${
      //     boxesStr ? ` (${boxesStr})` : ""
      //   }`;
      // });
      const chicksDetails = dds.map((dd) => {
        const p = dd?.product || {};

        const invoiceName = String(dd?.invoiceName || "").trim();
        const prodName = String(p?.productName || "").trim();

        // what you show as the main label
        const name = invoiceName || prodName || "—";
        const batch = dd?.batchNo || p?.batchNo || "";
        const pcs = Number(dd?.sQty || 0);
        const size = Number(p?.sizeOrWeight || 0);
        const boxes = size > 0 ? pcs / size : 0;

        // aggregate
        const acc = totalsByProd.get(name) || { pcs: 0, boxes: 0 };
        acc.pcs += pcs;
        acc.boxes += boxes;
        totalsByProd.set(name, acc);

        const boxesStr =
          size > 0
            ? `${Number.isInteger(boxes) ? boxes : boxes.toFixed(2)}box`
            : "";
        const batchStr = batch ? ` [${batch}]` : "";

        // normalize for comparison (case/space insensitive)
        const norm = (s) => s.replace(/\s+/g, " ").trim().toLowerCase();
        const showStar =
          invoiceName && prodName && norm(invoiceName) !== norm(prodName);

        // return JSX so we can bold the star
        return (
          <span key={`${name}-${batch}-${pcs}`}>
            {showStar && (
              <b title="Invoice name differs from product name">★ </b>
            )}
            {`${name}${batchStr} — ${pcs.toLocaleString("en-US")}pcs${
              boxesStr ? ` (${boxesStr})` : ""
            }`}
          </span>
        );
      });

      const chicksTotals = Array.from(totalsByProd.entries()).map(
        ([prodName, v]) => {
          const boxStr = Number.isInteger(v.boxes)
            ? v.boxes
            : v.boxes.toFixed(2);
          return `${prodName} — ${v.pcs.toLocaleString("en-US")}pcs (${boxStr}box)`;
        },
      );
      const outInfo =
        (d?.outDriverInfo && typeof d.outDriverInfo === "object"
          ? d.outDriverInfo
          : d?.mainDelivery?.outDriverInfo &&
              typeof d.mainDelivery.outDriverInfo === "object"
            ? d.mainDelivery.outDriverInfo
            : null) || null;

      const driverName =
        d?.driverInfo?.name ||
        d?.driver?.name ||
        d?.mainDelivery?.driverInfo?.name ||
        d?.mainDelivery?.driver?.name ||
        "";

      const driverPhone =
        d?.driverInfo?.phone ||
        d?.driver?.phone ||
        d?.mainDelivery?.driverInfo?.phone ||
        d?.mainDelivery?.driver?.phone ||
        "";
      const outDriverName = outInfo?.name || "";
      const outDriverPhone = outInfo?.phone || "";
      const helperName =
        d?.helperInfo?.name || d?.mainDelivery?.helperInfo?.name || "";
      const helperPhone =
        d?.helperInfo?.phone || d?.mainDelivery?.helperInfo?.phone || "";
      const vehicleNo =
        d?.vehicle?.vehicleNo ||
        d?.mainDelivery?.vehicle?.vehicleNo ||
        (d?.outSideVehicleInfo && typeof d.outSideVehicleInfo === "object"
          ? d.outSideVehicleInfo.vehicleNo
          : "") ||
        "";
      const role =
        String(d?.receiverType || d?.role || "").toLowerCase() === "main"
          ? "m"
          : "s";

      out.push({
        saleId: g?.saleId,
        invoiceDate: d?.invoiceDate || g?.lastInvoiceDate,
        sectorId: sector?.id,
        sectorName: sectorLabel(sector, "—"),
        routeId: road?.id,
        routeName: road?.name || "—",
        note: d?.note || d?.mainDelivery?.note || "",
        vehicleNo,
        dealerName,
        dealerPhone,

        dAddress: d?.dAddress || d?.mainDelivery?.dAddress || "—",
        chicksDetails,
        chicksTotals,

        saleQty,
        dQty: dTotal,

        salesPerson: chick?.employeeName || "",
        salesPhone: chick?.employeePhone || "",

        driverName,
        driverPhone,
        helperName,
        helperPhone,
        outDriverName,
        outDriverPhone,
        role,
        dOrderId: d?.dOrderId ?? null,
      });
    });
  });

  return out;
};

export default function ChicksHatchSummaryReport() {
  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const isDark = useIsDark();

  // filters
  const [sectorId, setSectorId] = useState("");
  const [routeIds, setRouteIds] = useState([]);
  const [startDate, setStartDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));

  // data
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [touched, setTouched] = useState(false);
  const [expandedRouteKeys, setExpandedRouteKeys] = useState(() => new Set());

  const toggleRoute = useCallback((routeKey) => {
    setExpandedRouteKeys((current) => {
      const next = new Set(current);
      if (next.has(routeKey)) next.delete(routeKey);
      else next.add(routeKey);
      return next;
    });
  }, []);

  // options
  const [sectorOptions, setSectorOptions] = useState([sectorAllOption]);
  const [routeOptions, setRouteOptions] = useState([routeAllOption]);

  /* load dropdowns */
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const sRes = await sectorSvc.getSectorTypeFilterList();
        const sList = sRes?.data?.data ?? sRes?.data ?? sRes ?? [];
        const sOpts = (Array.isArray(sList) ? sList : [])
          .filter((s) => s && (s.id ?? s.value) !== undefined)
          .map((s) => ({
            value: String(s.id ?? s.value),
            label: String(s.name ?? s.label ?? s.title ?? s.text ?? "Sector"),
          }));
        const sectors = [sectorAllOption, ...sOpts];

        const rRes = await routeSvc.getRouteActiveList();
        const rList = rRes?.data?.data ?? rRes?.data ?? rRes ?? [];
        const rOpts = (Array.isArray(rList) ? rList : [])
          .filter((r) => r && (r.id ?? r.value) !== undefined)
          .map((r) => ({
            value: Number(r.id ?? r.value),
            label: String(r.name ?? r.label ?? r.title ?? r.text ?? "Route"),
          }));
        const routes = [routeAllOption, ...rOpts];

        if (!mounted) return;
        setSectorOptions(sectors);
        setRouteOptions(routes);
      } catch (e) {
        console.error("Dropdown load failed", e);
        if (!mounted) return;
        setSectorOptions([sectorAllOption]);
        setRouteOptions([routeAllOption]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  /* Route “All” logic */
  const handleRouteChange = (newVal) => {
    if (!newVal || newVal.length === 0) return setRouteIds([]);
    if (newVal.some((o) => o.value === ALL))
      return setRouteIds([routeAllOption]);
    setRouteIds(newVal.filter((o) => o.value !== ALL));
  };

  /* Search */
  // const handleSearch = useCallback(async () => {
  //   setTouched(true);
  //   setLoading(true);
  //   try {
  //     const sectorParam =
  //       !sectorId || sectorId === ALL ? ALL : Number(sectorId);
  //     const routeParam =
  //       routeIds.length === 0 || routeIds.some((r) => r.value === ALL)
  //         ? "__ALL__"
  //         : routeIds.map((r) => Number(r.value));
  //
  //     const { mergedData } = await deliverySvc.getAll({
  //       sectorId: sectorParam,
  //       routeId: routeParam,
  //       startDate,
  //       endDate,
  //       limit: 500,
  //       page: 1,
  //     });
  //
  //     console.log("mergedData", mergedData);
  //
  //     setRows(mapApiToRows(mergedData));
  //   } catch (e) {
  //     console.error(e);
  //     setRows([]);
  //   } finally {
  //     setLoading(false);
  //   }
  // }, [sectorId, routeIds, startDate, endDate]);

  const handleSearch = useCallback(async () => {
    setExpandedRouteKeys(new Set());
    setTouched(true);
    setLoading(true);

    try {
      const sectorParam =
        !sectorId || sectorId === ALL ? ALL : Number(sectorId);

      const routeParam =
        routeIds.length === 0 || routeIds.some((r) => r.value === ALL)
          ? "__ALL__"
          : routeIds.map((r) => Number(r.value));

      const { mergedData } = await deliverySvc.getAll({
        sectorId: sectorParam,
        routeId: routeParam,
        startDate,
        endDate,
        limit: 500,
        page: 1,
      });

      const filteredData = mergedData
        .map((sale) => {
          // filter deliveries
          const deliveries = sale.deliveries.filter(
            (d) => d.status !== "declined",
          );

          // filter main delivery
          const mainDelivery =
            sale.mainDelivery?.status !== "declined" ? sale.mainDelivery : null;

          // filter sub deliveries
          const subDeliveries = sale.subDeliveries.filter(
            (d) => d.status !== "declined",
          );

          // if nothing valid remains, skip this sale
          if (!mainDelivery && subDeliveries.length === 0) {
            return null;
          }

          return {
            ...sale,
            deliveries,
            mainDelivery,
            subDeliveries,
          };
        })
        .filter(Boolean); // remove null entries

      const mappedRows = mapApiToRows(filteredData);
      setRows(mappedRows);
      setExpandedRouteKeys(
        new Set(
          mappedRows.map(
            (row) => `${row.routeId || "NA"}::${row.routeName || "—"}`,
          ),
        ),
      );
    } catch (e) {
      console.error(e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [sectorId, routeIds, startDate, endDate]);

  const handleReset = useCallback(() => {
    setSectorId("");
    setRouteIds([]);
    // setStartDate("");
    // setEndDate("");
    setStartDate(today);
    setEndDate(today);
    setRows([]);
    setExpandedRouteKeys(new Set());
    setTouched(false);
  }, []);
  // --------------------------------------Auto Sidebar Collapsed--------------------------------------------
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  /* grouping: Sector -> Route -> rows */
  const grouped = useMemo(() => {
    const bySector = new Map();
    rows.forEach((r) => {
      const sKey = `${r.sectorId || "NA"}::${r.sectorName || "—"}`;
      if (!bySector.has(sKey)) bySector.set(sKey, new Map());
      const byRoute = bySector.get(sKey);

      const rtKey = `${r.routeId || "NA"}::${r.routeName || "—"}`;
      if (!byRoute.has(rtKey)) byRoute.set(rtKey, []);
      byRoute.get(rtKey).push(r);
    });
    return bySector;
  }, [rows]);

  // Route filter?
  const isRouteFiltered = useMemo(
    () => routeIds.length > 0 && !routeIds.some((r) => r.value === ALL),
    [routeIds],
  );

  /* top summary: route-wise OR sector-wise + date(s) */
  const topSummary = useMemo(() => {
    const bucket = new Map();
    rows.forEach((r) => {
      const key = isRouteFiltered ? r.routeName || "—" : r.sectorName || "—";
      const v = bucket.get(key) || { sale: 0, dlv: 0 };
      v.sale += toNum(r.saleQty);
      v.dlv += toNum(r.saleQty);
      bucket.set(key, v);
    });

    const list = Array.from(bucket.entries()).map(([name, v]) => ({
      name,
      sale: v.sale,
      dlv: v.dlv,
    }));

    const totals = list.reduce(
      (a, b) => ({ sale: a.sale + b.sale, dlv: a.dlv + b.dlv }),
      { sale: 0, dlv: 0 },
    );

    const dates = Array.from(
      new Set(rows.map((r) => r.invoiceDate).filter(Boolean)),
    ).sort();

    const title = isRouteFiltered
      ? "Summary (Route-wise)"
      : "Summary (Hatchery-wise)";

    return { list, totals, dates, title };
  }, [rows, isRouteFiltered]);

  const selectedSectorOpt =
    sectorOptions.find((o) => String(o.value) === String(sectorId)) || null;

  console.log("grouped", grouped);
  return (
    <ReportTrackingProvider rows={rows}>
      <div className={clsx("space-y-4", "text-slate-900 dark:text-slate-100")}>
        {/* Filters */}
        <div
          className={clsx(
            "overflow-hidden rounded-2xl border shadow-sm",
            "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900",
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
                Hatch Delivery Filters
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Select a hatchery, route and date range to view the report.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-end gap-4 p-4 sm:grid-cols-2 xl:grid-cols-12">
            {/* Hatchery */}
            <div className="flex flex-col gap-1.5 xl:col-span-3">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Hatchery
              </label>
              <Select
                classNamePrefix="select"
                className="react-select"
                styles={selectStyles(isDark)}
                value={selectedSectorOpt}
                onChange={(opt) => setSectorId(opt?.value ?? "")}
                options={sectorOptions}
                isSearchable
                isClearable
                placeholder="Hatchery"
                menuPortalTarget={document.body}
                menuPosition="fixed"
              />
            </div>

            {/* Route */}
            <div className="flex flex-col gap-1.5 xl:col-span-3">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Route
              </label>
              <Select
                classNamePrefix="select"
                className="react-select"
                styles={selectStyles(isDark)}
                value={routeIds}
                onChange={handleRouteChange}
                options={routeOptions}
                isSearchable
                isMulti
                placeholder="Select route(s)"
                noOptionsMessage={() => "No options"}
                isOptionDisabled={(opt) =>
                  routeIds.some((s) => s.value === ALL) && opt.value !== ALL
                }
                menuPortalTarget={document.body}
                menuPosition="fixed"
              />
            </div>

            {/* Start */}
            <div className="flex flex-col gap-1.5 xl:col-span-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={clsx(
                  "h-9 w-full rounded-lg border px-3 text-sm transition",
                  "bg-white dark:bg-slate-900",
                  "border-slate-300 dark:border-slate-700",
                  "focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20",
                )}
              />
            </div>

            {/* End */}
            <div className="flex flex-col gap-1.5 xl:col-span-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={clsx(
                  "h-9 w-full rounded-lg border px-3 text-sm transition",
                  "bg-white dark:bg-slate-900",
                  "border-slate-300 dark:border-slate-700",
                  "focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20",
                )}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 sm:col-span-2 xl:col-span-2">
              <button
                type="button"
                onClick={handleSearch}
                disabled={loading}
                className={clsx(
                  "h-9 flex-1 rounded-lg px-4 text-sm font-semibold text-white",
                  "bg-gradient-to-r from-indigo-500 to-indigo-700 hover:from-indigo-600 hover:to-indigo-800",
                  "dark:from-indigo-400 dark:to-indigo-600 dark:hover:from-indigo-500 dark:hover:to-indigo-700",
                  "shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus:ring-offset-slate-900",
                )}
              >
                {loading ? "Searching…" : "Search"}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className={clsx(
                  "h-9 flex-1 rounded-lg border px-4 text-sm font-semibold transition",
                  "border-slate-300 bg-white text-slate-700 hover:bg-slate-100",
                  "focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2",
                  "dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus:ring-offset-slate-900",
                )}
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Print button (kept same design) */}
        <div className="my-2 flex justify-end">
          {/* <Link
          to="/_print/chicks-hatch-summery-report-print"
          state={{
            filters: {
              sectorId,
              routeIds: routeIds.map((r) => r.value),
              startDate,
              endDate,
            },
            rows,
          }}
        > */}
          <Link
            to="/_print/chicks-hatch-summery-report-print"
            state={{
              filters: {
                sectorId,
                routeIds: routeIds.map((r) => r.value),
                startDate,
                endDate,
              },
            }}
          >
            <Button
              text="Print Hatch Delivery Report"
              icon="heroicons:printer"
              className="btn-sm bg-success-500"
              textColor="text-black"
            />
          </Link>
        </div>

        {/* Results */}
        <div
          className={clsx(
            "rounded-xl border shadow-sm",
            "bg-white dark:bg-slate-900",
            "border-slate-200 dark:border-slate-800",
          )}
        >
          {!touched ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Use the filters above and click <b>Search</b> to load data.
            </div>
          ) : loading ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading…
            </div>
          ) : rows.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No data found for the selected filters.
            </div>
          ) : (
            <div className="space-y-10 p-4">
              {/* ===== TOP SUMMARY ===== */}
              <div className="rounded-xl border bg-slate-50/60 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800/40">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="font-semibold">{topSummary.title}</div>
                  <div className="">
                    {topSummary.dates.length === 1
                      ? `Invoice Date: ${topSummary.dates[0]}`
                      : `Invoice Dates: ${topSummary.dates[0]} – ${
                          topSummary.dates[topSummary.dates.length - 1]
                        }`}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {topSummary.list.map((h) => (
                    <div
                      key={h.name}
                      className="rounded-lg border bg-white px-3 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900"
                    >
                      <div className="font-medium">{h.name}</div>
                      <div className="mt-1 flex gap-6">
                        <span>Sale: {h.sale}</span>
                        <span>Delivery: {h.dlv}</span>
                      </div>
                    </div>
                  ))}
                  <div className="rounded-lg border bg-indigo-50 px-3 py-2 text-sm shadow-sm dark:border-slate-700 dark:bg-indigo-900/20">
                    <div className="font-semibold">Grand Total</div>
                    <div className="mt-1 flex gap-6">
                      <span>Sale: {topSummary.totals.sale}</span>
                      <span>Delivery: {topSummary.totals.dlv}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ===== SECTOR -> ROUTE CARDS ===== */}
              {Array.from(grouped.entries()).map(([sKey, byRoute]) => {
                const [, sName] = sKey.split("::");

                // sector totals
                const sTotals = Array.from(byRoute.values()).reduce(
                  (acc, list) => {
                    acc.sale += list.reduce((a, b) => a + toNum(b.saleQty), 0);
                    acc.dlv += list.reduce((a, b) => a + toNum(b.saleQty), 0);
                    return acc;
                  },
                  { sale: 0, dlv: 0 },
                );

                return (
                  <div key={sKey} className="space-y-0">
                    {/* Sector header */}
                    <div className="text-md flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 font-semibold shadow-sm dark:border-slate-700 dark:bg-slate-800">
                      <div>{sName}</div>
                      <div className="flex gap-6 text-sm">
                        <span>সর্বমোট বিক্রয়: {sTotals.sale}</span>
                        <span>সর্বমোট ডেলিভারি: {sTotals.dlv}</span>
                      </div>
                    </div>

                    {/* Route cards */}
                    <div className="space-y-8">
                      {Array.from(byRoute.entries())
                        .sort(([aKey], [bKey]) => {
                          const aRouteId = Number(aKey.split("::")[0]);
                          const bRouteId = Number(bKey.split("::")[0]);

                          if (
                            Number.isFinite(aRouteId) &&
                            Number.isFinite(bRouteId)
                          ) {
                            return aRouteId - bRouteId;
                          }

                          return aKey.localeCompare(bKey);
                        })
                        .map(([rKey, list]) => {
                          const [, rName] = rKey.split("::");
                          const rSale = list.reduce(
                            (a, b) => a + toNum(b.saleQty),
                            0,
                          );
                          const rDelv = list.reduce(
                            (a, b) => a + toNum(b.dQty),
                            0,
                          );

                          // driver/helper
                          const first = list[0] || {};
                          const driverName = first.driverName || "";
                          const driverPhone = first.driverPhone || "";
                          const helperName = first.helperName || "";
                          const helperPhone = first.helperPhone || "";
                          const outDriverName = first.outDriverName || "";
                          const outDriverPhone = first.outDriverPhone || "";
                          const vehicleNo = first.vehicleNo || "";

                          const notes = [
                            ...new Set(
                              list
                                .map((r) => (r.note ? r.note : null))
                                .filter(Boolean),
                            ),
                          ];

                          console.log("notes", notes);
                          console.log("list", list);

                          return (
                            <div
                              key={rKey}
                              className="rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
                            >
                              {/* Header: Route + driver + helper (+ phones) */}
                              <div className="text-md flex justify-between gap-4 border-b border-slate-200 bg-slate-100 px-1 py-1 font-semibold dark:border-slate-700 dark:bg-slate-900/40">
                                <button
                                  type="button"
                                  onClick={() => toggleRoute(rKey)}
                                  aria-expanded={expandedRouteKeys.has(rKey)}
                                  aria-label={`${
                                    expandedRouteKeys.has(rKey)
                                      ? "Collapse"
                                      : "Expand"
                                  } ${rName} table`}
                                  title={
                                    expandedRouteKeys.has(rKey)
                                      ? "Collapse table"
                                      : "Expand table"
                                  }
                                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                  <svg
                                    viewBox="0 0 20 20"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    className={clsx(
                                      "h-5 w-5 transition-transform duration-200",
                                      !expandedRouteKeys.has(rKey) &&
                                        "-rotate-90",
                                    )}
                                    aria-hidden="true"
                                  >
                                    <path
                                      d="m5 7.5 5 5 5-5"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                </button>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                  <span>রোড: {rName}</span>
                                  {driverName && (
                                    <span>
                                      ড্রাইভার: {driverName}
                                      {driverPhone ? ` — ${driverPhone}` : ""}
                                    </span>
                                  )}
                                  {(outDriverName || outDriverPhone) && (
                                    <span>
                                      আউটসাইড ড্রাইভার: {outDriverName}
                                      {outDriverPhone
                                        ? ` — ${outDriverPhone}`
                                        : ""}
                                    </span>
                                  )}
                                  {helperName && (
                                    <span>
                                      হেল্পার: {helperName}
                                      {helperPhone ? ` — ${helperPhone}` : ""}
                                    </span>
                                  )}
                                  {vehicleNo && (
                                    <>
                                      <span>গাড়ি: {vehicleNo}</span>
                                      <ReportVehicleLocation
                                        vehicleNo={vehicleNo}
                                      />
                                    </>
                                  )}
                                </div>
                                <div className="ml-auto flex flex-wrap items-center justify-end gap-3 text-sm">
                                  <span className="rounded bg-emerald-100 px-2 py-1 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                                    সর্বমোট বিক্রয়: {rSale}
                                  </span>
                                  <span className="rounded bg-sky-100 px-2 py-1 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200">
                                    সর্বমোট ডেলিভারি: {rDelv}
                                  </span>
                                  <span className="rounded bg-violet-100 px-2 py-1 text-violet-800 dark:bg-violet-900/40 dark:text-violet-200">
                                    মোট আইটেম: {list.length}
                                  </span>
                                  <div className="flex flex-wrap gap-2">
                                    N:{" "}
                                    {notes.map((note, i) => (
                                      <span
                                        key={i}
                                        className="rounded bg-yellow-100 px-2 py-1 text-xs text-yellow-800"
                                      >
                                        [{note}]
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              {/* Table */}
                              {expandedRouteKeys.has(rKey) && (
                                <div className="overflow-x-auto">
                                  <table className="w-full table-fixed border-collapse">
                                    <colgroup>
                                      <col style={{ width: `${COLS.sn}%` }} />
                                      <col
                                        style={{ width: `${COLS.dealer}%` }}
                                      />
                                      <col
                                        style={{ width: `${COLS.address}%` }}
                                      />
                                      <col
                                        style={{ width: `${COLS.chicks}%` }}
                                      />
                                      <col style={{ width: `${COLS.sale}%` }} />
                                      <col
                                        style={{ width: `${COLS.delivery}%` }}
                                      />
                                      <col
                                        style={{
                                          width: `${COLS.salesPerson}%`,
                                        }}
                                      />
                                    </colgroup>

                                    {/* HEAD ROW NOW CENTERED */}
                                    <thead className="bg-primary-400 dark:bg-primary-500">
                                      <tr className="text-center text-sm">
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          নং
                                        </th>
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          ডিলার
                                        </th>
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          ডেলিভারি ঠিকানা
                                        </th>
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          বাচ্চার বিবরণ
                                        </th>
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          বিক্রয়
                                        </th>
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          ডেলিভারি
                                        </th>
                                        <th className="border p-2 text-center dark:border-slate-700">
                                          বিক্রয়কর্মী
                                        </th>
                                      </tr>
                                    </thead>

                                    <tbody className="text-center text-sm">
                                      {list
                                        ?.slice() // create a shallow copy (to avoid mutating state)
                                        .sort(
                                          (a, b) =>
                                            (a.dOrderId ?? 0) -
                                            (b.dOrderId ?? 0),
                                        )
                                        .map((row, idx) => {
                                          return (
                                            <tr
                                              key={`${rKey}-${idx}`}
                                              className="align-top hover:bg-slate-50 dark:hover:bg-slate-800/60"
                                            >
                                              {/* SN */}
                                              <td className="border px-2 py-3 dark:border-slate-700">
                                                {row.dOrderId ?? idx + 1}
                                              </td>

                                              <td className="whitespace-normal break-words border px-1 py-1 dark:border-slate-700">
                                                <div className="flex items-start justify-between gap-2">
                                                  <div>
                                                    <div>{row.dealerName}</div>
                                                    {row.dealerPhone && (
                                                      <div className="text-xs opacity-80">
                                                        {row.dealerPhone}
                                                      </div>
                                                    )}
                                                  </div>
                                                  <span
                                                    title={
                                                      row.role === "m"
                                                        ? "Main Delivery"
                                                        : "Sub Delivery"
                                                    }
                                                    className={clsx(
                                                      "inline-flex h-5 min-w-[22px] items-center justify-center rounded-md px-1 text-xs font-bold",
                                                      row.role === "m"
                                                        ? "bg-emerald-100 text-emerald-700"
                                                        : "bg-amber-100 text-amber-700",
                                                    )}
                                                  >
                                                    {row.role}
                                                  </span>
                                                </div>
                                              </td>

                                              <td className="whitespace-normal break-words border px-2 py-3 dark:border-slate-700">
                                                {row.dAddress}
                                              </td>

                                              <td className="whitespace-normal break-words border px-2 py-3 text-left dark:border-slate-700">
                                                {Array.isArray(
                                                  row.chicksDetails,
                                                )
                                                  ? row.chicksDetails.map(
                                                      (line, i) => (
                                                        <div key={i}>
                                                          {line}
                                                        </div>
                                                      ),
                                                    )
                                                  : row.chicksDetails}

                                                {Array.isArray(
                                                  row.chicksTotals,
                                                ) &&
                                                  row.chicksTotals.length >
                                                    0 && (
                                                    <div className="mt-3 border-t-2 border-slate-300 pt-2">
                                                      <div className="mb-1 text-center text-[11px] font-semibold">
                                                        — Total —
                                                      </div>
                                                      {row.chicksTotals.map(
                                                        (t, i) => (
                                                          <div
                                                            key={i}
                                                            className="text-center text-xs"
                                                          >
                                                            {t}
                                                          </div>
                                                        ),
                                                      )}
                                                    </div>
                                                  )}
                                              </td>

                                              <td className="border px-2 py-3 dark:border-slate-700">
                                                {row.saleQty}
                                              </td>
                                              <td className="border px-2 py-3 dark:border-slate-700">
                                                {row.dQty}
                                              </td>
                                              <td className="whitespace-normal break-words border px-2 py-3 dark:border-slate-700">
                                                {row.salesPerson}
                                                {row.salesPhone
                                                  ? ` — ${row.salesPhone}`
                                                  : ""}
                                              </td>
                                            </tr>
                                          );
                                        })}

                                      {/* totals row at the BOTTOM */}
                                      <tr className="bg-slate-50 font-semibold dark:bg-slate-800/60">
                                        <td
                                          className="border p-2 text-right dark:border-slate-700"
                                          colSpan={4}
                                        >
                                          সর্বমোট
                                        </td>
                                        <td className="border p-2 dark:border-slate-700">
                                          {rSale}
                                        </td>
                                        <td className="border p-2 dark:border-slate-700">
                                          {rDelv}
                                        </td>
                                        <td className="border p-2 dark:border-slate-700"></td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ReportTrackingProvider>
  );
}
