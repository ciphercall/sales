import { registerCacheReset } from "@/helpers/cacheState";
import React, { useEffect, useState, useCallback } from "react";
import SlideInSidePanel from "@/components/ui/SlideInSidePanel.jsx";
import clsx from "clsx";
import { ArrowPathIcon } from "@heroicons/react/24/outline/index.js";

// Services
import ChicksStockService from "@/services/ChicksStockService.js";
import ChicksBookingService from "@/services/ChicksBookingService.js";
import ChicksSalesService from "@/services/ChicksSaleService.js";

// Service instances
const chicksStockService = new ChicksStockService();
const chicksBookingService = new ChicksBookingService();
const chicksSalesService = new ChicksSalesService();

// 🔹 Simple cache
let lastFetched = 0;
let cachedData = null;
let cacheGeneration = 0;
registerCacheReset(() => {
  cachedData = null;
  lastFetched = 0;
  cacheGeneration += 1;
});

export default function SidePanelAllStockInfo({ checkoutLoading }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [groupedData, setGroupedData] = useState({});

  // 🔹 Fetch all related data
  const fetchSalesData = useCallback(async (force = false) => {
    try {
      setLoading(true);

      const generation = cacheGeneration;
      const now = Date.now();
      if (!force && cachedData && now - lastFetched < 3 * 60 * 1000) {
        setGroupedData(cachedData);
        setLoading(false);
        return;
      }

      const stockData = await chicksStockService.getAll();
      const bookingData =
        await chicksBookingService.getChicksBookingShortSummary();
      const salesData = await chicksSalesService.getChicksSaleShortSummary();
      const allSales = await chicksSalesService.getAll();

      // ✅ Fix: Handle both .data and .mergedData
      const pendingSales = (
        allSales?.data ||
        allSales?.mergedData ||
        []
      ).filter((s) => s.status === "pending");

      // ✅ Create lookup by batchNo + productName
      const salesLookup = {};
      pendingSales.forEach((sale) => {
        (sale.chicks_details || []).forEach((d) => {
          const key = `${d.batchNo}_${d.product?.productName}`;
          if (!salesLookup[key]) salesLookup[key] = 0;
          salesLookup[key] += parseFloat(d.saleQty) || 0;
        });
      });

      const grouped = groupStockData(stockData || []);

      // 🔹 Merge bookings
      (bookingData?.sectorSummary?.data || []).forEach((sector) => {
        const sectorGroup = grouped[sector.sectorId];
        if (sectorGroup) {
          sectorGroup.sectorBooking = sector.totalQty;
          sectorGroup.sectorAvailable =
            (sectorGroup.sectorClosingBalance || 0) - (sector.totalQty || 0);

          (sector.productSummary?.data || []).forEach((prod) => {
            const product = sectorGroup.products[prod.productId];
            if (product) {
              product.productBooking = prod.totalQty;
              product.productAvailable =
                (product.productClosingBalance || 0) - (prod.totalQty || 0);
            }
          });
        }
      });

      // 🔹 Merge previous sales summary (sector/product totals)
      (Array.isArray(salesData?.sectorSummary?.data)
        ? salesData.sectorSummary.data
        : []
      ).forEach((sector) => {
        const sectorGroup = grouped[sector.sectorId];
        if (sectorGroup) {
          sectorGroup.sectorSalesPrev = sector.totalQty;

          (sector.productSummary?.data || []).forEach((prod) => {
            const product = sectorGroup.products[prod.pId];
            if (product) {
              product.productSalesPrev = prod.totalQty;
            }
          });
        }
      });

      // 🔹 Add pending (new) sales to batches and totals
      Object.values(grouped).forEach((sector) => {
        Object.values(sector.products).forEach((product) => {
          product.batches.forEach((batch) => {
            const key = `${batch.batchNo}_${product.productName}`;
            if (salesLookup[key]) {
              const existingSales = parseFloat(batch.salesQty || 0);
              const newSales = parseFloat(salesLookup[key] || 0);
              batch.salesQtyPrev = existingSales;
              batch.salesQtyNew = newSales;
              batch.salesQtyTotal = existingSales + newSales;
            }
          });

          // 🧩 Compute totals
          const totalPrev = parseFloat(product.productSalesPrev || 0);
          const totalNew = product.batches.reduce(
            (sum, b) => sum + (parseFloat(b.salesQtyNew) || 0),
            0,
          );
          // const totalAll = totalPrev + totalNew;
          const totalAll = totalNew;

          product.productSalesPrev = totalPrev;
          product.productSalesNew = totalNew;
          product.productSalesTotal = totalAll;

          // Update available
          product.productAvailable =
            (parseFloat(product.productClosingBalance) || 0) -
            ((parseFloat(product.productBooking) || 0) + totalAll);
        });

        // 🧩 Recalculate sector totals
        const totalSectorPrev = Object.values(sector.products).reduce(
          (sum, p) => sum + (parseFloat(p.productSalesPrev) || 0),
          0,
        );
        const totalSectorNew = Object.values(sector.products).reduce(
          (sum, p) => sum + (parseFloat(p.productSalesNew) || 0),
          0,
        );
        const totalSectorAll = totalSectorNew;

        sector.sectorSalesPrev = totalSectorPrev;
        sector.sectorSalesNew = totalSectorNew;
        sector.sectorSalesTotal = totalSectorAll;

        sector.sectorAvailable =
          (parseFloat(sector.sectorClosingBalance) || 0) -
          ((parseFloat(sector.sectorBooking) || 0) + totalSectorAll);
      });

      // ✅ Save to cache
      if (generation === cacheGeneration) {
        cachedData = grouped;
        lastFetched = now;
      }
      setGroupedData(grouped);
    } catch (error) {
      console.error("Failed to fetch stock data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // 🔹 Open side panel → fetch fresh data
  useEffect(() => {
    if (isOpen) {
      fetchSalesData(true);
    }
  }, [isOpen, fetchSalesData]);

  // 🔹 Group stock data by sector and product
  const groupStockData = (data) => {
    const grouped = {};
    (data || []).forEach((item) => {
      if (!grouped[item.sectorId]) {
        grouped[item.sectorId] = {
          sectorName: item.sectorName,
          sectorClosingBalance: item.sectorClosingBalance,
          products: {},
        };
      }
      if (!grouped[item.sectorId].products[item.productId]) {
        grouped[item.sectorId].products[item.productId] = {
          productName: item.productName,
          productClosingBalance: item.productClosingBalance,
          batches: [],
        };
      }
      grouped[item.sectorId].products[item.productId].batches.push({
        batchNo: item.batchNo,
        stockType: item.stockType,
        finalQty: item.finalQty,
        closingBalance: item.closingBalance,
        breedClosingBalance: item.breedClosingBalance,
      });
    });
    return grouped;
  };

  // 🔹 Manual refresh
  const handleRefresh = async () => {
    await fetchSalesData(true);
  };

  return (
    <SlideInSidePanel
      isOpen={isOpen}
      setIsOpen={setIsOpen}
      title="Stock Info"
      buttonClassName="top-3/4 -right-8"
    >
      <div className="bg-accent rounded-md p-4 pr-10 shadow">
        {/* Header */}
        <div className="flex w-2/3 justify-between">
          <h1 className="mb-4 text-2xl font-bold">All Stock Info</h1>
          <ArrowPathIcon
            onClick={handleRefresh}
            className={clsx(
              loading ? "animate-spin text-green-500" : "",
              "h-10 w-10 p-1 text-amber-600 hover:cursor-pointer",
            )}
          />
        </div>

        {/* Table / Stock Display */}
        {Object.keys(groupedData).length === 0 && !loading ? (
          <p>No stock data available</p>
        ) : (
          Object.entries(groupedData).map(([sectorId, sectorData]) => (
            <div key={sectorId} className="mb-8">
              {/* Sector summary */}
              <div className="flex items-end gap-4">
                <table className="w-full table-auto bg-neutral-100 text-xs font-bold text-gray-800 dark:bg-black-900 dark:text-gray-100">
                  <tbody>
                    <tr>
                      <td className="w-[30%] p-1.5">{sectorData.sectorName}</td>
                      <td className="w-[15%] p-1.5 font-semibold text-orange-500">
                        Stock:{" "}
                        {parseFloat(
                          sectorData.sectorClosingBalance,
                        ).toLocaleString()}
                      </td>
                      <td className="w-[15%] p-1.5 font-semibold text-orange-500">
                        Booking: {sectorData.sectorBooking || 0}
                      </td>
                      <td className="w-[25%] p-1.5 font-semibold text-orange-500">
                        Available: {sectorData.sectorAvailable || 0}
                      </td>
                      <td className="w-[15%] p-1.5 font-semibold text-blue-500">
                        Sales:
                        {/*{sectorData.sectorSalesPrev || 0} +{" "}*/}
                        {/*{sectorData.sectorSalesNew || 0} ={" "}*/}
                        {sectorData.sectorSalesTotal || 0}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Products */}
              {Object.entries(sectorData.products).map(
                ([productId, productData], index) => (
                  <div key={productId}>
                    <div className="flex items-center justify-between gap-2 bg-neutral-200 px-2 py-2 text-xs font-semibold text-gray-800 dark:bg-violet-900 dark:text-gray-100">
                      <p>
                        {productData.productName} — Total:{" "}
                        {parseFloat(
                          productData.productClosingBalance,
                        ).toLocaleString()}
                      </p>
                      <p>Booking: {productData.productBooking || 0}</p>
                      <p>
                        Available:{" "}
                        {productData.productAvailable ??
                          productData.productClosingBalance}
                      </p>
                      <p>
                        Sales:
                        {/*{productData.productSalesPrev || 0} +{" "}*/}
                        {/*{productData.productSalesNew || 0} ={" "}*/}
                        {productData.productSalesTotal || 0}
                      </p>
                    </div>

                    <table className="w-full table-auto border-collapse">
                      {index === 0 && (
                        <thead className="sticky top-0 z-10 bg-gray-400 text-xs dark:bg-gray-600">
                          <tr>
                            <th className="w-[35%] border border-gray-500 px-2 py-1 text-left">
                              Batch ID
                            </th>
                            <th className="w-[20%] border border-gray-500 px-2 py-1 text-right">
                              Final Qty
                            </th>
                            <th className="w-[20%] border border-gray-500 px-2 py-1 text-right">
                              Closing Qty
                            </th>
                            <th className="w-[25%] border border-gray-500 px-2 py-1 text-right">
                              Sales
                            </th>
                          </tr>
                        </thead>
                      )}
                      <tbody>
                        {productData.batches.map((batch, idx) => (
                          <tr
                            key={idx}
                            className={clsx(
                              "text-xs",
                              batch.stockType === "finalized"
                                ? "bg-green-100 text-gray-700 dark:bg-green-900 dark:text-gray-100"
                                : "text-gray-800 dark:text-gray-200",
                            )}
                          >
                            <td className="w-[35%] border border-gray-500 px-2 py-1">
                              {batch.batchNo}{" "}
                              {batch.stockType === "finalized" && "(F)"}
                              {batch.stockType === "approx" && "(A)"}
                            </td>
                            <td className="w-[20%] border border-gray-500 px-2 py-1 text-right">
                              {parseFloat(batch.finalQty).toLocaleString()}
                            </td>
                            <td className="w-[20%] border border-gray-500 px-2 py-1 text-right">
                              {parseFloat(
                                batch.closingBalance,
                              ).toLocaleString()}
                            </td>
                            <td
                              className={clsx(
                                "w-[25%] border border-gray-500 px-2 py-1 text-right",
                                batch.closingBalance === batch.salesQtyTotal
                                  ? "text-red-500"
                                  : "",
                              )}
                            >
                              {/*{batch.salesQtyPrev || 0} +{" "}*/}
                              {/*{batch.salesQtyNew || 0} ={" "}*/}
                              {batch.salesQtyTotal || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ),
              )}
            </div>
          ))
        )}

        {/* Footer spinner */}
        {loading && (
          <div className="flex items-center justify-center gap-2 border-t pt-2 text-xs text-gray-500 dark:text-gray-400">
            <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-amber-500"></div>
            <span>Updating stock data...</span>
          </div>
        )}
      </div>
    </SlideInSidePanel>
  );
}
