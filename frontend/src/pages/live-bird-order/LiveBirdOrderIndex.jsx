import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import { HiOutlineNewspaper } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
// New data table
// import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";

import LiveBirdOrderData from "@/components/encaps/live-birds/live-bird/LiveBirdOrderData";
import LiveBirdOrderDetailsTable from "@/components/encaps/live-birds/live-bird/LiveBirdOrderDetailsTable";
import { FiRotateCw } from "react-icons/fi";

// Services
import DealerService from "@/services/DealerService";
import SectorService from "@/services/SectorService";
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import CategoryService from "@/services/CategoryService";

// specific components
import DeleteLiveBirdOrderDialog from "@/components/encaps/live-birds/DeleteLiveBirdOrderDialog";
import UpdateLiveBirdOrderStatus from "@/components/encaps/live-birds/UpdateLiveBirdOrderStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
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
import LbOrderService from "@/services/LbOrderService";
import FeedBookingService from "@/services/FeedBookingService";
import FeedCommissionService from "@/services/FeedCommissionService";
import LabourInfoService from "@/services/LabourInfoService";

import SpinnerSquare from "@/components/common/SpinnerSquare.jsx";
import ReloadButton from "@/components/ui/ReloadButton.jsx";

import BirdTypePermissionTabs, {
  getBirdCategoryId,
} from "@/components/common/BirdTypePermissionTabs";

const LiveBirdOrderIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 50, // Number of rows per page
    page: 0, // Page number (0-based)
    totalRecords: 0, // Total number of records
  });

  console.log("pagination", pagination);

  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);
  const navigate = useNavigate();

  const { width } = useWidth();

  const handleNavigateOrderInvoice = (row) => {
    // if (row?.status?.status !== "approved") {
    //   toast.error("Order must be approved before generating an invoice!");
    //   return;
    // }

    if (
      row?.status?.status !== "approved" &&
      row?.status?.status !== "delivered"
    ) {
      toast.error(
        "Order must be approved or delivered before generating an invoice!",
      );
      return;
    }

    localStorage.setItem("lbOrder", JSON.stringify(row));
    navigate(`/lb-order-invoice?id=${row?.id}`);
  };

  // import "primereact/resources/themes/lara-dark-indigo/theme.css";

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

  // feed order list
  const [feedorders, setFeedOrders] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [reloading, setReloading] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // console.log("darkmode", darkMode);

  console.log("feedorders", feedorders);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [feebookings, setFeedBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [category, setCategory] = useState(null);

  const [birdTableView, setBirdTableView] = useState("");

  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [labInfos, setLabInfos] = useState([]);

  //salesperson
  const [employees, setEmployees] = useState([]);

  const [details, setDetails] = useState(null); // State to store sales order details

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");

  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new LbOrderService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    feedId,
    filterDealer,
    filterBooking,
    filterSalesPoint,
    filterSalesPerson,
    filterCategory,
    filterChildCategory,
    filterProduct,
    filterStatus,
    start,
    end,
    page = 1,
    limit = 50,
  ) {
    setGetLoading(true);
    setReloading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      // const data = await new LbOrderService().getAll(
      const response = await new LbOrderService().getAll(
        feedId,
        filterDealer,
        filterBooking,
        filterSalesPoint,
        filterSalesPerson,
        filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );
      // setFeedOrders(data);
      setFeedOrders(response.mergedData);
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
    setReloading(false);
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
      feedId,
      filterDealer?.value,
      filterBooking?.value,
      filterSalesPoint?.value,
      filterSalesPerson?.value,
      getBirdTableCategoryId() || filterCategory?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
      start,
      end,
      backendPage, // Pass 1-based page to API
      event.rows,
    );
  };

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

    setFilterDealer(null);
    setFilterCategoryId(null);
    setFilterChildCategoryId(null);

    setPagination((prev) => ({
      ...prev,
      first: 0,
      page: 0,
    }));

    await getAll(
      feedId,
      filterDealer?.value || "",
      filterBooking?.value || "",
      filterSalesPoint?.value || "",
      filterSalesPerson?.value || "",
      categoryId,
      filterChildCategory?.value || "",
      filterProduct?.value || "",
      filterStatus || "",
      start,
      end,
      1,
      pagination.rows,
    );
    await getSupplements(categoryId);
  };

  // Helper data

  async function getSupplements(selectedCategoryId = "") {
    try {
      const sendCategoryId =
        selectedCategoryId && selectedCategoryId !== "all"
          ? selectedCategoryId
          : "";

      const fBookData = await new FeedBookingService().getFeedBookList();
      const cateData = await new CategoryService().getCateList();

      // category wise dealer
      const dealData = await new DealerService().getLiveBirdDealList(
        sendCategoryId,
      );

      const secData = await new SectorService().getFarmFilterList();
      const empData = await new EmployeeService().getSalesEmpList();
      const proData = await new ProductService().getChildCateProApproveList();

      // category wise child category
      const chiData = await new ChildCategoryService().getLBChildCateList(
        sendCategoryId,
      );

      const cmData = await new FeedCommissionService().getCommissionList();
      const labData = await new LabourInfoService().getLabInfoList();

      const allowedCategoryIds = sendCategoryId
        ? [Number(sendCategoryId)]
        : [2, 3];

      const cates = (cateData ?? [])
        .filter((cat) => allowedCategoryIds.includes(Number(cat?.id)))
        .map((cat) => ({
          label: cat?.name,
          value: cat?.id,
        }));

      const fbooks = fBookData?.map((fbok) => ({
        label: `(${fbok?.bookingId}) (${fbok?.dealer?.dealerCode}) ${fbok?.dealer?.tradeName}-${fbok?.dealer?.zoneName} `,
        value: fbok?.id,
        secId: fbok?.bookingPoint?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
        dealerGroup: del?.dealerGroup,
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
        value: emp?.employeeId,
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

      const comis = cmData?.map((cmi) => ({
        label: `(${cmi?.commissionNo}) (${cmi?.dealer?.dealerCode}) ${cmi?.dealer?.tradeName} `,
        value: cmi?.id,
      }));

      const lbs = labData?.map((lab) => ({
        label: ` ${lab?.labourName}-${lab?.name}`,
        value: lab?.id,
      }));

      setFeedBookings(fbooks || []);
      setSalesCategories(cates || []);
      setDealers(deals || []);
      setSectors(secs || []);
      setEmployees(emps || []);
      setProducts(pros || []);
      setChildCategories(chis || []);
      setCommissions(comis || []);
      setLabInfos(lbs || []);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    // getAll(
    //   feedId,
    //   filterDealer?.value,
    //   filterBooking?.value,
    //   filterSalesPoint?.value,
    //   filterSalesPerson?.value,
    //   filterCategory?.value,
    //   filterChildCategory?.value,
    //   filterProduct?.value,
    //   filterStatus,
    //   start,
    //   end,
    //   1, // Start with page 1 (1-based)
    //   50,
    // );
    // getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  const data = useMemo(
    () =>
      feedorders?.map((feo) => ({
        ...feo,

        booking: {
          name: `(${feo?.booking?.bookingId}) (${feo?.booking?.dealerCode}) ${feo?.booking?.tradeName}  ${feo?.booking?.zoneName}`,
        },
        saleCategory: feo?.saleCategory?.name,
        dealer: {
          name: `${feo?.dealer?.tradeName} (${feo?.dealer?.dealerCode})`,
          phone: `${feo?.dealer?.phone}`,
        },
        sector: sectorLabel(feo?.sector),

        sectorCode: toSectorCode(feo?.sector),
        description: feo?.sector?.description,
        employeeName: feo?.employeeName || "N/A",
        commission: feo?.commission?.commissionNo,
        labInfo: {
          name: `${feo?.labInfo?.labourName}-${feo?.labInfo?.name}`,
        },
        action: feo?.id,
        status: {
          id: feo?.id,
          status: feo?.status,
        },
        outTransportInfo: `${feo?.outTransportInfo?.driverName || "Null"}, ${
          feo?.outTransportInfo?.driverPhone || "Null"
        }, ${feo?.outTransportInfo?.driverPlace || "Null"}`,
        // othersCost: `${feo?.othersCost?.othersName || ''} ${
        //   feo?.othersCost?.othersMoney || ''
        // }`,
        othersCost: {
          display: `${feo?.othersCost?.othersName || ""} ${
            feo?.othersCost?.othersMoney || ""
          }`,
          original: feo?.othersCost || { othersName: "", othersMoney: 0 },
        },
      })),
    [feedorders],
  );

  // Filtering state
  const [feedId, setFeedId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBooking, setFilterBooking] = useState(null);
  const [filterSalesPoint, setFilterSalesPoint] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
  const [filterCategory, setFilterCategoryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  console.log("filterDealer", filterDealer);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // console.log("data", data);

  const feedInvoiceBodyTemplate = (order) => {
    return (
      <div className="flex items-center justify-center gap-2">
        <Renderer permissions={[permissions.liveBirdOrder.invoiceChallanLb]}>
          <button
            onClick={() => handleNavigateOrderInvoice(order)}
            className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
          >
            <HiOutlineNewspaper size={16} />
          </button>
        </Renderer>

        <LiveBirdOrderDetailsTable rowData={order} />
      </div>
    );
  };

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

  const handleResetFilters = () => {
    // Clear all filter states
    setFeedId("");
    setFilterDealer(null);
    setFilterBooking(null);
    setFilterSalesPoint(null);
    setFilterSalesPerson(null);
    setFilterCategoryId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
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
  };

  const handleReload = async () => {
    setPagination((prev) => ({
      ...prev,
      first: 0,
      page: 0,
    }));

    await getAll(
      feedId,
      filterDealer?.value || "",
      filterBooking?.value || "",
      filterSalesPoint?.value || "",
      filterSalesPerson?.value || "",
      getBirdTableCategoryId() || filterCategory?.value || "",
      filterChildCategory?.value || "",
      filterProduct?.value || "",
      filterStatus || "",
      start,
      end,
      1,
      pagination.rows,
    );
  };

  return (
    <div>
      {/* <h5>Search Live Bird Order</h5> */}
      <SearchFilterCard
        title="Search Live & Cull Bird Order"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Bird Id"
          type="text"
          placeholder={"Bird Id"}
          value={feedId}
          onChange={(e) => setFeedId(e.target.value)}
        />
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
        {/* <div className="">
          <label className="form-label">Booking</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={feebookings}
            value={filterBooking}
            onChange={setFilterBooking}
          />
        </div> */}
        <div className="z-10">
          <label className="form-label">SalesPoint</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterSalesPoint}
            onChange={setFilterSalesPoint}
          />
        </div>
        <div className="">
          <label className="form-label">Sales Person</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={employees}
            value={filterSalesPerson}
            onChange={setFilterSalesPerson}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salescategories}
            value={filterCategory}
            onChange={(selected) => {
              setFilterCategoryId(selected);
              setFilterDealer(null);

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
        <Select
          label={"Status"}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: "Delivered", value: "delivered" },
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
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>
        {/* <div></div> */}
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              // Reset to first page when searching
              setPagination((prev) => ({
                ...prev,
                first: 0,
                page: 0,
              }));
              getAll(
                feedId,
                filterDealer?.value,
                filterBooking?.value,
                filterSalesPoint?.value,
                filterSalesPerson?.value,
                getBirdTableCategoryId() || filterCategory?.value || "",
                filterChildCategory?.value,
                filterProduct?.value,
                filterStatus,
                start,
                end,
                1, // Reset to page 1 (1-based)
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
        <div className="flex justify-between">
          <h5 className="mb-4 text-2xl font-semibold"></h5>
          {reloading && <SpinnerSquare />}
          <ReloadButton reloading={reloading} onClick={handleReload} />
        </div>
        <Renderer permissions={[permissions.liveBirdOrder.print]}>
          <Link
            to={new QSURL("/_print/lb-order-print")
              .append("feedId", feedId)
              .append("filterDealer", filterDealer?.value)
              .append("filterBooking", filterBooking?.value)
              .append("filterSalesPoint", filterSalesPoint?.value)
              .append("filterSalesPerson", filterSalesPerson?.value)
              .append("filterCategory", getActivePrintCategoryId())
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print Bird Order"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.liveBirdOrder.create]}>
          <Link to="/lb-order-create">
            <Button
              text={"Add Bird Order"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>
      {/* {getLoading ? (
        <Loading />
      ) : ( */}
      <>
        <Card>
          {/* <ExportCSV data={feedorders} /> */}

          <div className="mb-4 flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-700 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <ExportCSV data={feedorders} />
            </div>

            <BirdTypePermissionTabs
              permissionBase={permissions.liveBirdOrder}
              value={birdTableView}
              onChange={(type) => handleBirdTableView(type)}
            />
          </div>
          <div className="mt-4">
            <PrimeDataTable
              value={data}
              showGridlines
              stripedRows
              // resizableColumns
              tableStyle={{ minWidth: "50rem" }}
              paginator
              //rows={50}
              rows={pagination.rows}
              first={pagination.first}
              totalRecords={pagination.totalRecords}
              onPage={onPageChange} // Add pagination handler
              lazy // Enable lazy loading
              className={`custom-table text-sm`}
              rowsPerPageOptions={[50, 100, 150, 200]}
              scrollable // Enable scrollable for non-frozen columns
              dataKey="id"
            >
              {/* <Column frozen expander style={{ width: "2em" }} /> */}
              <Column
                // field="salesOrder"
                header="Status"
                className="min-w-32 border border-gray-300"
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.liveBirdOrder.approved]} // Pass permissions
                    status={rowData?.status?.status} // Pass the status
                  >
                    <UpdateLiveBirdOrderStatus
                      onOpen={() => getOne(rowData?.status?.id)} // Fetch details on open
                      label={rowData?.status?.status} // Display the status label
                      details={details} // Pass the fetched details
                      onSuccess={getAll} // Refresh data on success
                    />
                  </Renderer>
                )}
                footer="Status"
                footerClassName="border-0 text-center"
              />
              {/* Frozen Columns */}

              <Column
                field=""
                header="View"
                body={feedInvoiceBodyTemplate}
                className="min-w-20 border border-gray-300"
                frozen={width > 768} // Mark the column as frozen
                footer="Inc/Des"
                footerClassName="border-0 text-center"
              />

              <Column
                field="id"
                header="ID"
                sortable
                className="min-w-16 border border-gray-300"
                frozen={width > 768} // Mark the column as frozen
                footer="ID"
                footerClassName="border-0 text-center"
              />
              <Column
                //field='saleId'
                header="LBID & SPoint"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>S ID: {rowData?.feedId}</span>
                    <br />
                    <span className="text-blue-700 dark:text-blue-400">
                      S Point: {rowData?.sector || "N/A"}
                    </span>
                  </div>
                )}
                frozen={width > 768}
                footer="LBID & SPoint"
                footerClassName="border-0 text-center"
              />
              <Column
                header="S&D Date"
                className="min-w-40 border border-gray-300 font-semibold"
                body={(rowData) => (
                  <div>
                    <span className="text-green-700 dark:text-green-400">
                      IN D: {dayjs(rowData?.invoiceDate).format("DD-MM-YYYY")}
                    </span>
                    <br />
                    <span className="text-purple-700 dark:text-purple-400">
                      DU D: {dayjs(rowData?.dueDate).format("DD-MM-YYYY")}
                    </span>
                  </div>
                )}
                footer="S&D Date"
                footerClassName="border-0 text-center"
              />
              <Column
                field="dealer.name"
                header="Dealer"
                sortable
                className="mx-auto min-w-40 border border-gray-300 text-center"
                footer="Dealer"
                footerClassName="border-0 text-center"
              />

              <Column
                header="Sales Details"
                className="min-w-60 border border-gray-300 text-center"
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.liveBirdOrder.salesDetails]}
                  >
                    <div className="text-center">
                      {/* Feed Details */}
                      {rowData.feed_details?.map((detail, index) => (
                        <div
                          key={`feed-${index}`}
                          className="flex items-start border-b border-gray-300 pb-2 text-center"
                        >
                          <div>
                            <div className="text-center text-xs">
                              {index + 1}.{" "}
                              {detail.product?.productName || "N/A"}:
                            </div>
                            <div className="text-center font-semibold">
                              {detail.pcsQty || "N/A"} Pcs(
                              {detail.qty || "N/A"} {detail.unit?.name || "N/A"}
                              ) * {detail.salePrice || "N/A"} /-
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* lb Returns (Red colored text) */}
                      {rowData.lb_returns?.length > 0 && (
                        <div className="mt-2">
                          <div className="font-semibold text-red-600 underline">
                            Returns
                          </div>
                          {rowData.lb_returns.map((ret, rIndex) => (
                            <div
                              key={`return-${rIndex}`}
                              className="mt-1 text-sm text-red-600"
                            >
                              {rIndex + 1}. {ret.product?.productName || "N/A"}:{" "}
                              {ret.return_qty || "N/A"} kg *{" "}
                              {ret.sale_price || "N/A"} ={" "}
                              {ret.return_amount || "N/A"}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </Renderer>
                )}
                footer="Sales Details"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Due A"
                sortable
                className="min-w-30 border border-gray-300 font-semibold"
                body={(rowData) => {
                  const dueAmount = parseFloat(rowData.dueAmount || 0);
                  const totalReturn = rowData.lb_returns?.reduce((sum, ret) => {
                    return sum + parseFloat(ret.return_amount || 0);
                  }, 0);

                  const result = dueAmount - totalReturn;

                  return (
                    <div className="text-center text-sm">
                      {dueAmount.toFixed(2)}{" "}
                      {totalReturn > 0 && (
                        <>
                          <span className="font-semibold text-red-600">
                            {" "}
                            - {totalReturn.toFixed(2)}
                          </span>
                          {" = "}
                          <span className="font-bold text-green-600">
                            {result.toFixed(2)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                }}
                footer="Due A"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Total A"
                sortable
                className="min-w-30 border border-gray-300 font-semibold"
                body={(rowData) => {
                  const totalAmount = parseFloat(rowData.totalAmount || 0);
                  const totalReturn = rowData.lb_returns?.reduce((sum, ret) => {
                    return sum + parseFloat(ret.return_amount || 0);
                  }, 0);

                  const result = totalAmount - totalReturn;

                  return (
                    <div className="text-center text-sm">
                      {totalAmount.toFixed(2)}{" "}
                      {totalReturn > 0 && (
                        <>
                          <span className="font-semibold text-red-600">
                            {" "}
                            - {totalReturn.toFixed(2)}
                          </span>
                          {" = "}
                          <span className="font-bold text-green-600">
                            {result.toFixed(2)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                }}
                footer="Total A"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                  field='dueAmount'
                  header='Due A'
                  sortable
                  className=' min-w-30 border border-gray-300 font-semibold'
                  footer='Due A'
                  footerClassName='border-0 text-center'
                /> */}
              {/* <Column
                  field='totalAmount'
                  header='Total A'
                  sortable
                  className=' min-w-30 border border-gray-300 font-semibold'
                  footer='Total A'
                  footerClassName='border-0 text-center'
                /> */}
              <Column
                field="paymentStatus"
                header="P Status"
                sortable
                className="min-w-35 border border-gray-300"
                body={(rowData) => {
                  const getStatusClass = (status) => {
                    switch (status) {
                      case "Paid":
                        return "text-green-500 font-semibold";
                      case "Partial":
                        return "text-blue-500 font-semibold";
                      case "Due":
                        return "text-orange-500 font-semibold";
                      case "Reject":
                        return "text-red-500 font-semibold";
                      default:
                        return "text-gray-500";
                    }
                  };

                  return (
                    <span className={getStatusClass(rowData.paymentStatus)}>
                      {rowData.paymentStatus}
                    </span>
                  );
                }}
                footer="Payment Status"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                  field='discountType'
                  header='Dis Type'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Dis Type'
                  footerClassName='border-0 text-center'
                /> */}
              <Column
                field="employeeName"
                header="Sales Person"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Sales Person"
                footerClassName="border-0 text-center"

                // editor={(options) => dropdownEditor(options)}
                // onCellEditComplete={onCellEditComplete}
              />

              {/* <Column
                  field='commission'
                  header='Commission'
                  sortable
                  className='min-w-40 mx-auto text-center border border-gray-300'
                  footer='Commission'
                  footerClassName='border-0 text-center'
                /> */}

              {/* <Column
                  header='Dis & Vat'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>Dis(%): {rowData?.discount || 'N/A'}</span>

                      <br />
                      <span>FDis: {rowData?.fDiscount || 'N/A'}</span>
                      <br />
                      <span>Vat(%): {rowData?.vat || 'N/A'}</span>
                    </div>
                  )}
                  footer='Dis & Vat'
                  footerClassName='border-0 text-center'
                /> */}
              <Column
                header="Dis & Vat"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => {
                  let disSuffix = "";
                  if (rowData?.discountType === "Discount") {
                    disSuffix = "%";
                  } else if (rowData?.discountType === "Flat Discount") {
                    disSuffix = " (F)";
                  }

                  return (
                    <div>
                      <span>
                        Dis:{" "}
                        {rowData?.discount != null
                          ? `${rowData.discount}${disSuffix}`
                          : "N/A"}
                      </span>
                      <br />
                      <span>FDis: {rowData?.fDiscount || "N/A"}</span>
                      <br />
                      <span>Vat(%): {rowData?.vat || "N/A"}</span>
                    </div>
                  );
                }}
                footer="Dis & Vat"
                footerClassName="border-0 text-center"
              />

              {/* <Column
                  field='booking.name'
                  header='Booking'
                  sortable
                  className='min-w-40 border border-gray-300'
                  footer='Booking'
                  footerClassName='border-0 text-center'
                /> */}

              {/* Scrollable Columns */}
              {/* <Column
                  field='saleCategory'
                  header='Category'
                  sortable
                  className='min-w-20 border border-gray-300'
                  footer='Category'
                  footerClassName='border-0 text-center'
                /> */}

              <Column
                header="Type"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>Sale: {rowData?.saleType || "N/A"}</span>
                    <br />
                    <span>Transport: {rowData?.transportType || "N/A"}</span>
                  </div>
                )}
                footer="Type"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Cost"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>Transport: {rowData?.transportCost || "N/A"}</span>
                    <br />
                    {/* <span>Others: {rowData?.othersCost?.display|| 'N/A'}</span>
                     */}
                    <span>
                      Others:{" "}
                      {typeof rowData?.othersCost === "object"
                        ? rowData?.othersCost?.display?.trim()
                          ? rowData?.othersCost?.display
                          : "N/A"
                        : rowData?.othersCost?.trim()
                          ? rowData?.othersCost
                          : "N/A"}
                    </span>

                    <br />
                    <span>Depot: {rowData?.depotCost || "N/A"}</span>
                  </div>
                )}
                footer="Cost"
                footerClassName="border-0 text-center"
              />

              <Column
                field="outTransportInfo"
                //header='Out Transport Info'
                header="Driver Info"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Driver Info"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Address"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>Billing: {rowData?.billingAddress || "N/A"}</span>
                    <br />
                    <span>Delivery: {rowData?.deliveryAddress || "N/A"}</span>
                  </div>
                )}
                footer="Address"
                footerClassName="border-0 text-center"
              />
              <Column
                header="By"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => (
                  <div>
                    {/* <span>Load: {rowData?.labInfo?.name || "N/A"}</span>
                      <br /> */}
                    <span>Transport: {rowData?.transportBy || "N/A"}</span>{" "}
                  </div>
                )}
                footer="By"
                footerClassName="border-0 text-center"
              />
              <Column
                field="note"
                header="Note"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Note"
                footerClassName="border-0 text-center"
              />
              <Column
                field="pOverRideBy"
                // header='pOverRideBy'
                header="Check Person"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Check Person"
                footerClassName="border-0 text-center"
              />
              <Column
                field="isKgSalable"
                header="KG Salable"
                sortable
                className="min-w-40 border border-gray-300 text-center"
                body={(rowData) => (
                  <span
                    className={
                      rowData?.isKgSalable
                        ? "font-semibold text-green-500"
                        : "font-semibold text-red-500"
                    }
                  >
                    {rowData?.isKgSalable ? "Yes" : "No"}
                  </span>
                )}
                footer="KG Salable"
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
                // field="feedOrder"
                header="Action"
                className="min-w-40"
                footer="Action"
                footerClassName="border-0 text-center"
                body={(row) => (
                  <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                    <Renderer permissions={[permissions.liveBirdOrder.update]}>
                      <Link to={`/update-lb-order/${row?.action}`}>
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
                    <Renderer permissions={[permissions.liveBirdOrder.delete]}>
                      <DeleteLiveBirdOrderDialog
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
      </>
      {/* )} */}
    </div>
  );
};
export default LiveBirdOrderIndex;
