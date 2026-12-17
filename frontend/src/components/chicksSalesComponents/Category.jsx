import React, { useEffect, useState, useCallback } from "react";

// Services
import ChicksStockService from "@/services/ChicksStockService.js";
import clsx from "clsx";
import { ArrowPathIcon } from "@heroicons/react/24/outline/index.js";
import ChicksBookingService from "@/services/ChicksBookingService.js";
import ChicksSalesService from "@/services/ChicksSaleService.js";
import { sectorLabel, toSectorCode } from "@/services/SectorService";

// Service instances
const chicksStockService = new ChicksStockService();
const chicksBookingService = new ChicksBookingService();
const chicksSalesService = new ChicksSalesService();

export default function Category({
  checkoutLoading,
  selectedUnit,
  setProductSelect,
  allEdit,
}) {
  const [loading, setLoading] = useState(true);
  const [groupedData, setGroupedData] = useState({});
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  console.log("selectedUnit", selectedUnit);
  console.log("groupedData", groupedData);

  const fetchSalesData = useCallback(async () => {
    try {
      setLoading(true);
      const stockData = await chicksStockService.getAll();
      const bookingData =
        await chicksBookingService.getChicksBookingShortSummary();
      const salesData = await chicksSalesService.getChicksSaleShortSummary();

      // Group stock first
      const grouped = groupStockData(stockData || []);

      // 🔹 Merge bookings
      (bookingData?.sectorSummary?.data || []).forEach((sector) => {
        const sectorGroup = grouped[sector.sectorId];
        if (sectorGroup) {
          sectorGroup.sectorBooking = sector.totalQty;

          (sector.productSummary?.data || []).forEach((prod) => {
            const product = sectorGroup.products[prod.productId];

            if (product) {
              product.productBooking = prod.totalQty;
            }
          });
        }
      });
      // 🔹 Merge sales
      (Array.isArray(salesData?.sectorSummary?.data)
        ? salesData.sectorSummary.data
        : []
      ).forEach((sector) => {
        const sectorGroup = grouped[sector.sectorId];
        if (sectorGroup) {
          sectorGroup.sectorSales = sector.totalQty;

          (sector.productSummary?.data || []).forEach((prod) => {
            // Try both productId and pId as different APIs might use different field names
            const product =
              sectorGroup.products[prod.productId] ||
              sectorGroup.products[prod.pId];
            if (product) {
              product.productSales = prod.totalQty;
            }
          });
        }
      });

      // ✅ Recalculate available after merging sales & bookings
      Object.values(grouped).forEach((sector) => {
        const closing = sector.sectorClosingBalance || 0;
        const sales = sector.sectorSales || 0;
        const booking = sector.sectorBooking || 0;
        sector.sectorAvailable = closing - sales + booking;

        Object.values(sector.products).forEach((product) => {
          const pClosing = product.productClosingBalance || 0;
          const pSales = product.productSales || 0;
          const pBooking = product.productBooking || 0;
          product.productAvailable = pClosing - pSales + pBooking;
        });
      });

      setGroupedData(grouped);
    } catch (error) {
      console.error("Failed to fetch sales data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSalesData();
  }, [fetchSalesData, refreshTrigger, checkoutLoading]);

  // Group stock data by sector + product
  const groupStockData = (data) => {
    const grouped = {};
    (data || []).forEach((item) => {
      if (!grouped[item.sectorId]) {
        grouped[item.sectorId] = {
          sectorName: item.sectorName,
          // Only the code the row actually carries (flat or nested) — the
          // local sector id is never used as a code.
          sectorCode: toSectorCode(item),
          sectorId: item.sectorId,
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

  const handleRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  // Helper function to format numbers with proper negative handling
  const formatNumber = (num) => {
    if (num === undefined || num === null) return "0";
    return parseFloat(num).toLocaleString();
  };

  const handleCheckboxChange = (name) => {
    setProductSelect((prev) => {
      // If the product is already selected, remove it
      if (prev.includes(name)) {
        return prev.filter((item) => item !== name);
      }
      // Otherwise, add it to the array
      return [...prev, name];
    });
  };

  // 🔹 Product groups and short names
  // const productGroups = {
  //   broilerA: ["Broiler Ep (A-Grade)", "Broiler Ross 308 (A-Grade)"],
  //   broilerB: ["Broiler Ep (B-Grade)", "Broiler Ross 308 (B-Grade)"],
  //   colorA: ["Color Hubbard (A-Grade)", "Color SASSO (A-Grade)"],
  //   colorB: ["Color Hubbard (B-Grade)", "Color SASSO (B-Grade)"],
  //   cock: ["Cock Shaver Brown", "Cock Dekalb White"],
  //   layer: ["Layer Dekalb White", "Layer Shaver Brown"],
  // };

  const productGroups = {
    broilerA: ["Broiler Ep (A Grade)", "Broiler Ross 308 (A Grade)"],
    broilerB: ["Broiler Ep (B Grade)", "Broiler Ross 308 (B Grade)"],
    colorA: ["Color Hubbard (A Grade)", "Color SASSO (A Grade)"],
    colorB: ["Color Hubbard (B Grade)", "Color SASSO (B Grade)"],
    brownCock: ["Cock Shaver Brown"],
    whiteCock: ["Cock Dekalb White"],
    brownLayer: ["Layer Shaver Brown"],
    whiteLayer: ["Layer Dekalb White"],
    broilerNFA: ["Broiler Ep NF (A Grade)", "Broiler Ross 308 NF (A Grade)"],
    broilerNFB: ["Broiler Ep NF (B Grade)", "Broiler Ross 308 NF (B Grade)"],
  };

  const calculateGroupTotals = (products) => {
    const totals = {
      broilerA: { available: 0, sales: 0 },
      broilerB: { available: 0, sales: 0 },
      colorA: { available: 0, sales: 0 },
      colorB: { available: 0, sales: 0 },
      brownCock: { available: 0, sales: 0 },
      whiteCock: { available: 0, sales: 0 },
      brownLayer: { available: 0, sales: 0 },
      whiteLayer: { available: 0, sales: 0 },
      broilerNFA: { available: 0, sales: 0 },
      broilerNFB: { available: 0, sales: 0 },
    };

    Object.entries(productGroups).forEach(([key, names]) => {
      const groupProducts = Object.values(products).filter((p) =>
        names.includes(p.productName),
      );

      totals[key].available = groupProducts.reduce(
        (sum, p) => sum + (p.productAvailable || 0),
        0,
      );
      totals[key].sales = groupProducts.reduce(
        (sum, p) => sum + (p.productSales || 0),
        0,
      );
    });

    return totals;
  };

  const calculateCombinedTotals = (products) => {
    const total = {
      broiler: 0,
      color: 0,
      cock: 0,
      layer: 0,
      broilerNF: 0,
    };

    const available = {
      broiler: 0,
      color: 0,
      cock: 0,
      layer: 0,
      broilerNF: 0,
    };

    Object.values(products).forEach((p) => {
      const name = p.productName;
      const closing = Number(p.productClosingBalance || 0);
      const avail = Number(p.productAvailable || 0);

      if (
        productGroups.broilerA.includes(name) ||
        productGroups.broilerB.includes(name)
      ) {
        total.broiler += closing;
        available.broiler += avail;
      }

      if (
        productGroups.broilerNFA.includes(name) ||
        productGroups.broilerNFB.includes(name)
      ) {
        total.broilerNF += closing;
        available.broilerNF += avail;
      }

      if (
        productGroups.colorA.includes(name) ||
        productGroups.colorB.includes(name)
      ) {
        total.color += closing;
        available.color += avail;
      }

      if (
        productGroups.brownCock.includes(name) ||
        productGroups.whiteCock.includes(name)
      ) {
        total.cock += closing;
        available.cock += avail;
      }

      if (
        productGroups.brownLayer.includes(name) ||
        productGroups.whiteLayer.includes(name)
      ) {
        total.layer += closing;
        available.layer += avail;
      }
    });

    return { total, available };
  };

  console.log("group", groupedData);

  return (
    <div className="my-4 rounded-md bg-gray-100 p-4 shadow dark:bg-gray-800">
      <div className="flex w-full justify-between">
        <h1 className="mb-4 text-2xl font-bold">Stock Info</h1>
        <ArrowPathIcon
          onClick={handleRefresh}
          className={clsx(
            loading ? "animate-spin text-green-500" : "",
            "h-10 w-10 p-1 text-amber-600 hover:cursor-pointer",
          )}
        />
      </div>

      {loading ? (
        <div role="status" className="flex items-center justify-center">
          <svg
            aria-hidden="true"
            className="h-8 w-8 animate-spin fill-green-500 text-gray-200 dark:text-gray-600"
            viewBox="0 0 100 101"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M100 50.59C100 78.2 77.6 100.59 50 100.59C22.39 100.59 0 78.2 0 50.59C0 22.98 22.39 0.59 50 0.59C77.61 0.59 100 22.98 100 50.59Z"
              fill="currentColor"
            />
            <path
              d="M93.97 39.04C96.39 38.4 97.86 35.91 97 33.55C95.29 28.82 92.87 24.37 89.82 20.35C85.85 15.12 80.88 10.72 75.21 7.41C69.54 4.1 63.27 1.94 56.77 1.05C51.77 0.36 46.7 0.45 41.73 1.28C39.26 1.69 37.81 4.2 38.45 6.62C39.09 9.05 41.57 10.47 44.05 10.11C47.85 9.55 51.72 9.53 55.54 10.05C60.86 10.77 65.99 12.55 70.63 15.26C75.27 17.96 79.33 21.56 82.58 25.84C84.92 28.91 86.8 32.29 88.18 35.88C89.08 38.22 91.54 39.68 93.97 39.04Z"
              fill="currentFill"
            />
          </svg>
          <span className="sr-only">Loading...</span>
        </div>
      ) : (
        <div className="h-80">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
            {Object.keys(groupedData).length === 0 ? (
              <p>No stock data available</p>
            ) : (
              Object.entries(groupedData).map(([sectorId, sectorData]) => (
                <>
                  <div
                    key={sectorId}
                    className="mb-2 rounded border border-gray-200 dark:border-gray-600"
                  >
                    {/* 🔹 One-row total for product groups (showing short names) */}
                    <div className="sticky top-0 flex items-end">
                      <table className="w-full">
                        {(() => {
                          const totals = calculateGroupTotals(
                            sectorData.products,
                          );
                          return (
                            <tr className="bg-teal-200 text-center font-semibold text-gray-800 dark:bg-teal-800 dark:text-gray-100">
                              {/* Product Group Label */}
                              <td className="pl-1.5 text-left text-sm font-bold">
                                Ava
                              </td>

                              {/* Combine all group totals into one cell */}
                              <td colSpan={4} className="p-1.5">
                                <div
                                  className={`grid text-xs text-gray-700 dark:text-gray-100`}
                                  style={{
                                    gridTemplateColumns: `repeat(${Object.values(totals).filter((t) => t.available > 0).length}, minmax(0, 1fr))`,
                                  }}
                                >
                                  {Object.entries(totals)
                                    .filter(([_, data]) => data.available > 0)
                                    .map(([key, data]) => {
                                      const nameMap = {
                                        broilerA: "B-(A)",
                                        broilerB: "B-(B)",
                                        colorA: "CB-(A)",
                                        colorB: "CB-(B)",
                                        brownCock: "BC",
                                        whiteCock: "WC",
                                        brownLayer: "BL",
                                        whiteLayer: "WL",
                                        broilerNFA: "BNF-(A)",
                                        broilerNFB: "BNF-(B)",
                                      };

                                      return (
                                        <div
                                          key={key}
                                          className="flex items-center justify-between border-l border-gray-400 pl-2"
                                        >
                                          <div>
                                            <p className="text-[10px] uppercase dark:text-gray-50">
                                              {nameMap[key] || key}
                                            </p>
                                            <p>
                                              {formatNumber(data.available)}
                                            </p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                </div>
                              </td>
                            </tr>
                          );
                        })()}
                      </table>
                    </div>

                    {/* 🔹 Sector summary table 🔹 */}
                    <div className="sticky top-8 z-0 flex items-end">
                      <table className="w-full table-auto bg-cyan-100 text-xs text-gray-800 dark:bg-black-700 dark:text-gray-100">
                        <tbody>
                          <tr>
                            <td className="text-bold w-[30%] p-1.5 text-sm">
                              {/* `Name (code)` only when the stock row carries
                                  a sector code; otherwise the plain name. */}
                              {sectorLabel(
                                {
                                  name: sectorData.sectorName,
                                  sectorCode: sectorData.sectorCode,
                                },
                                sectorData.sectorName,
                              )}
                            </td>
                            <td className="w-[20%] p-1.5 font-semibold text-orange-500">
                              Stock:{" "}
                              {formatNumber(sectorData.sectorClosingBalance)}
                            </td>
                            <td className="w-[15%] p-1.5 font-semibold text-orange-500">
                              Boo: {formatNumber(sectorData.sectorBooking)}
                            </td>
                            <td className="w-[15%] p-1.5 font-semibold text-orange-500">
                              Ava: {formatNumber(sectorData.sectorAvailable)}
                            </td>
                            <td className="w-[20%] p-1.5 text-end font-semibold text-blue-500">
                              Sales: {formatNumber(sectorData.sectorSales)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* 🔹 Products table 🔹 */}
                    <div className="h-52 overflow-x-auto scrollbar-thin">
                      <table className="w-full min-w-full table-auto border-collapse text-xs">
                        <thead>
                          <tr className="bg-neutral-200 font-semibold text-gray-800 dark:bg-violet-900 dark:text-gray-100">
                            <th className="p-1.5 text-left">Product</th>
                            <th className="p-1.5 text-center">Total</th>
                            <th className="p-1.5 text-center">Booking</th>
                            <th className="p-1.5 text-center">Available</th>
                            <th className="p-1.5 text-center">Sales</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(sectorData.products).map(
                            ([productId, productData]) => (
                              <tr
                                key={productId}
                                className="border-b border-neutral-300 text-gray-800 dark:border-violet-800 dark:text-gray-100"
                              >
                                <td className="p-1.5 font-medium">
                                  {(Number(selectedUnit?.value) ===
                                    Number(sectorId) ||
                                    selectedUnit?.toString() ===
                                      sectorId.toString() ||
                                    sectorId.toString() ===
                                      allEdit?.sector?.id?.toString()) && (
                                    <input
                                      onChange={() =>
                                        handleCheckboxChange(
                                          productData?.productName,
                                        )
                                      }
                                      type="checkbox"
                                      className="mr-1.5 h-4 w-4 cursor-pointer rounded border-gray-300 accent-teal-500 transition-all duration-200 focus:ring-2 focus:ring-teal-400 focus:ring-offset-1"
                                    />
                                  )}
                                  {productData.productName}
                                </td>
                                <td className="p-1.5 text-center">
                                  {formatNumber(
                                    productData.productClosingBalance,
                                  )}
                                </td>
                                <td className="p-1.5 text-center">
                                  {formatNumber(productData.productBooking)}
                                </td>
                                <td className="p-1.5 text-center">
                                  {formatNumber(productData.productAvailable)}
                                </td>
                                <td className="p-1.5 text-center">
                                  {formatNumber(productData.productSales)}
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <div>
                        {(() => {
                          const { total, available } = calculateCombinedTotals(
                            sectorData.products,
                          );

                          return (
                            <div className="grid grid-cols-6 gap-2 bg-teal-100 p-2 text-xs font-semibold text-gray-800 dark:bg-teal-900 dark:text-gray-100">
                              <div className="">
                                <p className="font-bold">Totals: </p>
                                <p className="font-bold">Available: </p>
                              </div>

                              <div>
                                Broiler: {formatNumber(total.broiler)}
                                <br />
                                <span className="text-green-700 dark:text-green-300">
                                  Ava: {formatNumber(available.broiler)}
                                </span>
                              </div>

                              <div>
                                Color: {formatNumber(total.color)}
                                <br />
                                <span className="text-green-700 dark:text-green-300">
                                  Ava: {formatNumber(available.color)}
                                </span>
                              </div>

                              <div>
                                Cock: {formatNumber(total.cock)}
                                <br />
                                <span className="text-green-700 dark:text-green-300">
                                  Ava: {formatNumber(available.cock)}
                                </span>
                              </div>

                              <div>
                                Layer: {formatNumber(total.layer)}
                                <br />
                                <span className="text-green-700 dark:text-green-300">
                                  Ava: {formatNumber(available.layer)}
                                </span>
                              </div>

                              <div>
                                B-New: {formatNumber(total.broilerNF)}
                                <br />
                                <span className="text-green-700 dark:text-green-300">
                                  Ava: {formatNumber(available.broilerNF)}
                                </span>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                </>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
