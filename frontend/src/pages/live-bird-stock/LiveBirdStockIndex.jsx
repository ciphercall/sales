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
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { handleSidebarCollapsed } from "@/store/layout";
import LbStockService from "@/services/LbStockService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import QSURL from "@/services/QSURL";
import { Link } from "react-router-dom";
import { FiRotateCw } from "react-icons/fi";
import CategoryService from "@/services/CategoryService";

import SpinnerSquare from "@/components/common/SpinnerSquare.jsx";
import ReloadButton from "@/components/ui/ReloadButton.jsx";

import BirdTypePermissionTabs, {
  getBirdCategoryId,
} from "@/components/common/BirdTypePermissionTabs";

const LiveBirdStockIndex = () => {
  const { width } = useSelector((state) => state.layout);
  const dispatch = useDispatch();

  // feed stock list
  const [feedstocks, setFeedStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [reloading, setReloading] = useState(false);

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState(null);

  const [birdTableView, setBirdTableView] = useState("");

  // Filtering states
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterCategory, setFilterCategoryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  async function getAll(
    filterSector,
    filterCategory,
    filterChildCategory,
    filterProduct,
    start,
    end,
  ) {
    setGetLoading(true);
    setReloading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new LbStockService().getAll(
        filterSector,
        filterCategory,
        filterChildCategory,
        filterProduct,
        start,
        end,
      );

      console.log("API Response:", data);

      const today = dayjs().format("YYYY-MM-DD");
      const yesterday = dayjs().subtract(1, "day").format("YYYY-MM-DD");

      const feedStocksWithOpening = data.map((stock) => {
        const isToday = dayjs(stock.trDate).isSame(today, "day");
        const lastClosing = data.find((s) =>
          dayjs(s.trDate).isSame(yesterday, "day"),
        )?.closing;

        console.log("Stock Data:", stock);
        return {
          ...stock,
          opening: isToday ? lastClosing : stock.closing,
        };
      });

      setFeedStocks(feedStocksWithOpening);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
    setReloading(false);
  }

  //
  const getBirdTableCategoryId = (type = birdTableView) => {
    return getBirdCategoryId(type);
  };

  const getActivePrintCategoryId = () => {
    const birdCategoryId = getBirdTableCategoryId();

    if (birdCategoryId) {
      return birdCategoryId;
    }

    return filterCategory?.value || "";
  };

  const handleBirdTableView = async (type) => {
    const categoryId = getBirdTableCategoryId(type);

    setBirdTableView(type);

    setFilterCategoryId(null);
    setFilterChildCategoryId(null);

    await getAll(
      filterSector?.value,
      getBirdTableCategoryId(type),
      filterChildCategory?.value,
      filterProduct?.value,
      start,
      end,
    );
    await getSupplements(categoryId);
  };

  async function getSupplements(selectedCategoryId = "") {
    try {
      const sendCategoryId =
        selectedCategoryId && selectedCategoryId !== "all"
          ? selectedCategoryId
          : "";

      // const secData = await new SectorService().getSectorFilterList();
      const secData = await new SectorService().getFarmFilterList();
      const cateData = await new CategoryService().getCateList();
      const chiData = await new ChildCategoryService().getLBChildCateList(
        sendCategoryId,
      );
      const proData = await new ProductService().getChildCateProApproveList();

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const allowedCategoryIds = sendCategoryId
        ? [Number(sendCategoryId)]
        : [2, 3];

      const cates = (cateData ?? [])
        .filter((cat) => allowedCategoryIds.includes(Number(cat?.id)))
        .map((cat) => ({
          label: cat?.name,
          value: cat?.id,
        }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      setSectors(secs);
      setCategories(cates);
      setChildCategories(chis);
      setProducts(pros);
    } catch (err) {
      console.log(err);
    }
  }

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
        // NEW
        lastPcsClosingBalance: row.pcsClosingBalance ?? 0,
      })),
    );
  };

  useEffect(() => {
    // getAll();
    // getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  useEffect(() => {
    const latestClosingBalances = calculateLastClosingBalances(feedstocks);
    setLastClosingBalances(latestClosingBalances);
  }, [feedstocks]);

  const data = useMemo(
    () =>
      feedstocks?.map((fds) => ({
        ...fds,
        //product: `${fds?.product?.productName}`,
        product: `${fds?.product?.productName} ${fds?.product?.sizeOrWeight}`,
        sector: sectorLabel(fds?.sector),

        sectorCode: toSectorCode(fds?.sector),
      })),

    [feedstocks],
  );
  console.log("Bag Data check", data);

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  // Group the latest closing balances by sector
  const groupedBySector = useMemo(() => {
    const groups = {};
    lastClosingBalances.forEach((item) => {
      if (!groups[item.sector]) {
        groups[item.sector] = [];
      }
      groups[item.sector].push(item);
    });
    return groups;
  }, [lastClosingBalances]);

  // Define separate background and font colors for the tables
  const tableStyles = {
    backgroundColor: "#f0f8ff", // Light blue background (change as needed)
    color: "#333333", // Dark font color (change as needed)
  };

  // Total Latest closingBalance
  const sectorWiseTotalClosingBalance = useMemo(() => {
    const totals = {};
    lastClosingBalances.forEach((item) => {
      if (!totals[item.sector]) {
        totals[item.sector] = 0;
      }
      totals[item.sector] += parseFloat(item.lastClosingBalance) || 0;
    });
    return totals;
  }, [lastClosingBalances]);

  // NEW: Total Latest PCS Closing Balance
  const sectorWiseTotalPcsClosingBalance = useMemo(() => {
    const totals = {};

    lastClosingBalances.forEach((item) => {
      if (!totals[item.sector]) {
        totals[item.sector] = 0;
      }

      totals[item.sector] += parseFloat(item.lastPcsClosingBalance) || 0;
    });

    return totals;
  }, [lastClosingBalances]);

  const handleResetFilters = () => {
    // Clear all filter states

    setFilterSectorId(null);
    setFilterCategoryId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  const handleReload = async () => {
    await getAll(
      filterSector?.value,
      getBirdTableCategoryId() || filterCategory?.value || "",
      filterChildCategory?.value,
      filterProduct?.value,
      start,
      end,
    );
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Live & Cull Bird Stocks"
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
          <label className="form-label">Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={categories}
            value={filterCategory}
            onChange={(selected) => {
              setFilterCategoryId(selected);

              const categoryId = selected?.value || "";

              if (Number(categoryId) === 2) {
                setBirdTableView("live");
              } else if (Number(categoryId) === 3) {
                setBirdTableView("cull");
              }

              getSupplements(categoryId);
            }}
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
              //console.log('Selected ChildCategoryID:', selected?.value);
              setFilterChildCategoryId(selected);
              setChildCategoryId(selected?.value || "");
              setFilterProductId(null); // Reset Product selection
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
        <div>
          <label className="form-label">Start Date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label className="form-label">End Date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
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
                getBirdTableCategoryId() || filterCategory?.value || "",
                filterChildCategory?.value,
                filterProduct?.value,
                start,
                end,
              )
            }
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <div className="flex justify-between">
          <h5 className="mb-4 text-2xl font-semibold"></h5>
          {reloading && <SpinnerSquare />}
          <ReloadButton reloading={reloading} onClick={handleReload} />
        </div>
        <Renderer permissions={[permissions.liveBirdStock.print]}>
          <Link
            to={new QSURL("/_print/lb-stock-print")
              .append("filterSector", filterSector?.value)
              .append("filterCategory", getActivePrintCategoryId())
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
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
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-slate-700 md:flex-row md:items-center md:justify-between">
          <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            Total Stock (Latest Closing Balance)
          </h4>

          <BirdTypePermissionTabs
            permissionBase={permissions.liveBirdStock}
            value={birdTableView}
            onChange={(type) => handleBirdTableView(type)}
          />
        </div>
        {/* NEW: responsive 2-column grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {Object.entries(groupedBySector).map(([sector, group]) => (
            <section
              key={sector}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
            >
              {/* (optional) slim header */}
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-700">
                <h5 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {sector}
                </h5>
                <span className="text-xs font-semibold text-green-600">
                  Total: {sectorWiseTotalClosingBalance[sector] || 0}Kg
                  {" | "}
                  {sectorWiseTotalPcsClosingBalance[sector] || 0} Pcs
                </span>
              </div>

              {/* table body */}
              <div className="p-3">
                <DataTable
                  value={group}
                  showGridlines
                  stripedRows
                  size="small"
                  paginator
                  rows={50}
                  rowsPerPageOptions={[50, 100, 150]}
                  style={tableStyles}
                  className="custom-table text-sm"
                >
                  <Column
                    field="product"
                    header="Product"
                    className="min-w-48 border border-gray-300"
                  />
                  <Column
                    field="lastClosingBalance"
                    header="Closing Balance"
                    className="min-w-20 border border-gray-300"
                    body={(rowData) => (
                      <span style={{ fontWeight: "bold" }}>
                        {rowData.lastClosingBalance} Kg
                      </span>
                    )}
                    footer={
                      <span style={{ fontWeight: "bold", color: "green" }}>
                        Total Closing Balance:{" "}
                        {sectorWiseTotalClosingBalance[sector] || 0}
                      </span>
                    }
                  />
                  {/* NEW: PCS Closing Balance */}
                  <Column
                    field="lastPcsClosingBalance"
                    header="PCS Closing Balance"
                    className="min-w-20 border border-gray-300"
                    body={(rowData) => (
                      <span style={{ fontWeight: "bold" }}>
                        {rowData.lastPcsClosingBalance ?? 0} Pcs
                      </span>
                    )}
                    footer={
                      <span style={{ fontWeight: "bold", color: "green" }}>
                        Total PCS:{" "}
                        {sectorWiseTotalPcsClosingBalance[sector] || 0} Pcs
                      </span>
                    }
                  />
                </DataTable>
              </div>
            </section>
          ))}
        </div>
      </Card>

      <Card>
        <h4 className="mb-4 text-lg font-bold">Live & Cull Bird Stocks</h4>
        <DataTable
          value={data}
          showGridlines
          stripedRows
          size="small"
          paginator
          rows={50}
          className={`custom-table text-sm`}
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
            field="trDate"
            header="Stock Date"
            className="min-w-40 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>
                {dayjs(rowData.trDate).format("MMMM D, YYYY")}
              </span>
            )}
          />
          <Column
            field="opening"
            header="Opening Stock"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>
                {rowData.openingBalance}
              </span>
            )}
          />
          <Column
            field="closingBalance"
            header="Closing Balance"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>
                {rowData.closingBalance} Kg
              </span>
            )}
          />
          {/* NEW: PCS Closing Balance */}
          <Column
            field="pcsClosingBalance"
            header="PCS Closing Balance"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>
                {rowData.pcsClosingBalance ?? 0} Pcs
              </span>
            )}
          />
          {/* <Column
            field="bag"
            header="Bags"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>{rowData.bag} Bag</span>
            )}
          /> */}
          <Column
            field="lockQty"
            header="Lock Qty"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>{rowData.lockQty}</span>
            )}
          />
          {/* NEW: Lock PCS Qty */}
          <Column
            field="lockPcsQty"
            header="Lock PCS Qty"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>
                {rowData.lockPcsQty ?? 0} Pcs
              </span>
            )}
          />
        </DataTable>
      </Card>
    </div>
  );
};

export default LiveBirdStockIndex;
