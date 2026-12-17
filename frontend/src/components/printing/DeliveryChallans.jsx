import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import "flatpickr/dist/themes/material_blue.css";

import Button from "@/components/ui/Button.jsx";
import ChicksDeliveryService from "@/services/ChicksDeliveryService.js";
import DealerService from "@/services/DealerService.js";
import RouteService from "@/services/RouteService.js";
import ProductService from "@/services/ProductService.js";
import SectorService, { sectorLabel } from "@/services/SectorService.js";
import ChicksSaleService from "@/services/ChicksSaleService.js";

import MainPrint from "@/pages/distributions/newPrintForSimple/MainPrint.jsx";

const STATUS_OPTIONS = [
  { label: "Pending", value: "pending" },
  { label: "Delivered", value: "delivered" },
  { label: "Approved", value: "approved" },
  { label: "Declined", value: "declined" },
];

export default function DeliveryChallans() {
  // filters
  const [sale, setSale] = useState(null);
  const [sector, setSector] = useState(null);
  const [dealer, setDealer] = useState(null);
  const [route, setRoute] = useState(null);
  const [product, setProduct] = useState(null);
  const [saleId, setSaleId] = useState("");
  const [dateRange, setDateRange] = useState([null, null]);
  const [status, setStatus] = useState(null);

  // options
  const [sectorOptions, setSectorOptions] = useState([]);
  const [saleOptions, setSaleOptions] = useState([]);
  const [dealerOptions, setDealerOptions] = useState([]);
  const [routeOptions, setRouteOptions] = useState([]);
  const [productOptions, setProductOptions] = useState([]);
  const [landscape, setLandscape] = useState(false);

  // results
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [showPDF, setShowPDF] = useState(false);

  // dropdowns
  useEffect(() => {
    (async () => {
      try {
        const [saleData, sectorTypeData, dealData, rdData, proData] =
          await Promise.all([
            new ChicksSaleService().getChicksOrderList(),
            new SectorService().getSectorTypeFilterList(),
            new DealerService().getFeedDealList(),
            new RouteService().getRouteActiveList(),
            new ProductService().getApproveChicksAllProducts(),
          ]);
        // map sale list to {label, value}
        setSaleOptions(
          (saleData || []).map((s) => ({
            // try common fields; fallbacks included
            label: s?.chicksId || s?.saleId || `Sale #${s?.id ?? ""}`.trim(),
            value: s?.id ?? s?.saleId ?? s,
          })),
        );

        // sector from getSectorTypeFilterList
        setSectorOptions(
          (sectorTypeData || []).map((s) => ({
            label: sectorLabel(s, String(s?.id ?? "")),
            value: s?.id ?? s?.sectorId ?? s,
          })),
        );
        setDealerOptions(
          (dealData || []).map((del) => ({
            label: `${del?.tradeName} (${del?.dealerCode})`,
            value: del?.id,
          })),
        );
        setRouteOptions(
          (rdData || []).map((r) => ({ label: r?.name, value: r?.id })),
        );
        setProductOptions(
          (proData || []).map((p) => ({
            label: p?.productName,
            value: p?.id,
            sizeOrWeight: p?.sizeOrWeight,
          })),
        );
      } catch (e) {
        // fallback: keep whatever loaded
      }
    })();
  }, []);

  // client-side STATUS filter (fallback if backend ignores)
  // const statusFiltered = useMemo(() => {
  //   if (!status?.value) return groups;
  //   const sv = String(status.value).toLowerCase();
  //   return (groups || []).filter((g) => {
  //     const all = [
  //       g?.mainDelivery,
  //       ...(Array.isArray(g?.subDeliveries) ? g.subDeliveries : []),
  //       ...(Array.isArray(g?.deliveries) ? g.deliveries : []),
  //     ].filter(Boolean);
  //     return all.some((d) => String(d?.status || "").toLowerCase() === sv);
  //   });
  // }, [groups, status]);

  const statusFiltered = useMemo(() => {
    // 🚫 If user selects "declined", show NOTHING
    if (status?.value === "declined") {
      return [];
    }

    return (groups || []).filter((g) => {
      const all = [
        g?.mainDelivery,
        ...(Array.isArray(g?.subDeliveries) ? g.subDeliveries : []),
        ...(Array.isArray(g?.deliveries) ? g.deliveries : []),
      ].filter(Boolean);

      // ❌ Always remove declined deliveries
      const nonDeclined = all.filter(
        (d) => String(d?.status || "").toLowerCase() !== "declined",
      );

      // ✅ If no status selected → show non-declined
      if (!status?.value) {
        return nonDeclined.length > 0;
      }

      // ✅ If status selected (pending / approved / delivered)
      return nonDeclined.some(
        (d) => String(d?.status || "").toLowerCase() === status.value,
      );
    });
  }, [groups, status]);

  // then sector filter on top
  const sectorFiltered = useMemo(() => {
    if (!sector?.value) return statusFiltered;
    const sid = String(sector.value);
    return (statusFiltered || []).filter((g) => {
      const mainSec = g?.mainDelivery?.sector?.id;
      if (mainSec != null && String(mainSec) === sid) return true;
      const all = [
        g?.mainDelivery,
        ...(Array.isArray(g?.subDeliveries) ? g.subDeliveries : []),
        ...(Array.isArray(g?.deliveries) ? g.deliveries : []),
      ].filter(Boolean);
      return all.some(
        (d) => d?.sector?.id != null && String(d.sector.id) === sid,
      );
    });
  }, [statusFiltered, sector]);

  // derive sectors if results came but options empty
  useEffect(() => {
    if (sectorOptions.length || !groups?.length) return;
    const uniq = new Map();
    groups.forEach((g) => {
      const all = [
        g?.mainDelivery,
        ...(Array.isArray(g?.subDeliveries) ? g.subDeliveries : []),
      ].filter(Boolean);
      all.forEach((d) => {
        const id = d?.sector?.id;
        const name = d?.sector?.name;
        if (id && name && !uniq.has(id))
          uniq.set(id, { label: sectorLabel(d?.sector, name), value: id });
      });
    });
    if (uniq.size) setSectorOptions(Array.from(uniq.values()));
  }, [groups, sectorOptions.length]);

  const resetFilters = () => {
    setSector(null);
    setDealer(null);
    setRoute(null);
    setProduct(null);
    setSale(null);
    setDateRange([null, null]);
    setStatus(null);
    setGroups([]);
    setHasSearched(false);
    setShowPDF(false);
  };

  const search = async () => {
    setLoading(true);
    setHasSearched(true);
    try {
      const [start, end] = dateRange;
      const query = {
        dealerId: dealer?.value || "",
        saleId: sale?.value || "",
        pId: product?.value || "",
        routeId: route?.value || "",
        startDate: start ? dayjs(start).format("YYYY-MM-DD") : "",
        endDate: end ? dayjs(end).format("YYYY-MM-DD") : "",
        status: status?.value || "",
        limit: 100,
      };
      const res = await new ChicksDeliveryService().getAll(query);
      setGroups(res?.mergedData || res?.data || []); // support both shapes
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  console.log(sectorFiltered);

  return (
    <div className="w-full">
      {/* Filters */}
      <div className="rounded-md border border-blue-600 bg-gray-200 p-4 shadow-md shadow-gray-400 dark:bg-slate-800 dark:shadow-gray-700">
        <div class="mb-4 grid grid-cols-1 gap-2 md:grid-cols-5 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm">Sale ID</label>
            <ReactSelect
              classNamePrefix="select"
              options={saleOptions}
              value={sale}
              onChange={setSale}
              isClearable
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Sector</label>
            <ReactSelect
              classNamePrefix="select"
              options={sectorOptions}
              value={sector}
              onChange={setSector}
              isClearable
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Dealer</label>
            <ReactSelect
              classNamePrefix="select"
              options={dealerOptions}
              value={dealer}
              onChange={setDealer}
              isClearable
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Route</label>
            <ReactSelect
              classNamePrefix="select"
              options={routeOptions}
              value={route}
              onChange={setRoute}
              isClearable
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Product</label>
            <ReactSelect
              classNamePrefix="select"
              options={productOptions}
              value={product}
              onChange={setProduct}
              isClearable
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Status</label>
            <ReactSelect
              classNamePrefix="select"
              options={STATUS_OPTIONS}
              value={status}
              onChange={setStatus}
              isClearable
            />
          </div>
          <div>
            <label className="mb-1 block text-sm">Invoice Date</label>
            <Flatpickr
              value={dateRange}
              options={{ mode: "range", dateFormat: "Y-m-d" }}
              placeholder="YYYY-MM-DD"
              className="flatpickr-input w-full rounded border px-2 py-1.5 hover:border-gray-400 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-300"
              onChange={(dates) => {
                if (!dates?.length) return setDateRange([null, null]);
                if (dates.length === 1) return setDateRange([dates[0], null]);
                setDateRange([dates[0], dates[1]]);
              }}
            />
          </div>
        </div>
        <div className="flex items-end gap-2">
          <Button
            onClick={search}
            isLoading={loading}
            disabled={loading}
            className="btn-sm bg-indigo-600 text-white"
          >
            Search
          </Button>
          <Button
            onClick={resetFilters}
            className="btn-sm bg-purple-800 text-white"
          >
            Reset
          </Button>
        </div>
        <p className="text-center font-bold text-red-700">
          *প্রতিবার প্রিন্ট করার পূর্বে ব্রাউজার রিলোড করা এবং সার্চ করে প্রিন্ট
          করা আবশ্যক*
        </p>
      </div>

      {/* Results */}
      <div className="mt-2 p-4">
        {!hasSearched ? (
          <div className="p-4 text-center text-sm">
            Use the filters above and hit <b>Search</b> to load challans.
          </div>
        ) : loading ? (
          <div className="p-4 text-center text-sm">Loading…</div>
        ) : (sectorFiltered || []).length === 0 ? (
          <div className="p-4 text-center text-sm">
            No data found for your filters.
          </div>
        ) : sectorFiltered.length > 0 ? (
          <MainPrint
            data={sectorFiltered}
            selectedSector={sector}
            poweredBy="চালান"
            landscape={landscape}
            setLandscape={setLandscape}
          />
        ) : (
          <div className="p-4 text-center text-sm">
            Click "View Delivery Challan PDF" to see the generated challan.
          </div>
        )}
      </div>
    </div>
  );
}
