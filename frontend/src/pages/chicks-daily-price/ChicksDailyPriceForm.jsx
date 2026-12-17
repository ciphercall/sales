import React, { useEffect, useState } from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import Button from "@/components/ui/Button";
import { handleSidebarCollapsed } from "@/store/layout";

// Services
import ProductService from "@/services/ProductService";
import ChicksZoneService from "@/services/ChicksZoneService";
import ChicksDailyPriceService from "@/services/ChicksDailyPriceService";

export default function ChicksDailyPriceForm() {
  const [products, setProducts] = useState([]);
  const [zones, setZones] = useState([]);
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [priceData, setPriceData] = useState({});
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  // ---------- helpers ----------
  const normalizeNumber = (v) => {
    if (v === "" || v === null || v === undefined) return "";
    const n = Number(v);
    return Number.isFinite(n) ? String(n.toFixed(2)) : "";
  };

  const getBasePrice = (p) =>
    p?.basePrice ??
    p?.base_price ??
    p?.product?.basePrice ??
    p?.product?.base_price ??
    "";

  // init state: pCost = products.basePrice
  const initializePriceData = (productList, zoneList) => {
    const initial = {};
    productList.forEach((p) => {
      const bp = normalizeNumber(getBasePrice(p));
      zoneList.forEach((z) => {
        initial[`${p.id}_${z.id}`] = {
          pCost: bp,
          mrp: "",
          salePrice: "",
        };
      });
    });
    return initial;
  };

  const fetchLatestPrices = async () => {
    try {
      return await new ChicksDailyPriceService().getLatestPrices();
    } catch (e) {
      console.error("Failed to fetch latest prices:", e);
      return [];
    }
  };

  // load data
  useEffect(() => {
    (async () => {
      try {
        const [productData, zoneData, latest] = await Promise.all([
          new ProductService().getApproveChicksAllProducts(),
          new ChicksZoneService().getAll(),
          fetchLatestPrices(),
        ]);

        setProducts(productData || []);
        setZones(zoneData || []);

        // 1) prefill pCost from basePrice
        const init = initializePriceData(productData || [], zoneData || []);

        // 2) override ONLY mrp/salePrice from latest
        (latest || []).forEach((e) => {
          const key = `${e?.pId}_${e?.cZoneId}`;
          if (!key) return;
          init[key] = {
            pCost: init[key]?.pCost ?? "",
            mrp: normalizeNumber(e?.mrp),
            salePrice: normalizeNumber(e?.salePrice),
          };
        });

        setPriceData(init);
      } catch (err) {
        console.error(err);
        toast.error("Failed to fetch data");
      }
    })();
  }, []);

  const handleInputChange = (productId, zoneId, field, value) => {
    const key = `${productId}_${zoneId}`;
    setPriceData((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [field]: value },
    }));
  };

  // per-column bulk fill: pCost/mrp/salePrice
  const bulkFillField = (productId, field, value) => {
    if (!["pCost", "mrp", "salePrice"].includes(field)) return;

    setPriceData((prev) => {
      const next = { ...prev };
      zones.forEach((z) => {
        const key = `${productId}_${z.id}`;
        const cur = next[key] || { pCost: "", mrp: "", salePrice: "" };
        next[key] = { ...cur, [field]: value };
      });
      return next;
    });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = { date, prices: [] };

      products.forEach((p) => {
        zones.forEach((z) => {
          const key = `${p.id}_${z.id}`;
          const row = priceData[key];
          if (
            row &&
            (row.pCost !== "" || row.mrp !== "" || row.salePrice !== "")
          ) {
            payload.prices.push({
              productId: p.id,
              productName: p.productName,
              subCategoryName: p.subCategoryName,
              childCategoryName: p.childCategoryName,
              categoryId: p.categoryId,
              subCategoryId: p.subCategoryId,
              childCategoryId: p.childCategoryId,
              zoneId: z.id,
              zoneName: z.zoneName,
              pCost: row.pCost,
              mrp: row.mrp,
              salePrice: row.salePrice,
            });
          }
        });
      });

      await new ChicksDailyPriceService().create(payload);
      toast.success("Chicks Daily Price saved successfully!");
      navigate("/chicks-daily-prices");

      // reset with basePrice again
      setPriceData(initializePriceData(products, zones));
    } catch (e) {
      console.error(e);
      toast.error("Failed to save data");
    } finally {
      setLoading(false);
    }
  };

  // optional: collapse sidebar while on this page
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // common inputs
  const ROW_INPUT =
    "form-input h-9 w-full rounded border border-gray-300 bg-transparent px-2 py-1 focus:border-blue-500 focus:outline-none focus:ring-0";
  const HEADER_INPUT =
    "form-input h-9 w-24 rounded border border-gray-300 bg-transparent px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-0";

  return (
    <div className="space-y-6 p-6">
      <div className="my-2 flex justify-end gap-4">
        <Link to="/chicks-daily-prices">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-primary-700">
          Chicks Daily Price
        </h2>
        <div className="flex items-center gap-2">
          <label className="font-medium">Date:</label>
          <input
            type="date"
            className="form-input rounded-lg border border-gray-300 bg-transparent px-3 py-2 focus:outline-none"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {/* Cards: 2 per row */}
      <div className="grid gap-4 md:grid-cols-2">
        {products.map((product) => (
          <div
            key={product.id}
            className="space-y-4 rounded-xl border border-gray-300 p-4 shadow-md"
          >
            {/* Title row */}
            <div className="grid items-center gap-2 md:grid-cols-3">
              <div className="text-md font-bold text-primary-700">
                {product.productName}
              </div>
              <div className="text-center text-sm font-bold">
                S C:{" "}
                <span className="font-medium">
                  {product.subCategoryName || "N/A"}
                </span>
              </div>
              <div className="text-right text-sm font-bold">
                Ch C:{" "}
                <span className="font-medium">
                  {product.childCategoryName || "N/A"}
                </span>
              </div>
            </div>

            {/* Column headers */}
            <div className="rounded-lg border border-primary-500/30 bg-primary-500/10 px-3 py-3 dark:border-primary-400/30 dark:bg-primary-400/10">
              <div className="grid grid-cols-[1.6fr_1fr_1fr_1fr] items-end gap-3">
                <div className="text-md font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                  Zone Name
                </div>

                {/* P COST with 'set all' */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    P Cost
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="set all"
                    title="Type once to fill P Cost for every zone of this product"
                    className="form-input h-9 w-24 rounded-md border border-primary-500/30 bg-white/80 px-2 py-1 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-primary-400/30 dark:bg-slate-800/70"
                    onChange={(e) =>
                      bulkFillField(product.id, "pCost", e.target.value)
                    }
                  />
                  <span className="text-[11px] leading-tight text-primary-700 dark:text-success-500">
                    <strong>Set value all zones</strong>
                  </span>
                </div>

                {/* MRP with 'set all' */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    MRP
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="set all"
                    title="Type once to fill MRP for every zone of this product"
                    className="form-input h-9 w-24 rounded-md border border-primary-500/30 bg-white/80 px-2 py-1 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-primary-400/30 dark:bg-slate-800/70"
                    onChange={(e) =>
                      bulkFillField(product.id, "mrp", e.target.value)
                    }
                  />
                  <span className="text-[11px] leading-tight text-primary-700 dark:text-success-500">
                    <strong>Set value all zones</strong>
                  </span>
                </div>

                {/* SALE PRICE with 'set all' */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                    Sale Price
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="set all"
                    title="Type once to fill Sale Price for every zone of this product"
                    className="form-input h-9 w-24 rounded-md border border-primary-500/30 bg-white/80 px-2 py-1 text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-primary-400/30 dark:bg-slate-800/70"
                    onChange={(e) =>
                      bulkFillField(product.id, "salePrice", e.target.value)
                    }
                  />
                  <span className="text-[11px] leading-tight text-primary-700 dark:text-success-500">
                    <strong>Set value all zones</strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Rows */}
            {zones.map((zone) => {
              const key = `${product.id}_${zone.id}`;
              return (
                <div
                  key={zone.id}
                  className="grid grid-cols-[1.6fr_1fr_1fr_1fr] items-center gap-3 border-t px-3 py-2 text-sm"
                >
                  <div className="truncate font-bold">{zone.zoneName}</div>

                  <div>
                    <input
                      type="number"
                      step="0.01"
                      className={ROW_INPUT}
                      placeholder="P Cost"
                      value={priceData[key]?.pCost ?? ""}
                      onChange={(e) =>
                        handleInputChange(
                          product.id,
                          zone.id,
                          "pCost",
                          e.target.value,
                        )
                      }
                    />
                  </div>

                  <div>
                    <input
                      type="number"
                      step="0.01"
                      className={ROW_INPUT}
                      placeholder="MRP"
                      value={priceData[key]?.mrp ?? ""}
                      onChange={(e) =>
                        handleInputChange(
                          product.id,
                          zone.id,
                          "mrp",
                          e.target.value,
                        )
                      }
                    />
                  </div>

                  <div>
                    <input
                      type="number"
                      step="0.01"
                      className={ROW_INPUT}
                      placeholder="Sale Price"
                      value={priceData[key]?.salePrice ?? ""}
                      onChange={(e) =>
                        handleInputChange(
                          product.id,
                          zone.id,
                          "salePrice",
                          e.target.value,
                        )
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Save */}
      <div className="flex justify-end">
        <button
          onClick={handleSubmit}
          disabled={loading}
          className={`rounded-lg px-6 py-2 font-medium text-white ${
            loading ? "bg-gray-400" : "bg-primary-600 hover:bg-primary-700"
          }`}
        >
          {loading ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
