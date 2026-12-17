import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect, useRef } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
import EffectModal from "@/components/ui/EffectModal";
import { Link, useNavigate } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";

import ChicksBookingData from "@/components/encaps/chicks-bookings/chicks-booking/ChicksBookingData";
import ChicksBookingDetailsTable from "@/components/encaps/chicks-bookings/chicks-booking/ChicksBookingDetailsTable";

import { FiRotateCw } from "react-icons/fi";
// Services
import DealerService from "@/services/DealerService";

// specific components
import DeleteChicksBookingDialog from "@/components/encaps/chicks-bookings/DeleteChicksBookingDialog";
import UpdateChicksBookingStatus from "@/components/encaps/chicks-bookings/UpdateChicksBookingStatus";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import CategoryService from "@/services/CategoryService";
import SectorService from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";

import { DataTable as PrimeDataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { FaEdit, FaEye } from "react-icons/fa";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import useWidth from "@/hooks/useWidth";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import ChicksBookingService from "@/services/ChicksBookingService";
import RouteService from "@/services/RouteService";
import { sectorLabel } from "@/services/SectorService";

const ChicksBookingIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 50, // Number of rows per page
    page: 0, // Page number (0-based)
    totalRecords: 0, // Total number of records
  });
  console.log("pagination", pagination);

  //multi-status
  const [selectedRows, setSelectedRows] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);
  // popover
  const [showBulkPop, setShowBulkPop] = useState(false);
  const bulkBtnRef = useRef(null);
  const bulkPopRef = useRef(null);
  // click–outside to close
  useEffect(() => {
    function onDocClick(e) {
      if (
        showBulkPop &&
        bulkPopRef.current &&
        !bulkPopRef.current.contains(e.target) &&
        bulkBtnRef.current &&
        !bulkBtnRef.current.contains(e.target)
      ) {
        setShowBulkPop(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [showBulkPop]);

  async function applyBulkStatus() {
    if (!selectedRows?.length) {
      toast.warn("Row not select!");
      return;
    }
    if (!bulkStatus) {
      toast.warn("Please status selected!");
      return;
    }
    try {
      setBulkBusy(true);
      const ids = selectedRows.map((r) => r.id);
      await new ChicksBookingService().updateMultiStatus({
        ids,
        status: bulkStatus,
      });
      toast.success(`Updated ${ids.length} rows → ${bulkStatus}`);
      setSelectedRows([]);
      getAll(
        cBookingId,
        filterDealer?.value,
        filterBookingPoint?.value,
        filterChildCategory?.value,
        filterProduct?.value,
        filterBookingPerson?.value,
        filterStatus,
        start,
        end,
        Math.floor(pagination.first / pagination.rows) + 1,
        pagination.rows,
      );
    } catch (e) {
      toast.error(e?.response?.data?.message || "Bulk update failed");
    } finally {
      setBulkBusy(false);
      setShowBulkPop(false);
    }
  }

  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);
  const navigate = useNavigate();
  const { width } = useWidth();

  const switchTheme = (theme) => {
    // Remove any existing theme
    const existingThemeLink = document.getElementById("theme-link");
    if (existingThemeLink) {
      existingThemeLink.remove();
    }

    // Create new link element for the theme
    const link = document.createElement("link");
    link.id = "theme-link";
    link.rel = "stylesheet";
    link.href = theme;
    document.head.appendChild(link); // Append new theme link to the document head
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

  // chicksBooking list
  const [salesbookings, setSalesBookings] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  //  Call init theme like this
  initTheme();

  // console.log("sale bookings", salesbookings);

  // Supplementary form states
  const [dealers, setDealers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookingpoints, setBookingPoints] = useState([]);

  const [employees, setEmployees] = useState([]);

  const [products, setProducts] = useState([]);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  const [details, setDetails] = useState(null); // State to store sales order details

  //Road Name
  const [routes, setRoutes] = useState([]);
  const [routeMap, setRouteMap] = useState(new Map());
  const routeNameById = (id) => {
    if (id === null || id === undefined || id === "") return "N/A";
    const keyS = String(id);
    const keyN = Number(id);
    return routeMap.get(keyS) || routeMap.get(keyN) || "N/A";
  };

  // Async function to fetch sales booking details
  async function getOne(id) {
    try {
      const data = await new ChicksBookingService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    cBookingId,
    filterDealer,
    filterBookingPoint,
    filterChildCategory,
    filterProduct,
    filterBookingPerson,
    filterStatus,
    start,
    end,
    page = 1, // Default to page 1 (1-based)
    limit = 50,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");

      const response = await new ChicksBookingService().getAll(
        cBookingId,
        filterDealer,
        filterBookingPoint,
        filterChildCategory,
        filterProduct,
        filterBookingPerson,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setSalesBookings(data);
      setSalesBookings(response.mergedData);
      setPagination((prev) => ({
        ...prev,
        totalRecords: response.total,
        first: (page - 1) * limit, // Calculate first record (0-based)
        rows: limit,
        page: page - 1, // Store 0-based page for UI
      }));
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  const onPageChange = (event) => {
    // Calculate page number for backend (1-based)
    const backendPage = Math.floor(event.first / event.rows) + 1;

    setPagination({
      ...event,
      first: event.first,
      rows: event.rows,
      page: backendPage - 1, // Store 0-based page for UI
    });

    // Fetch data for the new page (using 1-based page number)
    getAll(
      cBookingId,
      filterDealer?.value,
      filterBookingPoint?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterBookingPerson?.value,
      filterStatus,
      start,
      end,
      backendPage, // Pass 1-based page to API
      event.rows,
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const cateData = await new CategoryService().getCateList();
      const secData = await new SectorService().getSectorTypeFilterList();
      // const empData = await new EmployeeService().getSalesEmpList();
      const empData = await new EmployeeService().withoutProductionFarm();

      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName}(${del?.dealerCode})-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
        value: del?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.id,
      }));

      const pros = proData?.map((pro) =>
        //console.log('Product ss:', pro),
        // console.log(
        //   'Product childCateId:',
        //   pro?.childCategoryId || 'No childCategory'
        // ),
        ({
          label: pro?.productName,
          value: pro?.id,
          childCateId: pro?.childCategoryId,
          childCateName: pro?.childCategoryName,
        }),
      );

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setDealers(deals);
      setCategories(cates);
      setBookingPoints(secs);
      setEmployees(emps);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }
  // Runs once, to get data
  useEffect(() => {
    getAll(
      cBookingId,
      filterDealer?.value,
      filterBookingPoint?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterBookingPerson?.value,
      filterStatus,
      start,
      end,
      1, // Start with page 1 (1-based)
      50,
    );
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  //Road Name
  useEffect(() => {
    (async () => {
      try {
        const rs = await new RouteService().getAll();
        const list = Array.isArray(rs) ? rs : (rs?.data ?? []);
        setRoutes(list);

        const m = new Map();
        list.forEach((r) => {
          m.set(String(r.id), r.name);
          m.set(Number(r.id), r.name);
        });
        setRouteMap(m);
      } catch (e) {
        console.error("Failed to load routes", e);
      }
    })();
  }, []);

  const data = useMemo(
    () =>
      salesbookings?.map((cbo) => ({
        ...cbo,

        dealer: {
          name: `${cbo?.dealer?.tradeName}(${cbo?.dealer?.dealerCode})-${cbo?.dealer?.phone}-${cbo?.dealer?.zoneName}`,
        },
        category: cbo?.category?.name,
        bookingPoint: cbo?.bookingPoint?.name,
        employee: {
          name: `${cbo?.employee?.employeeName || "-"}`,
        },
        commission: cbo?.commission?.commissionNo,
        cPrice: cbo?.cPrice?.id,
        action: cbo?.id,
        status: {
          id: cbo?.id,
          status: cbo?.status,
        },
        deliveryDetails: Array.isArray(cbo?.deliveryDetails)
          ? cbo.deliveryDetails
          : cbo.deliveryDetails
            ? [cbo.deliveryDetails]
            : [],
      })),
    [salesbookings],
  );

  // Filtering state
  const [cBookingId, setBookingId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBookingPoint, setFilterBookingPoint] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterBookingPerson, setFilterBookingPerson] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  //Filter Childcategory to Product
  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  useEffect(() => {
    if (filterChildCategory) {
      setFilterProductId(null);
    }
  }, [filterChildCategory]);

  const rowExpansionTemplate = (data) => {
    return <ChicksBookingDetailsTable rowData={data} />;
  };
  const handleResetFilters = () => {
    // Clear all filter states
    setBookingId("");
    setFilterDealer(null);
    setFilterBookingPoint(null);
    setFilterChildCategoryId(null);
    setChildCategoryId("");
    setFilterProductId(null);
    setFilterBookingPerson(null);
    setFilterStatus("");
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

  return (
    <div>
      <SearchFilterCard
        title="Search Chicks Bookings"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Booking Id"
          type="text"
          placeholder={"Booking Id"}
          value={cBookingId}
          onChange={(e) => setBookingId(e.target.value)}
        />
        <div className="z-10">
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
          <label className="form-label">BookingPoint</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={bookingpoints}
            value={filterBookingPoint}
            onChange={setFilterBookingPoint}
          />
        </div>

        <div className="">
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
        <div className="">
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
          <label className="form-label">Booking Person</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={employees}
            value={filterBookingPerson}
            onChange={setFilterBookingPerson}
          />
        </div>
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Approved", value: "approved" },
            { label: "Declined", value: "declined" },
            { label: "Pending", value: "pending" },
          ]}
          className="my-2"
        />
        <div className="">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            placeholder="YY-MM-DD"
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-2 text-sm hover:border-gray-400"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-2 text-sm hover:border-gray-400"
            placeholder="YY-MM-DD"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div></div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          {/* Search Button */}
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
                cBookingId,
                filterDealer?.value,
                filterBookingPoint?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterBookingPerson?.value,
                filterStatus,
                start,
                end,
                1,
                pagination.rows,
              );
            }}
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
        <Renderer permissions={[permissions.chicksBooking.print]}>
          <Link
            to={new QSURL("/_print/chicks-booking-print")
              .append("cBookingId", cBookingId)
              .append("filterDealer", filterDealer?.value)
              .append("filterBookingPoint", filterBookingPoint?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterBookingPerson", filterBookingPerson?.value)
              .append("filterStatus", filterStatus)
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
        <Renderer permissions={[permissions.chicksBooking.create]}>
          <Link to="/chicks-booking-create">
            <Button
              text={"Add Chicks Booking"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>

      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          {/* <ExportCSV data={salesbookings} /> */}
          {/* Toolbar */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ExportCSV data={salesbookings} />
            </div>
            <div className="relative ml-auto">
              <button
                ref={bulkBtnRef}
                type="button"
                onClick={() => setShowBulkPop((s) => !s)}
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                title="Multi status"
              >
                <Icon
                  icon="heroicons-outline:adjustments-horizontal"
                  className="mr-2 h-4 w-4"
                />
                Multi
                {selectedRows.length > 0 && (
                  <span className="ml-2 rounded-full bg-slate-200 px-2 text-xs dark:bg-slate-600">
                    {selectedRows.length}
                  </span>
                )}
              </button>

              {showBulkPop && (
                <div
                  ref={bulkPopRef}
                  className="absolute right-0 z-[60] mt-2 w-[220px] rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-800"
                >
                  {[
                    {
                      label: "Approved",
                      value: "approved",
                      dot: "bg-emerald-500",
                    },
                    { label: "Pending", value: "pending", dot: "bg-amber-500" },
                    {
                      label: "Declined",
                      value: "declined",
                      dot: "bg-rose-500",
                    },
                  ].map((opt) => {
                    const active = bulkStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setBulkStatus(opt.value)}
                        className={[
                          "mb-1 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left",
                          active
                            ? "bg-primary-50 text-primary-700 dark:bg-primary-500/10 dark:text-primary-300"
                            : "hover:bg-slate-50 dark:hover:bg-slate-700/40",
                        ].join(" ")}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${opt.dot}`}
                          />
                          <span className="text-sm">{opt.label}</span>
                        </span>
                        {active && (
                          <Icon icon="heroicons:check" className="h-5 w-5" />
                        )}
                      </button>
                    );
                  })}

                  <div className="mt-2 rounded-md bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-700/40 dark:text-slate-300">
                    Rows: <b>{selectedRows.length}</b> &nbsp;•&nbsp; Status:{" "}
                    <b>{bulkStatus || "—"}</b>
                  </div>

                  <Button
                    className="mt-2 w-full bg-primary-500"
                    onClick={applyBulkStatus}
                    isLoading={bulkBusy}
                    disabled={bulkBusy || !selectedRows.length || !bulkStatus}
                  >
                    <Icon
                      icon="heroicons:check-badge"
                      className="mr-1 h-5 w-5"
                    />{" "}
                    Apply
                  </Button>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4">
            <PrimeDataTable
              value={data}
              showGridlines
              stripedRows
              // resizableColumns
              tableStyle={{ minWidth: "50rem" }}
              paginator
              //rows={25}
              rows={pagination.rows}
              first={pagination.first}
              totalRecords={pagination.totalRecords}
              onPage={onPageChange} // Add pagination handler
              lazy // Enable lazy loading
              //className={`custom-table text-sm`}
              className="custom-table text-xs leading-tight"
              rowsPerPageOptions={[25, 50, 75, 100]}
              scrollable // Enable scrollable for non-frozen columns
              scrollHeight="800px" // Set the height of the scrollable area with a fixed header
              //frozenWidth="250px" // Set width for the frozen section
              dataKey="id"
              selection={selectedRows}
              //onSelectionChange={(e) => setSelectedRows(e.value)}
              onSelectionChange={(e) => {
                setSelectedRows(e.value);
                if (e.value.length > 0) {
                  setShowBulkPop(true);
                } else {
                  setShowBulkPop(false);
                }
              }}
            >
              {/* <Column frozen expander style={{ width: '2em' }} /> */}
              {/* Frozen Columns */}
              <Column
                selectionMode="multiple"
                headerStyle={{ width: "3rem" }}
                bodyStyle={{ textAlign: "center" }}
                frozen={width > 768}
              />
              <Column
                header="Status&BD"
                className="min-w-32 border border-gray-300"
                frozen={width > 768}
                bodyClassName="!p-0"
                headerClassName="!py-0"
                footer="Status&BD"
                footerClassName="border-0 text-center"
                body={(rowData) => (
                  <div className="flex flex-col items-center gap-1 py-1">
                    {/* CBD content (what you previously rendered in the CBD column) */}
                    {rowExpansionTemplate(rowData)}
                    {/* Status button */}
                    <Renderer
                      permissions={[permissions.chicksBooking.approved]} // Pass permissions
                      status={rowData?.status?.status} // Pass the status
                    >
                      <UpdateChicksBookingStatus
                        onOpen={() => getOne(rowData?.status?.id)} // Fetch details on open
                        label={rowData?.status?.status} // Display the status label
                        details={details} // Pass the fetched details
                        onSuccess={getAll} // Refresh data on success
                      />
                    </Renderer>
                  </div>
                )}
              />
              {/* <Column
                header="Status"
                className="min-w-32 border border-gray-300"
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.chicksBooking.approved]} // Pass permissions
                    status={rowData?.status?.status} // Pass the status
                  >
                    <UpdateChicksBookingStatus
                      onOpen={() => getOne(rowData?.status?.id)} // Fetch details on open
                      label={rowData?.status?.status} // Display the status label
                      details={details} // Pass the fetched details
                      onSuccess={getAll} // Refresh data on success
                    />
                  </Renderer>
                )}
                footer="Status"
                footerClassName="border-0 text-center"
                frozen={width > 768}
              /> */}
              {/* <Column
                header="CBD"
                footer="CBD"
                body={rowExpansionTemplate}
                frozen={width > 768}
              /> */}
              {/* <Column
                field="id"
                header="ID"
                sortable
                className="min-w-16 border border-gray-300"
                frozen={width > 768} // Mark the column as frozen
                footer="ID"
                footerClassName="border-0 text-center"
              /> */}
              <Column
                header="BID & BPoint"
                sortable
                className="min-w-48 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>B ID: {rowData?.cBookingId}</span>
                    <br />
                    <span className="text-blue-700 dark:text-blue-400">
                      B Point: {rowData?.bookingPoint || "N/A"}
                    </span>
                  </div>
                )}
                frozen={width > 768} // Mark the column as frozen
                footer="BID & BPoint"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Bok&Inv Date"
                className="min-w-40 border border-gray-300 font-semibold"
                body={(rowData) => (
                  <div>
                    <span className="text-purple-700 dark:text-purple-400">
                      B D: {dayjs(rowData?.bookingDate).format("DD-MM-YYYY")}
                    </span>
                    <br />
                    <span className="text-green-700 dark:text-green-400">
                      IN D: {dayjs(rowData?.invoiceDate).format("DD-MM-YYYY")}
                    </span>
                  </div>
                )}
                footer="Bok&Inv Date"
                footerClassName="border-0 text-center"
              />
              <Column
                field="dealer.name"
                header="Dealer"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Booking"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Sale Booking Details"
                className="min-w-48 border border-gray-300 text-center"
                body={(rowData) => (
                  <div className="text-center">
                    {rowData.chicks_bookings?.map((detail, index) => (
                      <div
                        key={index}
                        className="flex items-start border-b border-gray-300 pb-2 text-center"
                      >
                        <div>
                          <div className="text-center text-xs">
                            {index + 1}. {detail.product?.productName || "N/A"}:
                          </div>
                          <div className="text-center font-semibold">
                            ({detail.bQty || "N/A"}) *{" "}
                            {detail.salePrice || "N/A"} /-
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                footer="Sale Booking Details"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                field='commission'
                header='C ID'
                sortable
                className='min-w-40 mx-auto text-center border border-gray-300'
                footer='C Id'
                footerClassName='border-0 text-center'
              /> */}
              {/* <Column
                field='cPrice'
                header='C Price'
                sortable
                className='min-w-40 mx-auto text-center border border-gray-300'
                footer='C Price'
                footerClassName='border-0 text-center'
              /> */}
              <Column
                field="advanceAmount"
                header="Advance Amount"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Advance Amount"
                footerClassName="border-0 text-center"
              />
              <Column
                field="totalAmount"
                header="T Amount"
                sortable
                className="min-w-40 border border-gray-300"
                footer="T Amount"
                footerClassName="border-0 text-center"
              />
              <Column
                field="discount"
                header="Dis(%)"
                sortable
                className="min-w-30 border border-gray-300"
                footer="Dis(%)"
                footerClassName="border-0 text-center"
              />
              <Column
                field="employee.name"
                header="Sales Person"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Sales Person"
                footerClassName="border-0 text-center"
              />
              <Column
                field="bookingType"
                header="B Type"
                sortable
                className="min-w-30 border border-gray-300"
                footer="B Type"
                footerClassName="border-0 text-center"
              />
              <Column
                field="isBookingMoney"
                header="Is B Money"
                sortable
                wrap={true}
                width="9.5rem"
                body={(rowData) => (
                  <span>
                    {rowData.isBookingMoney?.toLowerCase() === "true"
                      ? "Booking Money"
                      : "Not Booking Money"}
                  </span>
                )}
                className="min-w-40 border border-gray-300"
                footer="Is B Money"
                footerClassName="border-0 text-center"
              />
              <Column
                field="isMultiDelivery"
                header="Is Multi Delivery"
                sortable
                wrap={true}
                width="9.5rem"
                body={(rowData) => (
                  <span>
                    {rowData.isMultiDelivery?.toLowerCase() === "true"
                      ? "Multi Delivery"
                      : "Not Multi Delivery"}
                  </span>
                )}
                className="min-w-40 border border-gray-300"
                footer="Is Multi Delivery"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                header='Delivery Info'
                className='min-w-48 border border-gray-300'
                body={(rowData) =>
                  rowData.deliveryDetails.length > 0 ? (
                    <ul className='list-disc list-inside'>
                      {rowData.deliveryDetails.map((dd, index) => (
                        <li key={index}>
                          <div>
                            <strong>Name:</strong> {dd?.name || 'N/A'}
                          </div>
                          <div>
                            <strong>Phone:</strong> {dd?.phone}
                          </div>
                          <div>
                            <strong>Road:</strong> {dd?.roadNo || 'N/A'}
                          </div>
                          <div>
                            <strong>Address:</strong> {dd?.address}
                          </div>
                          <div>
                            <strong>Product:</strong> {dd?.productDetails}
                          </div>
                          {index !== rowData.deliveryDetails.length - 1 && (
                            <hr />
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className='text-gray-500 italic'>
                      No delivery info
                    </span>
                  )
                }
                footer='Delivery Info'
                footerClassName='border-0 text-center'
              /> */}
              <Column
                header="Delivery Info"
                className="min-w-48 border border-gray-300 text-sm"
                body={(rowData) =>
                  rowData.deliveryDetails.length > 0 ? (
                    <ul className="m-0 list-none space-y-2 p-0">
                      {rowData.deliveryDetails.map((dd, index) => (
                        <li key={index}>
                          <div>
                            <strong>Name:</strong> {dd?.name || "N/A"}
                          </div>
                          <div>
                            <strong>Phone:</strong> {dd?.phone}
                          </div>
                          <div>
                            <strong>Road:</strong> {routeNameById(dd?.roadNo)}
                          </div>
                          <div>
                            <strong>Address:</strong> {dd?.address}
                          </div>
                          <div>
                            <strong>Product:</strong> {dd?.productDetails}
                          </div>
                          {index !== rowData.deliveryDetails.length - 1 && (
                            <hr className="my-2 border-gray-500" />
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-sm italic text-gray-500">
                      No delivery info
                    </span>
                  )
                }
                footer="Delivery Info"
                footerClassName="border-0 text-center"
              />

              {/* <Column
                field='discountType'
                header='Discount Type'
                sortable
                className=' min-w-40 border border-gray-300'
                footer='Discount Type'
                footerClassName='border-0 text-center'
              /> */}

              <Column
                field="note"
                header="Note"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Note"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Auth By"
                className="min-w-40 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span className="text-purple-700 dark:text-purple-400">
                      C: {rowData?.crBy}
                    </span>
                    <br />
                    <span className="text-green-700 dark:text-green-400">
                      A: {rowData?.appBy}
                    </span>
                  </div>
                )}
                footer="Auth By"
                footerClassName="border-0 text-center"
              />

              <Column
                header="Action"
                className="min-w-40"
                footer="Action"
                footerClassName="border-0 text-center"
                body={(row) => (
                  <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                    <Renderer permissions={[permissions.chicksBooking.read]}>
                      <Link to={`/chicks-booking-details/${row?.action}`}>
                        <Tooltip
                          content="View"
                          className="max-w-5xl"
                          placement="top"
                          arrow
                          animation="shift-away"
                          theme="success"
                        >
                          <button
                            type="button"
                            className={`action-btn bg-success-600 p-0.5 text-white`}
                          >
                            <FaEye color="white" size={15} />
                          </button>
                        </Tooltip>
                      </Link>
                    </Renderer>
                    <Renderer permissions={[permissions.chicksBooking.update]}>
                      <Link to={`/update-chicks-booking/${row?.action}`}>
                        <Tooltip
                          content="Update"
                          placement="top"
                          arrow
                          animation="shift-away"
                          theme="warning"
                        >
                          <button
                            type="button"
                            className={`action-btn bg-warning-600 p-0.5`}
                          >
                            <FaEdit size={14} color="white" />
                          </button>
                        </Tooltip>
                      </Link>
                    </Renderer>
                    <Renderer permissions={[permissions.chicksBooking.delete]}>
                      <DeleteChicksBookingDialog
                        id={row?.action}
                        onSuccess={getAll}
                        name={""}
                      />
                    </Renderer>
                  </div>
                )}
              />
            </PrimeDataTable>
          </div>
        </Card>
      )}
    </div>
  );
};
export default ChicksBookingIndex;
