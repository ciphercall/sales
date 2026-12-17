import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import dayjs from "dayjs";
import Signature from "@/components/ui/Signature";

// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import ChicksStockService from "@/services/ChicksStockService";

const columns = [
  "ID",
  "Sector",
  "Product",
  "Breed",
  "Stock Date",
  "Batch No",
  "Approx Qty",
  "Final Qty",
  "Opening Stock",
  "Closing Stock",
  "Stock Type",
];

const PrintChickStock = () => {
  // Chicks stock list
  const [chicksstocks, setChicksStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterSector,
        filterChildCategory,
        filterProduct,
        filterBreed,
        start,
        end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSector = sp.get("filterSector");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterBreed = sp.get("filterBreed");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new ChicksStockService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        filterBreed,
        start,
        end,
      );
      setChicksStocks(data);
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
    getAll(searchParams);
  }, []);

  const calculateLastClosingBalances = (data) => {
    const grouped = {};

    data.forEach((row) => {
      const sector = row.sectorName;
      const product = row.productName;
      const stockDate = dayjs(row.stockDate);

      if (!grouped[sector]) {
        grouped[sector] = {};
      }

      if (
        !grouped[sector][product] ||
        stockDate.isAfter(dayjs(grouped[sector][product].stockDate))
      ) {
        grouped[sector][product] = row;
      }
    });

    return Object.entries(grouped).flatMap(([sector, products]) =>
      Object.entries(products).map(([product, row]) => ({
        sectorName: sector,
        productName: product,
        breedName: row?.breedName || "",
        batchNo: row?.batchNo || "",
        approxQty: row?.approxQty || 0,
        finalQty: row?.finalQty || 0,
        lastClosingBalance: row?.closingBalance || 0,
      })),
    );
  };
  useEffect(() => {
    const latestClosingBalances = calculateLastClosingBalances(chicksstocks);
    setLastClosingBalances(latestClosingBalances);
  }, [chicksstocks]);

  // Total Latest closingBalance
  const totalClosingBalance = lastClosingBalances.reduce(
    (sum, item) => sum + (parseFloat(item.lastClosingBalance) || 0),
    0,
  );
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
        <Link to="/chicks-stocks">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Chicks Stock Details</h5>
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
              <th className="border border-slate-300 p-2">Breed</th>
              <th className="border border-slate-300 p-2">Batch No</th>
              <th className="border border-slate-300 p-2">Approx Qty</th>
              <th className="border border-slate-300 p-2">Final Qty</th>
              <th className="border border-slate-300 p-2">Closing Balance</th>
            </tr>
          </thead>
          <tbody>
            {lastClosingBalances.map((stock, i) => (
              <tr key={i}>
                <td className="border border-slate-300 p-2 text-center">
                  {stock.sectorName}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {stock.productName}
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.breedName}
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.batchNo}
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.approxQty}
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.finalQty}
                </td>
                <td className="border border-slate-300 p-2 text-center font-bold">
                  {stock.lastClosingBalance} Kg
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan="6" className="p-2 text-right font-bold"></td>
              <td className="p-2 text-center font-bold text-green-600">
                Total Closing Balance: {totalClosingBalance.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Chicks Stocks Table */}
      <div className="mt-8">
        <h3 className="mb-2 text-lg font-bold">Chicks Stocks</h3>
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
            {chicksstocks.map((chs, i) => (
              <tr key={i}>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.id}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.sectorName}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.productName}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.breedName}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {dayjs(chs.stockDate).format("MMMM D, YYYY")}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.batchNo}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.approxQty}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.finalQty}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.openingBalance}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.closingBalance}
                </td>
                <td className="border border-slate-300 p-2 text-center">
                  {chs.stockType}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 hidden w-full justify-between text-sm print:flex">
        <div className="text-center">
          <Signature name="Prepared By" />
        </div>
        <div className="text-center">
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintChickStock;
