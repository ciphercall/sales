import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, { useState, useMemo, useEffect, useCallback } from "react";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import ChicksDeliveryDetailsTable from "@/components/encaps/distributions/distribution/ChicksDeliveryDetailsTable";

// Services
import DealerService from "@/services/DealerService";
import ChicksSaleService from "@/services/ChicksSaleService";
import VehicleService from "@/services/VehicleService";
import { sectorLabel } from "@/services/SectorService";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import useWidth from "@/hooks/useWidth";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import ChildCategoryService from "@/services/ChildCategoryService";
import ProductService from "@/services/ProductService";
import { FiRotateCw } from "react-icons/fi";
import ChicksDeliveryService from "@/services/ChicksDeliveryService";
import RouteService from "@/services/RouteService";
import ChicksDistributionDataTable from "@/pages/distributions/ChicksDistributionDataTable.jsx";
import TodayTotal from "@/pages/distributions/TodayTotal.jsx";
import TailwindPagination from "@/components/others/TailwindPagination.jsx";
import MainPrint from "@/pages/distributions/newPrintForSimple/MainPrint.jsx";

const asBool = (v) => {
  if (v === true || v === false) return v;
  if (typeof v === "string") return v.toLowerCase() === "true";
  if (typeof v === "number") return v === 1;
  return null;
};

const ChicksDeliveryIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 100,
    page: 0,
    totalRecords: 0,
    totalPages: 1,
    sortField: null,
    sortOrder: null,
    multiSortMeta: [],
    filters: null,
  });

  // delivery list
  const [deliveries, setDeliveries] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [selectedRoutes, setSelectedRoutes] = useState([]);
  const { darkMode } = useSelector((state) => state.layout);
  const { width } = useWidth();
  const dispatch = useDispatch();

  const [dealers, setDealers] = useState([]);
  const [roads, setRoads] = useState([]);
  const [chicksorders, setChicksOrders] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [products, setProducts] = useState([]);
  const [pId, setPId] = useState("");
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [details, setDetails] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterSaleOrder, setFilterSaleOrder] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());
  const [isLoading, setIsLoading] = useState(false);

  const switchTheme = (theme) => {
    const existingThemeLink = document.getElementById("theme-link");
    if (existingThemeLink) existingThemeLink.remove();

    const link = document.createElement("link");
    link.id = "theme-link";
    link.rel = "stylesheet";
    link.href = theme;
    document.head.appendChild(link);
  };

  useEffect(() => {
    if (darkMode) {
      switchTheme(
        "https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-dark-indigo/theme.css",
      );
    } else {
      switchTheme(
        "https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-light-indigo/theme.css",
      );
    }
  }, [darkMode]);

  async function getOne(id) {
    try {
      const data = await new ChicksDeliveryService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  const makeQuery = useCallback(
    (page = 1, limit = pagination.rows) => ({
      dealerId: filterDealer?.value || "",
      saleId: filterSaleOrder?.value || "",
      pId: filterProduct?.value || "",
      childCategoryId: filterChildCategory?.value || "",
      routeId: selectedRoutes?.length ? selectedRoutes.map((r) => r.value) : "",
      startDate: start ? dayjs(start).format("YYYY-MM-DD") : "",
      endDate: end ? dayjs(end).format("YYYY-MM-DD") : "",
      status: filterStatus || "",
      limit,
      page,
    }),
    [
      filterDealer,
      filterSaleOrder,
      filterProduct,
      filterChildCategory,
      selectedRoutes,
      start,
      end,
      filterStatus,
      pagination.rows,
    ],
  );

  // // ✅ FIXED FUNCTION
  // const loadDeliveries = useCallback(
  //   async (page = 1, limit = 50, overrides = {}) => {
  //     setIsLoading(true); // show overlay on table
  //     try {
  //       const query = { ...makeQuery(page, limit), ...overrides };
  //       const response = await new ChicksDeliveryService().getAll(query);
  //
  //       setDeliveries(response.mergedData);
  //
  //       setPagination((prev) => ({
  //         ...prev,
  //         totalRecords: response.total,
  //         totalPages: Math.ceil(response.total / limit),
  //         first: (page - 1) * limit,
  //         rows: limit,
  //         page: page - 1,
  //       }));
  //     } catch (err) {
  //       console.error("Error loading deliveries:", err);
  //     } finally {
  //       setIsLoading(false); // hide overlay after data is updated
  //     }
  //   },
  //   [makeQuery],
  // );

  const loadDeliveries = useCallback(
    async (page = 1, limit = 50, overrides = {}) => {
      setIsLoading(true);
      try {
        const query = { ...makeQuery(page, limit), ...overrides };
        const service = new ChicksDeliveryService();
        const response = await service.getAll(query);

        // Defensive checks
        const mergedData = Array.isArray(response?.mergedData)
          ? response.mergedData
          : response?.data || [];

        setDeliveries(mergedData);

        setPagination((prev) => ({
          ...prev,
          totalRecords: response?.total || mergedData.length || 0,
          totalPages: Math.ceil(
            (response?.total || mergedData.length || 1) / limit,
          ),
          first: (page - 1) * limit,
          rows: limit,
          page: page - 1,
        }));
      } catch (err) {
        console.error("Error loading deliveries:", err);
      } finally {
        // ✅ Always executed, even if there's an error
        setIsLoading(false);
      }
    },
    [makeQuery, setIsLoading, setDeliveries, setPagination],
  );

  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const orderData = await new ChicksSaleService().getChicksOrderList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      const rdData = await new RouteService().getRouteActiveList();
      const vhData = await new VehicleService().getAll();

      const deals = (dealData || []).map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const orders = (orderData || []).map((sr) => ({
        label: `(${sr?.chicksId}) (${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}-${sr?.dealer?.phone}-${sr?.dealer?.zoneName}`,
        value: sr?.id,
      }));

      const pros = (proData || []).map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const chis = (chiData || []).map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      const rds = (rdData || []).map((rut) => ({
        label: rut?.name,
        value: rut?.id,
      }));

      const vhs = (vhData || []).map((vhc) => ({
        label: vhc?.vehicleNo,
        value: vhc?.id,
      }));

      setDealers(deals);
      setChicksOrders(orders);
      setProducts(pros);
      setChildCategories(chis);
      setRoads(rds);
      setVehicles(vhs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    loadDeliveries(1, 100);
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const normalizeRow = (row) => {
    const first = row?.deliveries?.[0];
    const base = row?.mainDelivery || first || row;
    const dealer = row?.dealer || base?.dealer;
    const chicks = row?.chicks || base?.chicks;
    const road = row?.road || base?.road;
    const vehicle = row?.vehicle || base?.vehicle;
    const sector = row?.sector || base?.sector;

    return {
      ...row,
      id: row?.id ?? base?.id ?? row?.saleId,
      invoiceDate:
        row?.invoiceDate ?? row?.lastInvoiceDate ?? base?.invoiceDate ?? null,
      deliveryDate: row?.deliveryDate ?? base?.deliveryDate ?? null,
      dealer: {
        name: dealer
          ? `${dealer?.tradeName ?? ""} (${dealer?.dealerCode ?? ""})`
          : "",
      },
      chicks: chicks?.chicksId ?? chicks ?? "",
      sector: sectorLabel(sector, ""),
      road: road?.name ?? road ?? "",
      vehicle:
        typeof vehicle === "object"
          ? (vehicle?.vehicleNo ?? "")
          : (vehicle ?? ""),
      isOurEmployee: row?.isOurEmployee ?? base?.isOurEmployee ?? null,
      outDriverInfo: row?.outDriverInfo ?? base?.outDriverInfo ?? null,
      isOutDriver: row?.isOutDriver ?? base?.isOutDriver ?? null,
      receiverType: row?.receiverType ?? base?.receiverType ?? "",
      recName: row?.recName ?? base?.recName ?? "",
      recPhone: row?.recPhone ?? base?.recPhone ?? "",
      dAddress: row?.dAddress ?? base?.dAddress ?? "",
      hNote: row?.hNote ?? base?.hNote ?? "",
      note: row?.note ?? base?.note ?? "",
      crBy: row?.crBy ?? base?.crBy ?? "",
      appBy: row?.appBy ?? base?.appBy ?? "",
      deliveryBy: row?.deliveryBy ?? base?.deliveryBy ?? "",
      outSideVehicleInfo:
        row?.outSideVehicleInfo ?? base?.outSideVehicleInfo ?? "",
      delivery_details: row?.delivery_details ?? base?.delivery_details ?? [],
      status: {
        id: row?.id ?? base?.id ?? row?.saleId,
        status: row?.status ?? base?.status ?? "pending",
      },
      action: row?.id ?? base?.id ?? row?.saleId,
    };
  };

  const data = useMemo(
    () => (deliveries || []).map(normalizeRow),
    [deliveries],
  );

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  useEffect(() => {
    if (filterChildCategory) {
      setFilterProductId(null);
    }
  }, [filterChildCategory]);

  const handleResetFilters = () => {
    setFilterDealer(null);
    setFilterSaleOrder(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    setSelectedRoutes([]);

    setPagination({
      first: 0,
      rows: 100,
      page: 0,
      totalRecords: 0,
    });

    // fresh load
    loadDeliveries(1, 100, { routeId: "" });
  };

  return (
    <div>
      <h5>Search Chicks Distribution</h5>
      {/* Filters */}
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div className="z-20">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealers}
            value={filterDealer}
            onChange={setFilterDealer}
          />
        </div>

        <div className="z-10">
          <label className="form-label">Chicks Order</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={chicksorders}
            value={filterSaleOrder}
            onChange={setFilterSaleOrder}
          />
        </div>

        <div className="z-10">
          <label className="form-label">Child Category</label>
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
        <div className="z-10">
          <label className="form-label">Road</label>
          <ReactSelect
            isMulti
            className="react-select"
            classNamePrefix="select"
            options={roads}
            value={selectedRoutes}
            onChange={setSelectedRoutes}
          />
        </div>

        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Pending", value: "pending" },
            { label: "Approved", value: "approved" },
            { label: "On-Going", value: "ongoing" },

            { label: "Delivered", value: "delivered" },
            { label: "Declined", value: "cancelled" },
          ]}
          className="my-2"
        />

        <div>
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            placeholder="YYYY-MM-DD"
            options={{
              dateFormat: "Y-m-d",
            }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setStart(date)}
          />
        </div>

        <div>
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            placeholder="YYYY-MM-DD"
            options={{
              dateFormat: "Y-m-d",
            }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setEnd(date)}
          />
        </div>

        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              setPagination((prev) => ({ ...prev, first: 0, page: 0 }));
              loadDeliveries(1, pagination.rows);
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
      {/* Header actions */}
      <div className="my-2 flex flex-wrap justify-end gap-4">
        <Renderer permissions={[permissions.chicksDistribution.read]}>
          <Link to="/chicks-distribution-report">
            <Button
              text="Distribution Report"
              icon="heroicons:chart-bar"
              className={`btn-sm ${secondaryFilterButtonClass}`}
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.chicksDistribution.print]}>
          <Link
            to={new QSURL("/_print/c-delivery-print")
              .append("filterDealer", filterDealer?.value)
              .append("filterSaleOrder", filterSaleOrder?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .append(
                "routeId",
                selectedRoutes?.length
                  ? selectedRoutes.map((r) => r.value).join(",")
                  : "",
              )
              .append("page", (pagination.page ?? 0) + 1) // 1-based
              .append("limit", pagination.rows) // rows per page
              .get()}
          >
            <Button
              text={"Print Delivery"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.chicksDistribution.print]}>
          <Link
            to={new QSURL("/_print/c-hatchery-print")
              .append("filterDealer", filterDealer?.value)
              .append("filterSaleOrder", filterSaleOrder?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .append(
                "routeId",
                selectedRoutes?.length
                  ? selectedRoutes.map((r) => r.value).join(",")
                  : "",
              )
              .append("page", (pagination.page ?? 0) + 1) // 1-based
              .append("limit", pagination.rows) // rows per page
              .get()}
          >
            <Button
              text={"Print Hatchery"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.chicksDistribution.create]}>
          <Link to="/cd-info">
            <Button
              text={"Update Driver Info"}
              icon={"heroicons:pencil-square"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>

      {/* Total Distribution for today */}
      <TodayTotal data={data} />

      {/*  Chicks Distribution Data Table */}
      <ChicksDistributionDataTable
        selectedItems={selectedItems}
        setSelectedItems={setSelectedItems}
        initialData={data}
        setIsLoading={setIsLoading}
        isLoading={isLoading}
        pagination={pagination}
        setPagination={setPagination}
        loadDeliveries={loadDeliveries}
      />

      <TailwindPagination
        pagination={pagination}
        setPagination={setPagination}
        loadDeliveries={loadDeliveries}
      />
    </div>
  );
};

export default ChicksDeliveryIndex;
