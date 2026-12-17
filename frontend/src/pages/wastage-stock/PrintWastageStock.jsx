import React, { useState, useEffect, useMemo } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import dayjs from "dayjs";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import LbStockService from "@/services/LbStockService";

const columns = [
  "ID",
  "Sector",
  "Product",
  "Stock Date",
  "Opening Stock",
  "Closing Stock",
  // "Bags",
  "Lock Qty",
];

const PrintWastageStock = () => {
  // feed stock list
  const [feedstocks, setFeedStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAllWSStock(sp = null) {
    try {
      // Declare variables like this
      let filterSector, filterChildCategory, filterProduct, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSector = sp.get("filterSector");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LbStockService().getAllWSStock(
        filterSector,
        filterChildCategory,
        filterProduct,
        start,
        end,
      );
      setFeedStocks(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAllWSStock(searchParams);
  }, []);

  const calculateLastClosingBalances = (data) => {
    const grouped = {};

    data.forEach((row) => {
      const sector = row.sectorName;
      const product = row.productName;
      const trDate = dayjs(row.trDate);

      if (!grouped[sector]) {
        grouped[sector] = {};
      }

      if (
        !grouped[sector][product] ||
        trDate.isAfter(dayjs(grouped[sector][product].trDate))
      ) {
        grouped[sector][product] = row;
      }
    });

    return Object.entries(grouped).flatMap(([sector, products]) =>
      Object.entries(products).map(([product, row]) => ({
        sector,
        product,
        bag: row.bag ?? 0,
        lastClosingBalance: row.closingBalance,
      })),
    );
  };
  useEffect(() => {
    const latestClosingBalances = calculateLastClosingBalances(feedstocks);
    setLastClosingBalances(latestClosingBalances);
  }, [feedstocks]);

  // Total Latest closingBalance
  const totalClosingBalance = lastClosingBalances.reduce(
    (sum, item) => sum + (parseFloat(item.lastClosingBalance) || 0),
    0,
  );

  // Date range
  const dateRangeText = React.useMemo(() => {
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
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/ws-stocks">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Wastage Stock Details</h5>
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
        <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600">
          <thead>
            <tr>
              <th className="border border-slate-300 p-2">Sector</th>
              <th className="border border-slate-300 p-2">Product</th>
              {/* <th className="border border-slate-300 p-2">Bags</th> */}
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
                {/* <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.bag} Bag
                </td> */}
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.lastClosingBalance}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {/* <tr>
              <td
                colSpan='3'
                className='border border-slate-300 p-2 font-bold text-right'
              ></td>
              <td className='border border-slate-300 p-2 font-bold text-center text-green-600'>
                Total Closing Balance: {totalClosingBalance.toFixed(2)}
              </td>
            </tr> */}
            <tr>
              <td colSpan="2" className="p-2 text-right font-bold"></td>
              <td className="p-2 text-center font-bold text-green-600">
                Total Closing Balance: {totalClosingBalance.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Feed Stocks Table */}
      <div className="mt-8">
        <h3 className="mb-2 text-lg font-bold">Wastage Stocks</h3>
        <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600">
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
                  {fds.closingBalance}
                </td>
                {/* <td className="border border-slate-300 p-2 text-center">
                  {fds.bag} Bag
                </td> */}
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

export default PrintWastageStock;
