import React, { useState, useEffect, useMemo } from "react";
import dayjs from "dayjs";
import { Link, useSearchParams } from "react-router-dom";

import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import FeedStockService from "@/services/FeedStockService";

const columns = [
  "ID",
  "Sector",
  "Product",
  "Stock Date",
  "Opening Stock",
  "Closing Stock",
  "Bags",
  "Lock Qty",
];

const PrintFeedStock = () => {
  const [feedstocks, setFeedStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      let filterSector = "";
      let filterChildCategory = "";
      let filterProduct = "";
      let start = "";
      let end = "";

      if (sp) {
        filterSector = sp.get("filterSector") || "";
        filterChildCategory = sp.get("filterChildCategory") || "";
        filterProduct = sp.get("filterProduct") || "";
        start = sp.get("start") || "";
        end = sp.get("end") || "";
      }

      // ✅ print page এর জন্য full filtered data
      // page/limit URL থেকে নিবে না
      const page = 1;
      const limit = 100000;

      const res = await new FeedStockService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        start,
        end,
        page,
        limit,
      );

      setFeedStocks(res?.mergedData || []);
      setLastClosingBalances(res?.latestClosingBalances || []);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    getAll(searchParams);
  }, [searchParams]);

  const totalClosingBalance = useMemo(() => {
    return lastClosingBalances.reduce(
      (sum, item) => sum + (parseFloat(item.lastClosingBalance) || 0),
      0,
    );
  }, [lastClosingBalances]);

  const dateRangeText = useMemo(() => {
    const s = searchParams.get("start");
    const e = searchParams.get("end");

    const fmt = (d) => dayjs(d).format("MMMM D, YYYY");
    const hasValid = (d) => !!d && dayjs(d).isValid();

    if (hasValid(s) && hasValid(e)) return `${fmt(s)} - ${fmt(e)}`;
    if (hasValid(s)) return fmt(s);
    if (hasValid(e)) return fmt(e);
    return "";
  }, [searchParams]);

  return (
    <div className="px-2 print:px-0">
      <LetterHead />

      <div className="mb-4 flex gap-4 print:hidden">
        <Button
          onClick={print}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/feed-stocks">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h5 className="print-black text-center text-xl font-bold">
        Feed Stock Details
      </h5>

      {dateRangeText && (
        <p className="print:text-black mb-4 text-center text-sm font-bold">
          {dateRangeText}
        </p>
      )}

      {/* Total Stock Section */}
      <div className="mt-4">
        <h3 className="mb-2 text-lg font-bold">
          Total Stock (Latest Closing Balance)
        </h3>

        <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 text-sm">
          <thead>
            <tr>
              <th className="border border-slate-300 p-2">Sector</th>
              <th className="border border-slate-300 p-2">Product</th>
              <th className="border border-slate-300 p-2">Bags</th>
              <th className="border border-slate-300 p-2">Closing Balance</th>
            </tr>
          </thead>

          <tbody>
            {lastClosingBalances.map((stock, i) => (
              <tr key={i}>
                <td className="border border-slate-300 p-2 text-center">
                  {stock.sector}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {stock.product}
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.bag} Bag
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.lastClosingBalance} Kg
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot>
            <tr>
              <td colSpan="3" className="p-2 text-right font-bold"></td>
              <td className="p-2 text-center font-bold text-green-600">
                Total Closing Balance: {totalClosingBalance.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Feed Stocks Table */}
      <div className="mt-8">
        <h3 className="mb-2 text-lg font-bold">Feed Stocks</h3>

        <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 text-sm">
          <thead>
            <tr>
              {columns.map((column, i) => (
                <th key={i} className="border border-slate-300 p-2">
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {feedstocks.map((fds, i) => (
              <tr key={i}>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.id}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.sectorName}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.productName}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {dayjs(fds.trDate).format("MMMM D, YYYY")}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.openingBalance}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.closingBalance} Kg
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.bag} Bag
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {fds.lockQty}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PrintFeedStock;
