import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { useDispatch, useSelector } from "react-redux";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { handleSidebarCollapsed } from "@/store/layout";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import QSURL from "@/services/QSURL";
import { Link } from "react-router-dom";
import { FiRotateCw } from "react-icons/fi";
import ChicksStockService from "@/services/ChicksStockService";
import BreedService from "@/services/BreedService";

/* -------------------- helpers -------------------- */
const fmt = (n) => Number(n || 0).toLocaleString();

//date
function pickStockInfoDate(rows = []) {
  if (!rows.length) return null;
  const today = dayjs().format("YYYY-MM-DD");
  const dates = Array.from(
    new Set(rows.map((r) => dayjs(r.stockDate).format("YYYY-MM-DD"))),
  ).sort(); // asc
  if (dates.includes(today)) return today;

  let best = null;
  dates.forEach((d) => {
    if (!best && d <= today) best = d;
    if (d <= today && d > best) best = d;
  });
  return best || dates[dates.length - 1];
}

//  Stock Info
function buildStockInfoSummary(rows = []) {
  const targetDate = pickStockInfoDate(rows);
  const filtered = targetDate
    ? rows.filter((r) => dayjs(r.stockDate).format("YYYY-MM-DD") === targetDate)
    : rows;

  const acc = {};
  filtered.forEach((r) => {
    const sector = r?.sectorName || "Unknown Sector";
    const product = r?.productName || "Unknown Product";
    const closing = Number(r?.closingBalance || 0);
    const approx = Number(r?.approxQty || 0);
    const finalQ = Number(r?.finalQty || 0);

    if (!acc[sector]) {
      acc[sector] = {
        sectorName: sector,
        header: { stockCB: 0, approxQty: 0, finalQty: 0, available: 0 },
        products: {},
      };
    }
    if (!acc[sector].products[product]) {
      acc[sector].products[product] = {
        productName: product,
        total: 0,
        available: 0,
        approxQty: 0,
        finalQty: 0,
      };
    }

    // per-product totals
    acc[sector].products[product].total += closing;
    acc[sector].products[product].available += closing;
    acc[sector].products[product].approxQty += approx;
    acc[sector].products[product].finalQty += finalQ;

    // header (sector) totals
    acc[sector].header.stockCB += closing;
    acc[sector].header.available += closing;
    acc[sector].header.approxQty += approx;
    acc[sector].header.finalQty += finalQ;
  });

  return Object.values(acc).map((s) => ({
    ...s,
    products: Object.values(s.products),
  }));
}

// GRAND TOTAL all sectors
function buildGrandTotals(summary = []) {
  return summary.reduce(
    (g, s) => {
      g.stockCB += s.header?.stockCB || 0;
      g.approxQty += s.header?.approxQty || 0;
      g.finalQty += s.header?.finalQty || 0;
      g.available += s.header?.available || 0;
      return g;
    },
    { stockCB: 0, approxQty: 0, finalQty: 0, available: 0 },
  );
}

//  COMPONENT
const StockInfoBoardCompact = ({ summary = [] }) => {
  if (!summary.length) return null;

  const grand = buildGrandTotals(summary);

  return (
    <div className="mt-3 space-y-3">
      <div className="flex justify-center">
        <div className="rounded-full bg-blue-700 px-4 py-1.5 text-xs text-violet-100 shadow-sm ring-1 ring-blue-200 dark:bg-blue-900/60 dark:text-violet-100 dark:ring-blue-700">
          <div className="flex flex-wrap items-center gap-3 sm:text-[13px]">
            <span className="font-bold">All Sectors</span>
            <span className="h-3 w-px bg-violet-200 dark:bg-violet-700" />
            <span>
              <span className="font-bold">Stock:</span> {fmt(grand.stockCB)}
            </span>
            <span>•</span>
            <span>
              <span className="font-bold">Approx:</span> {fmt(grand.approxQty)}
            </span>
            <span>•</span>
            <span>
              <span className="font-bold">Final:</span> {fmt(grand.finalQty)}
            </span>
            <span>•</span>
            <span>
              <span className="font-bold">Ava:</span> {fmt(grand.available)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {summary.map((sector, i) => (
          <div
            key={i}
            className="rounded-xl border border-slate-200 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-900/70"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl bg-violet-600 px-3 py-2 text-white dark:bg-violet-700">
              <div className="font-semibold">{sector.sectorName}</div>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
                {[
                  ["Stock", sector.header.stockCB],
                  ["Approx", sector.header.approxQty],
                  ["Final", sector.header.finalQty],
                  ["Ava", sector.header.available],
                ].map(([label, val]) => (
                  <span
                    key={label}
                    className="inline-flex items-baseline gap-1 rounded-md bg-white/20 px-2 py-0.5 ring-1 ring-white/30"
                  >
                    <span>{label}:</span>
                    <span className="font-extrabold">{fmt(val)}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="max-h-[220px] overflow-y-auto">
              <table className="min-w-full text-sm">
                <thead className="sticky top-0 z-10 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100">
                  <tr className="[&>th]:px-3 [&>th]:py-1.5">
                    <th className="text-left">Product</th>
                    <th className="text-right">Total</th>
                    <th className="text-right">Approx</th>
                    <th className="text-right">Final</th>
                    <th className="text-right">Available</th>
                  </tr>
                </thead>
                <tbody className="text-slate-800 dark:text-slate-100">
                  {sector.products.map((p, idx) => (
                    <tr
                      key={idx}
                      className={`${
                        idx % 2
                          ? "bg-slate-50 dark:bg-slate-900/40"
                          : "bg-transparent"
                      } [&>td]:px-3 [&>td]:py-1.5`}
                    >
                      <td className="text-left">
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-800 ring-1 ring-slate-200 dark:bg-slate-800/70 dark:text-slate-100 dark:ring-slate-700">
                          {p.productName}
                        </span>
                      </td>
                      <td className="text-right font-semibold">
                        {fmt(p.total)}
                      </td>
                      <td className="text-right font-semibold">
                        {fmt(p.approxQty)}
                      </td>
                      <td className="text-right font-semibold">
                        {fmt(p.finalQty)}
                      </td>
                      <td className="text-right font-semibold">
                        {fmt(p.available)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------- page -------------------- */
const ChicksStockIndex = () => {
  const { width } = useSelector((state) => state.layout);
  const dispatch = useDispatch();

  // data states
  const [chicksstocks, setChicksStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  // supplements
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [breeds, setBreeds] = useState([]);

  // filters
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterBreed, setFilterBreedId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  async function getAll(
    filterSector,
    filterChildCategory,
    filterProduct,
    filterBreed,
    start,
    end,
  ) {
    setGetLoading(true);
    try {
      const s = start ? dayjs(start).format("YYYY-MM-DD") : "";
      const e = end ? dayjs(end).format("YYYY-MM-DD") : "";

      const data = await new ChicksStockService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        filterBreed,
        s,
        e,
      );

      const today = dayjs().format("YYYY-MM-DD");
      const yesterday = dayjs().subtract(1, "day").format("YYYY-MM-DD");
      const chicksStocksWithOpening = data.map((stock) => {
        const isToday = dayjs(stock.stockDate).isSame(today, "day");
        const lastClosing = data.find((ss) =>
          dayjs(ss.stockDate).isSame(yesterday, "day"),
        )?.closing;
        return { ...stock, opening: isToday ? lastClosing : stock.closing };
      });

      setChicksStocks(chicksStocksWithOpening);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  async function getSupplements() {
    try {
      const secData = await new SectorService().getSectorTypeFilterList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      const breedData = await new BreedService().getAll();

      setSectors(
        secData?.map((sec) => ({ label: sectorLabel(sec), value: sec?.id })),
      );
      setProducts(
        proData?.map((pro) => ({
          label: pro?.productName,
          value: pro?.id,
          childCateId: pro?.childCategoryId,
          childCateName: pro?.childCategoryName,
        })),
      );
      setChildCategories(
        chiData?.map((chi) => ({
          label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
          value: chi?.id,
        })),
      );
      setBreeds(
        breedData?.map((brd) => ({ label: brd?.breedName, value: brd?.id })),
      );
    } catch (err) {
      console.log(err);
    }
  }

  const groupedStockData = useMemo(() => {
    const map = {};
    chicksstocks.forEach((item) => {
      const sectorKey = item.sectorName;
      const productKey = item.productId;
      const breedKey = item.breedName;

      const key = `${sectorKey}-${breedKey}`;
      if (!map[key]) {
        map[key] = {
          sectorName: sectorKey,
          breedName: breedKey,
          sectorClosingBalance: 0,
          breedClosingBalance: 0,
          products: {},
        };
      }

      map[key].sectorClosingBalance += parseFloat(item.closingBalance || 0);
      map[key].breedClosingBalance += parseFloat(item.closingBalance || 0);

      if (!map[key].products[productKey]) {
        map[key].products[productKey] = {
          productId: item.productId,
          productName: item.productName,
          productClosingBalance: 0,
          batches: [],
        };
      }

      map[key].products[productKey].productClosingBalance += parseFloat(
        item.closingBalance || 0,
      );
      map[key].products[productKey].batches.push(item);
    });

    return Object.values(map).map((group) => ({
      ...group,
      products: Object.values(group.products),
    }));
  }, [chicksstocks]);

  const calculateLastClosingBalances = (data) => {
    const grouped = {};
    data.forEach((row) => {
      const sector = row?.sectorName || "Unknown Sector";
      const product = row?.productName || "Unknown Product";
      const stockDate = dayjs(row.stockDate);
      if (!grouped[sector]) grouped[sector] = {};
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

  const ChicksStockCards = ({ groupedStockData = [] }) => (
    <div className="space-y-8 p-4">
      {groupedStockData.map((group, i) => (
        <div key={i} className="space-y-2">
          <div className="flex flex-wrap justify-center">
            <div className="flex flex-wrap items-center gap-4 rounded-xl bg-green-600 px-6 py-2 text-white shadow">
              <span className="font-semibold">Breed: {group.breedName}</span>
              <span>•</span>
              <span>Total: {fmt(group.breedClosingBalance)}</span>
              <span>•</span>
              <span>{group.sectorName}</span>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border shadow">
            <table className="min-w-full table-auto border-collapse">
              <thead className="bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-white">
                <tr>
                  <th className="border p-2">SN</th>
                  <th className="border p-2">Batch No</th>
                  <th className="border p-2">Batch CB</th>
                  <th className="border p-2">Stock Type</th>
                  <th className="border p-2">Stock Date</th>
                  <th className="border p-2">Approx Qty</th>
                  <th className="border p-2">Final Qty</th>
                  <th className="border p-2">Closing</th>
                </tr>
              </thead>
              <tbody className="text-sm dark:text-white">
                {group.products.map((product, idx) => (
                  <React.Fragment key={idx}>
                    <tr className="bg-gray-100 font-bold dark:bg-gray-900">
                      <td className="border p-2">{idx + 1}</td>
                      <td className="border p-2" colSpan="7">
                        {product.productName} — Total:{" "}
                        {fmt(product.productClosingBalance)}
                      </td>
                    </tr>
                    {product.batches.map((batch, bIdx) => (
                      <tr
                        key={bIdx}
                        className={`hover:bg-gray-50 dark:hover:bg-gray-900 ${
                          batch.stockType === "approx"
                            ? "bg-approx"
                            : batch.stockType === "finalized"
                              ? "bg-finalized"
                              : ""
                        }`}
                      >
                        <td className="border p-2"></td>
                        <td className="border p-2">{batch.batchNo}</td>
                        <td className="border p-2 text-right">
                          {fmt(batch.batchClosingBalance)}
                        </td>
                        <td className="border p-2">{batch.stockType}</td>
                        <td className="border p-2">
                          {dayjs(batch.stockDate).format("YYYY-MM-DD")}
                        </td>
                        <td className="border p-2 text-right">
                          {fmt(batch.approxQty)}
                        </td>
                        <td className="border p-2 text-right">
                          {fmt(batch.finalQty)}
                        </td>
                        <td className="border p-2 text-right">
                          {fmt(batch.closingBalance)}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );

  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);

  useEffect(() => {
    setLastClosingBalances(calculateLastClosingBalances(chicksstocks));
  }, [chicksstocks]);

  const data = useMemo(
    () =>
      chicksstocks?.map((chs) => ({
        ...chs,
        product: chs?.productName,
        sector: chs?.sectorName,
        breed: chs?.breedName,
      })),
    [chicksstocks],
  );

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (pro) =>
          pro.childCateId === (filterChildCategory?.value || childCategoryId),
      ),
    [products, filterChildCategory, childCategoryId],
  );

  const handleResetFilters = () => {
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterBreedId(null);
    setStart(null);
    setEnd(dayjs());
  };

  const stockInfoSummary = useMemo(
    () => buildStockInfoSummary(chicksstocks),
    [chicksstocks],
  );

  return (
    <div>
      <SearchFilterCard
        title="Search Chicks Stocks"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <div className="z-10">
          <label className="form-label">Sector</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterSector}
            onChange={setFilterSectorId}
          />
        </div>
        <div className="z-10">
          <label className="form-label"> Child Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={childCategories}
            value={filterChildCategory}
            onChange={(selected) => {
              setFilterChildCategoryId(selected);
              setChildCategoryId(selected?.value || "");
              setFilterProductId(null);
            }}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            menuPlacement="auto"
            styles={{
              menuPortal: (base) => ({ ...base, zIndex: 9999 }),
              menu: (base) => ({ ...base, zIndex: 9999 }),
            }}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Product</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filteredProducts}
            value={filterProduct}
            onChange={setFilterProductId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Breed</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={breeds}
            value={filterBreed}
            onChange={setFilterBreedId}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            menuPlacement="auto"
            styles={{
              menuPortal: (base) => ({ ...base, zIndex: 9999 }),
              menu: (base) => ({ ...base, zIndex: 9999 }),
            }}
          />
        </div>
        <div>
          <label className="form-label">Start Date</label>
          <Flatpickr
            value={start}
            placeholder="YYYY-MM-DD"
            options={{ dateFormat: "Y-m-d" }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label className="form-label">End Date</label>
          <Flatpickr
            value={end}
            placeholder="YYYY-MM-DD"
            options={{ dateFormat: "Y-m-d" }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterBreed?.value,
                start,
                end,
              )
            }
          >
            Search
          </Button>
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>

      {/* === Stock Info section === */}
      <StockInfoBoardCompact summary={stockInfoSummary} />

      {/* cards + batch table */}
      <ChicksStockCards groupedStockData={groupedStockData} />

      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.chicksStock.print]}>
          <Link
            to={new QSURL("/_print/chicks-stock-print")
              .append("filterSector", filterSector?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterBreed", filterBreed?.value)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
              textColor="text-black"
            />
          </Link>
        </Renderer>
      </div>

      <Card>
        <h4 className="mb-4 text-lg font-bold">Chicks Stocks</h4>
        <DataTable
          value={data}
          showGridlines
          stripedRows
          size="small"
          paginator
          rows={50}
          className="custom-table text-sm"
          rowsPerPageOptions={[50, 100, 150]}
        >
          <Column
            field="id"
            header="ID"
            className="min-w-16 border border-gray-300"
          />
          <Column
            field="sectorName"
            header="Sector"
            className="min-w-28 border border-gray-300"
          />
          <Column
            field="productName"
            header="Product"
            className="min-w-48 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>{rowData.productName}</span>
            )}
          />
          <Column
            field="breedName"
            header="Breed"
            className="min-w-28 border border-gray-300"
          />
          <Column
            field="stockDate"
            header="Stock Date"
            className="min-w-40 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>
                {dayjs(rowData.stockDate).format("MMMM D, YYYY")}
              </span>
            )}
          />
          <Column
            field="batchNo"
            header="Batch No"
            className="min-w-32 border border-gray-300"
          />
          <Column
            field="approxQty"
            header="Approx Qty"
            className="min-w-32 border border-gray-300"
            body={(rowData) => (
              <span className="block text-right">{fmt(rowData.approxQty)}</span>
            )}
          />
          <Column
            field="finalQty"
            header="Final Qty"
            className="min-w-32 border border-gray-300"
            body={(rowData) => (
              <span className="block text-right">{fmt(rowData.finalQty)}</span>
            )}
          />
          <Column
            field="opening"
            header="Opening Stock"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span className="block text-right font-bold">
                {fmt(rowData.opening)}
              </span>
            )}
          />
          <Column
            field="closingBalance"
            header="Closing Balance"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span className="block text-right font-bold">
                {fmt(rowData.closingBalance)}
              </span>
            )}
          />
          <Column
            field="stockType"
            header="Stock Type"
            className="min-w-40 border border-gray-300"
          />
        </DataTable>
      </Card>
    </div>
  );
};

export default ChicksStockIndex;
