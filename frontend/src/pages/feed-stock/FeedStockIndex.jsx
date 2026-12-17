import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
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
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { handleSidebarCollapsed } from "@/store/layout";
import FeedStockService from "@/services/FeedStockService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import QSURL from "@/services/QSURL";
import { Link } from "react-router-dom";
import { FiRotateCw } from "react-icons/fi";
import { sectorLabel } from "@/services/SectorService";

const FeedStockIndex = () => {
  const { width } = useSelector((state) => state.layout);
  const dispatch = useDispatch();

  const [pagination, setPagination] = useState({
    first: 0,
    rows: 200,
    page: 0,
    totalRecords: 0,
  });

  const [feedstocks, setFeedStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  async function getAll(
    filterSector,
    filterChildCategory,
    filterProduct,
    start,
    end,
    page = 1,
    limit = pagination.rows,
  ) {
    setGetLoading(true);
    try {
      const formattedStart = start ? dayjs(start).format("YYYY-MM-DD") : "";
      const formattedEnd = end ? dayjs(end).format("YYYY-MM-DD") : "";

      const res = await new FeedStockService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        formattedStart,
        formattedEnd,
        page,
        limit,
      );

      const stockData = res?.mergedData || [];
      const total = res?.total || 0;
      const latestClosingBalances = res?.latestClosingBalances || [];

      setFeedStocks(stockData);
      setLastClosingBalances(latestClosingBalances);

      setPagination((prev) => ({
        ...prev,
        totalRecords: total,
      }));
    } catch (err) {
      console.log(err);
    } finally {
      setGetLoading(false);
    }
  }

  async function getSupplements() {
    try {
      const secData = await new SectorService().getSectorFilterList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setSectors(secs);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll("", "", "", "", dayjs(), 1, 200);
    getSupplements();

    dispatch(handleSidebarCollapsed(true));
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      feedstocks?.map((fds) => ({
        ...fds,
        product: `${fds?.productName || ""} ${fds?.sizeOrWeight || ""}`,
        sector: fds?.sectorName || "",
      })),
    [feedstocks],
  );

  const filteredProducts = useMemo(() => {
    return products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
  }, [products, filterChildCategory, childCategoryId]);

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

  const tableStyles = {
    backgroundColor: "#f0f8ff",
    color: "#333333",
  };

  const handleResetFilters = () => {
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setStart(null);
    setEnd(dayjs());

    setPagination({
      first: 0,
      rows: 200,
      page: 0,
      totalRecords: 0,
    });

    getAll("", "", "", "", dayjs(), 1, 200);
  };

  return (
    <div>
      <SearchFilterCard
        title="Search Feed Stocks"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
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
            onClick={() => {
              setPagination((prev) => ({
                ...prev,
                first: 0,
                page: 0,
              }));

              getAll(
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                start,
                end,
                1,
                200,
              );
            }}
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

      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.feedStock.print]}>
          <Link
            to={new QSURL("/_print/feed-stock-print")
              .append("filterSector", filterSector?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              // .append("page", (pagination.page || 0) + 1)
              // .append("limit", pagination.rows || 200)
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
        <h4 className="mb-4 text-lg font-bold">
          Total Stock (Latest Closing Balance)
        </h4>

        {Object.entries(groupedBySector).map(([sector, group]) => (
          <div key={sector} className="mb-6">
            <h5 className="text-md mb-2 font-semibold">{sector}</h5>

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
                field="sector"
                header="Sector"
                className="min-w-28 border border-gray-300"
              />

              <Column
                field="product"
                header="Product"
                className="min-w-48 border border-gray-300"
              />

              <Column
                field="bag"
                header="Bags"
                className="min-w-20 border border-gray-300"
                body={(rowData) => (
                  <span style={{ fontWeight: "bold" }}>{rowData.bag} Bag</span>
                )}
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
            </DataTable>
          </div>
        ))}
      </Card>

      <Card>
        <h4 className="mb-4 text-lg font-bold">Feed Stocks</h4>

        <DataTable
          value={data}
          showGridlines
          stripedRows
          size="small"
          paginator
          lazy
          first={pagination.first}
          rows={200}
          totalRecords={pagination.totalRecords}
          className="custom-table text-sm"
          rowsPerPageOptions={[200]}
          onPage={(e) => {
            setPagination((prev) => ({
              ...prev,
              first: e.first,
              rows: e.rows,
              page: e.page,
            }));

            getAll(
              filterSector?.value,
              filterChildCategory?.value,
              filterProduct?.value,
              start,
              end,
              e.page + 1,
              e.rows,
            );
          }}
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
            field="openingBalance"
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

          <Column
            field="bag"
            header="Bags"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>{rowData.bag} Bag</span>
            )}
          />

          <Column
            field="lockQty"
            header="Lock Qty"
            className="min-w-20 border border-gray-300"
            body={(rowData) => (
              <span style={{ fontWeight: "bold" }}>{rowData.lockQty}</span>
            )}
          />
        </DataTable>
      </Card>
    </div>
  );
};

export default FeedStockIndex;
