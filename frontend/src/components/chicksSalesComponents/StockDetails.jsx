import { useEffect, useState } from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { ArrowLongRightIcon, CheckIcon } from "@heroicons/react/16/solid";
import ChicksStockService from "@/services/ChicksStockService";
import SalesOrderService from "@/services/SalesOrderService.js";
import ChicksSalesService from "@/services/ChicksSaleService.js";
import { sectorLabel } from "@/services/SectorService";

// Service instances
const chicksStockService = new ChicksStockService();
const salesOrderService = new SalesOrderService();
const chicksSalesService = new ChicksSalesService();

const headName = ["Batch No", "Product Name", "Quantity", ""];

export default function StockDetails({
  selectedUnit,
  selectedDealer,
  selectedZone,
  dealerConfirm,
  setDealerConfirm,
  zoneConfirm,
  setZoneConfirm,
  addProducts,
  setAddProducts,
  allEdit,
  productSelect,
  bookingFormData,
}) {
  const [stockDetailsData, setStockDetailsData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  console.log("bookingFormData", bookingFormData);
  console.log("addProducts 123", addProducts);
  console.log("selectedBookingDetails 123", bookingFormData);

  // helper: safe number parser (কমা থাকলেও কাজ করবে)
  const toNum = (v) =>
    Number(
      String(v ?? 0)
        .toString()
        .replace(/,/g, ""),
    );

  // Function to fetch stock details (REPLACE THIS VERSION)
  const fetchStockDetails = async () => {
    setIsLoading(true);
    try {
      const unitId =
        selectedUnit?.value ||
        allEdit?.sector?.id ||
        bookingFormData?.salesPoint;
      if (!unitId) throw new Error("No sector selected");

      // 1) base stock
      const data = await chicksStockService.getSectorWiseStock(unitId);
      const NewPendingSales = await chicksSalesService.getPendingChicksSale({
        id: unitId,
      });

      // 2) sales (pending only, SAME sector)
      // const salesResponse = await chicksSalesService.getAll();
      // const salesData = salesResponse?.mergedData || [];

      const pendingSales = NewPendingSales?.items?.filter(
        (s) =>
          s?.status === "pending" && (s?.sector?.id ?? s?.sectorId) === unitId, // sector-wise filter
      );

      const pendingDetails = pendingSales.flatMap(
        (sale) => sale?.chicks_details || [],
      );

      // 3) closing = (final>0 ? final : approx) - pending
      const adjustedStock = data.map((stock) => {
        const final = toNum(stock.finalQty);
        const approx = toNum(stock.approxQty);
        const closingQty = toNum(stock.closing);
        const baseQty = final > 0 ? final : approx;
        const qtyType = final > 0 ? "F" : approx > 0 ? "A" : ""; // UI badge

        const pendingQty = pendingDetails
          .filter(
            (pd) =>
              (pd?.product?.id ?? pd?.productId) === stock.productId &&
              pd?.batchNo === stock.batchNo,
          )
          .reduce((sum, pd) => sum + toNum(pd?.saleQty), 0);

        const closing = Math.max(0, closingQty - pendingQty);

        return {
          ...stock,
          qtyType,
          closing, // number
        };
      });

      setStockDetailsData(adjustedStock);
      setError(null);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Please select a sales unit.");
      setStockDetailsData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedUnit || allEdit) fetchStockDetails();
    else setStockDetailsData([]);
  }, [selectedUnit || allEdit]);

  // Auto-select products when editing
  useEffect(() => {
    const autoSelectMatchingProducts = async () => {
      if (!allEdit?.chicks_details?.length) return;

      const updatedProducts = [];

      for (const editItem of allEdit.chicks_details) {
        try {
          // Find matching stock item
          const matchingStock = stockDetailsData.find(
            (stock) =>
              stock.batchNo === editItem.batchNo &&
              stock.productId === editItem.product.id,
          );

          if (matchingStock) {
            const priceData = selectedZone
              ? await salesOrderService.getProductChicksDailyPrice(
                  matchingStock.productId,
                  selectedZone,
                )
              : {
                  basePrice: editItem.salePrice,
                  mrp: editItem.salePrice,
                  zoneName: editItem.zoneName,
                };

            updatedProducts.push({
              ...matchingStock,
              trPrice: priceData.basePrice,
              sPrice: editItem.salePrice ?? priceData.mrp,
              zoneName: priceData.zoneName,
              quantity: editItem.saleQty,
              productName: editItem.invoiceName,
              productId: matchingStock.productId,
            });
          }
        } catch (err) {
          console.error("Error enriching stock item:", err);
        }
      }

      console.log("updatedProducts", updatedProducts);

      // Replace products instead of appending
      setAddProducts(updatedProducts);
    };

    autoSelectMatchingProducts();
  }, [allEdit, stockDetailsData, selectedZone]);

  // Toggle select/deselect stock
  const handleProductSelect = async (stockItem) => {
    if (stockItem.closing <= 0) return;

    if (!selectedDealer) return setDealerConfirm(true);
    if (!selectedZone) return setZoneConfirm(true);

    const exists = addProducts.some(
      (p) =>
        p.batchNo === stockItem.batchNo &&
        p.productname === stockItem.productname,
    );

    // If already selected, remove it
    if (exists) {
      setAddProducts((prevProducts) =>
        prevProducts.filter(
          (p) =>
            !(
              p.batchNo === stockItem.batchNo &&
              p.productname === stockItem.productname
            ),
        ),
      );
      return;
    }

    // If not selected, fetch price and add it
    setIsLoading(true);
    try {
      const priceData = await salesOrderService.getProductChicksDailyPrice(
        stockItem.productId,
        selectedZone,
      );

      const enrichedStock = {
        ...stockItem,
        trPrice: priceData.basePrice,
        sPrice: priceData.mrp,
        zoneName: priceData.zoneName,
        quantity: "", // Use available quantity by default
        productName: stockItem.productname,
        productId: stockItem.productId,
      };

      setAddProducts((prevProducts) => [...prevProducts, enrichedStock]);
    } catch (err) {
      console.error("Failed to fetch price:", err);
      setError("Failed to fetch product price.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="rounded-md p-4 shadow dark:bg-gray-800">
      {/* Dealer & Zone Warnings */}
      {dealerConfirm && (
        <p className="rounded bg-red-100 text-center text-base text-red-500">
          Please select a dealer
        </p>
      )}
      {zoneConfirm && (
        <p className="rounded bg-red-100 text-center text-base text-red-500">
          Please select a zone
        </p>
      )}

      {selectedUnit && (
        <p className="rounded bg-green-500/50 text-center text-base text-white">
          {/* Option labels already carry the code; a raw sector row is
              formatted here as `Name (code)`. */}
          Select a sector {selectedUnit?.label || sectorLabel(selectedUnit)}
        </p>
      )}

      {/* Header */}
      <div className="flex justify-between">
        <h1 className="mb-4 text-lg font-bold">Stock Details</h1>
        <button onClick={fetchStockDetails} disabled={isLoading}>
          <ArrowPathIcon
            className={clsx("h-6 w-6 text-gray-400", {
              "animate-spin": isLoading,
            })}
          />
        </button>
      </div>

      {/* Stock Table */}
      <div className="max-h-[38rem] overflow-y-auto scrollbar-thin">
        {error ? (
          <div className="p-4 text-center text-red-500">{error}</div>
        ) : stockDetailsData.length === 0 ? (
          <div className="p-4 text-center">No stock data available</div>
        ) : (
          <table className="w-full table-auto">
            <thead className="sticky top-0">
              <tr className="bg-gray-200 dark:bg-gray-700/60">
                {headName.map((head, i) => (
                  <th key={i} className="p-2 text-left text-sm font-semibold">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-neutral-900">
              {stockDetailsData
                .filter((stock) => {
                  const stockDate = new Date(stock.stockDate);
                  const today = new Date();
                  const isToday =
                    stockDate.getFullYear() === today.getFullYear() &&
                    stockDate.getMonth() === today.getMonth() &&
                    stockDate.getDate() === today.getDate();

                  // Check if product is selected (if productSelect has items)
                  const isProductSelected =
                    productSelect.length > 0
                      ? productSelect.includes(stock.productname)
                      : true; // If no products are selected, show all

                  // Show stock if:
                  // 1. Product is selected (or no selection made) AND
                  // 2. (Closing > 0 OR (closing === 0 AND stockDate is today))
                  return (
                    isProductSelected &&
                    (stock.closing > 0 || (stock.closing === 0 && isToday))
                  );
                })
                .sort((a, b) => a.productname.localeCompare(b.productname))
                .map((stock) => {
                  const isSelected = addProducts.some(
                    (p) =>
                      p.batchNo === stock.batchNo &&
                      p.productname === stock.productname,
                  );

                  const outOfStock = Number(stock.closing) <= 0;

                  const baseRow =
                    "transition-colors cursor-pointer text-slate-700 dark:text-neutral-200";

                  const selectable =
                    !outOfStock && !isSelected
                      ? "hover:bg-slate-50 dark:hover:bg-neutral-800"
                      : "cursor-not-allowed";

                  const selectedOk =
                    isSelected && !outOfStock
                      ? "bg-emerald-50 ring-1 ring-emerald-200 dark:bg-emerald-900/25 dark:ring-emerald-500/40"
                      : "";

                  const stockState = outOfStock
                    ? "bg-rose-100 text-rose-900 dark:bg-rose-900/25 dark:text-rose-300"
                    : "";

                  return (
                    <tr
                      key={`${stock.batchNo}-${stock.productId}`}
                      onClick={() => !outOfStock && handleProductSelect(stock)}
                      className={clsx(
                        baseRow,
                        selectable,
                        selectedOk,
                        stockState,
                      )}
                    >
                      <td className="p-2 text-xs">
                        {stock.batchNo}
                        <ArrowLongRightIcon className="inline h-4 w-4 text-gray-700 dark:text-gray-200" />
                        {stock.stockDate.split("T")[0].slice(5)}
                      </td>
                      <td className="p-2 text-xs">
                        {stock?.stockType === "finalized" ? (
                          <span className="font-bold text-green-500">(F) </span>
                        ) : (
                          <span className="font-bold text-yellow-500">
                            (A){" "}
                          </span>
                        )}
                        {stock.productname}
                      </td>
                      <td
                        className={clsx(
                          "p-2 text-right text-xs font-semibold",
                          outOfStock
                            ? "text-rose-700 dark:text-rose-300"
                            : Number(stock.closing) < 0
                              ? "text-amber-700 dark:text-amber-300"
                              : "text-slate-900 dark:text-neutral-100",
                        )}
                      >
                        {stock.closing}
                      </td>
                      <td className="p-2 text-xs">
                        {isSelected && (
                          <CheckIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-500" />
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
