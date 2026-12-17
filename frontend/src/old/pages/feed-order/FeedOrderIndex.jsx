// General imports
import React, { useState, useMemo, useEffect } from "react";
import { HiOutlineNewspaper } from "react-icons/hi";
import Card from "@/old/components/ui/Card.jsx";
import Icon from "@/old/components/ui/Icon.jsx";
import Tooltip from "@/old/components/ui/Tooltip.jsx";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Loading from "@/old/components/Loading.jsx";
import Button from "@/old/components/ui/Button.jsx";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
// New data table
// import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/old/components/ui/data-table-component/CustomTheme.js";
//  for CSV
import ExportCSV from "@/old/components/ui/data-table-component/ExportCSV.jsx";

import FeedOrderData from "@/old/components/encaps/feed-orders/feed-order/FeedOrderData.jsx";
import FeedOrderDetailsTable from "@/old/components/encaps/feed-orders/feed-order/FeedOrderDetailsTable.jsx";
import { FiRotateCw } from "react-icons/fi";

// Services
import DealerService from "@/services/DealerService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel, toSectorCode } from "@/services/SectorService.js";
import EmployeeService from "@/services/EmployeeService.js";
import CategoryService from "@/services/CategoryService.js";

// specific components
import DeleteFeedOrderDialog from "@/old/components/encaps/feed-orders/DeleteFeedOrderDialog.jsx";
import UpdateFeedOrderStatus from "@/old/components/encaps/feed-orders/UpdateFeedOrderStatus.jsx";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL.js";
import { DataTable as PrimeDataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { FaEdit, FaEye } from "react-icons/fa";
// import "primereact/resources/themes/lara-light-indigo/theme.css";
// import "primereact/resources/themes/lara-dark-indigo/theme.css";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import useWidth from "@/old/hooks/useWidth.js";
import ProductService from "@/services/ProductService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import FeedOrderService from "@/services/FeedOrderService.js";
import FeedBookingService from "@/services/FeedBookingService.js";
import FeedCommissionService from "@/services/FeedCommissionService.js";
import LabourInfoService from "@/services/LabourInfoService.js";

const FeedOrderIndex = () => {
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

  // const handleNavigateOrderInvoice = (row) => {
  //   // console.log("row", row);
  //   localStorage.setItem('feedOrder', JSON.stringify(row));
  //   navigate(`/old-feed-sales/feed-order-invoice?id=${row?.id}`);
  // };

  const handleNavigateOrderInvoice = (row) => {
    if (row?.status?.status !== "approved") {
      toast.error("Order must be approved before generating an invoice!");
      return;
    }

    localStorage.setItem("feedOrder", JSON.stringify(row));
    navigate(`/old-feed-sales/feed-order-invoice?id=${row?.id}`);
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
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // console.log("darkmode", darkMode);

  console.log("feedorders", feedorders);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [feebookings, setFeedBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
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

  //
  const [approvedOrdersCount, setApprovedOrdersCount] = useState(0);
const [uniqueSellingDealers, setUniqueSellingDealers] = useState(0);

  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new FeedOrderService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    feedId,
    zoneId,
    filterDealer,
    filterBooking,
    filterSalesPoint,
    filterSalesPerson,
    filterChildCategory,
    filterProduct,
    filterStatus,
    start,
    end,
    page = 1,
    limit = 50,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      // const data = await new FeedOrderService().getAll(
      const response = await new FeedOrderService().getAll(
        feedId,
        zoneId,
        filterDealer,
        filterBooking,
        filterSalesPoint,
        filterSalesPerson,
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
      setApprovedOrdersCount(response.approvedOrdersCount ?? 0);
      setUniqueSellingDealers(response.uniqueSellingDealers ?? 0);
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
      feedId,
      filterZone?.value || "",
      filterDealer?.value,
      filterBooking?.value,
      filterSalesPoint?.value,
      filterSalesPerson?.value,
      filterChildCategory?.value,
      filterProduct?.value,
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
      const fBookData = await new FeedBookingService().getFeedBookList();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getFeedDealList();
      //const secData = await new SectorService().getSalesPointList();
      //const secData = await new SectorService().getSectorFilterList();
      const secData = await new SectorService().getSalesPointFilterList();
      const empData = await new EmployeeService().getSalesEmpList();

      const proData = await new ProductService().getChildCateProApproveList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();
      const cmData = await new FeedCommissionService().getCommissionList();
      const labData = await new LabourInfoService().getLabInfoList();

      const fbooks = fBookData?.map((fbok) => ({
        label: `(${fbok?.bookingId}) (${fbok?.dealer?.dealerCode}) ${fbok?.dealer?.tradeName}-${fbok?.dealer?.zoneName} `,
        value: fbok?.id,
        secId: fbok?.bookingPoint?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      // const deals = dealData?.map((del) => ({
      //   label: `${del?.tradeName} (${del?.dealerCode})`,
      //   value: del?.id,
      // }));

      const deals = dealData?.map((del) => {
        const zoneName =
          del?.zoneName ||
          del?.zone?.zoneName ||
          "";

        return {
          label: `${del?.tradeName} — ${zoneName || "No Zone"} (${del?.dealerCode})`,
          value: del?.id,

          zoneId: del?.zoneId ?? del?.zone?.id ?? null,
          zoneName,
        };
      }) || [];


      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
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
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      const comis = cmData?.map((cmi) => ({
        label: `(${cmi?.commissionNo}) (${cmi?.dealer?.dealerCode}) ${cmi?.dealer?.tradeName} `,
        //label: cmi?.commissionNo,
        value: cmi?.id,
      }));
      const lbs = labData?.map((lab) => ({
        // label: lab?.labourName,
        label: ` ${lab?.labourName}-${lab?.name}`,
        value: lab?.id,
      }));

      setFeedBookings(fbooks);
      setSalesCategories(cates);
      setDealers(deals);
      setSectors(secs);
      setEmployees(emps);
      setProducts(pros);
      setChildCategories(chis);
      setCommissions(comis);
      setLabInfos(lbs);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(
      feedId,
      filterZone?.value || "",
      filterDealer?.value,
      filterBooking?.value,
      filterSalesPoint?.value,
      filterSalesPerson?.value,
      filterChildCategory?.value,
      filterProduct?.value,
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

  const data = useMemo(
    () =>
      feedorders?.map((feo) => ({
        ...feo,

        booking: {
          name: `(${feo?.booking?.bookingId}) (${feo?.booking?.dealerCode}) ${feo?.booking?.tradeName}  ${feo?.booking?.zoneName}`,
        },
        saleCategory: feo?.saleCategory?.name,
        dealer: {
          name: `${feo?.dealer?.tradeName} (${feo?.dealer?.dealerCode})—${feo?.dealer?.zoneName || "No Zone"}`,
          phone: `${feo?.dealer?.phone}`,
         //zoneName: feo?.dealer?.zoneName || "",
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
  // Form state
  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [saleType, setSaleType] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [commissionId, setCommissionId] = useState("");
  const [transportType, setTransportType] = useState("");
  const [loadBy, setLoadBy] = useState("");
  const [transportBy, setTransportBy] = useState("");
  const [outTransportInfo, setOutTransportInfo] = useState("");
  const [dueAmount, setDueAmount] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [discount, setDiscount] = useState("");
  const [discountType, setDiscountType] = useState("");
  const [fDiscount, setFDiscount] = useState("");
  const [vat, setVat] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState("");
  const [transportCost, setTransportCost] = useState("");
  const [othersCost, setOthersCost] = useState("");
  const [depotCost, setDepotCost] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [feedId, setFeedId] = useState("");
  const [filterZone, setFilterZone] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBooking, setFilterBooking] = useState(null);
  const [filterSalesPoint, setFilterSalesPoint] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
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

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("bookingId", bookingId);
      payload.append("saleCategoryId", saleCategoryId);
      payload.append("dealerId", dealerId);
      payload.append("salesPointId", salesPointId);
      payload.append("saleType", saleType);
      payload.append("salesPerson", salesPerson);
      payload.append("commissionId", commissionId);
      payload.append("transportType", transportType);
      payload.append("loadBy", loadBy);
      payload.append("transportBy", transportBy);
      payload.append("outTransportInfo", outTransportInfo);
      payload.append("dueAmount", dueAmount);
      payload.append("totalAmount", totalAmount);
      payload.append("discount", discount);
      payload.append("discountType", discountType);
      payload.append("fDiscount", fDiscount);
      payload.append("vat", vat);
      payload.append("invoiceDate", invoiceDate);
      payload.append("dueDate", dueDate);
      payload.append("note", note);
      payload.append("pOverRideBy", pOverRideBy);
      payload.append("transportCost", transportCost);
      payload.append("othersCost", othersCost);
      payload.append("depotCost", depotCost);
      payload.append("paymentStatus", paymentStatus);
      payload.append("billingAddress", billingAddress);
      payload.append("deliveryAddress", deliveryAddress);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new FeedOrderService().create(payload);

      const msg = "Feed Order added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setBookingId("");
      saleCategoryId("");
      setDealerId("");
      setSalesPointId("");
      setSaleType("");
      setSalesPerson("");
      setCommissionId("");
      setTransportType("");
      setLoadBy("");
      setTransportBy("");
      setOutTransportInfo("");
      setDueAmount("");
      setTotalAmount("");
      setDiscount("");
      setDiscountType("");
      setFDiscount("");
      setVat("");
      setInvoiceDate("");
      setDueDate("");
      setNote("");
      setPOverRideBy("");
      setTransportCost("");
      setOthersCost("");
      setDepotCost("");
      setPaymentStatus("");
      setBillingAddress("");
      setDeliveryAddress("");
      setCrBy("");
      setAppBy("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(
        err?.message || err?.response?.data?.message || "Something went wrong!",
      );
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  const feedInvoiceBodyTemplate = (order) => {
    return (
      <div className="flex items-center justify-center gap-2">
        <Renderer permissions={[permissions.feedOrder.invoiceChallanFeed]}>
          <button
            onClick={() => handleNavigateOrderInvoice(order)}
            className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
          >
            <HiOutlineNewspaper size={16} />
          </button>
        </Renderer>

        <FeedOrderDetailsTable rowData={order} />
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
    setFilterZone(null);
    setFilterDealer(null);
    setFilterBooking(null);
    setFilterSalesPoint(null);
    setFilterSalesPerson(null);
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

  //

const zoneOptions = useMemo(() => {
  const map = new Map();

  dealers.forEach((dealer) => {
    if (dealer.zoneId == null) return;

    const id = String(dealer.zoneId);

    if (!map.has(id)) {
      map.set(id, {
        value: dealer.zoneId,
        label: dealer.zoneName || `Zone ${id}`,
      });
    }
  });

  return [...map.values()].sort((a, b) =>
    a.label.localeCompare(b.label)
  );
}, [dealers]);

const zoneWiseDealers = useMemo(() => {
  if (!filterZone?.value) {
    return dealers;
  }

  return dealers.filter(
    (dealer) =>
      String(dealer.zoneId) ===
      String(filterZone.value)
  );
}, [dealers, filterZone]);


  return (
    <div>
      <h4>Search Feed Order</h4>
      <div className="my-4 grid grid-cols-1 gap-2 running-filter-border rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-6">
        <Textinput
          label="Feed Id"
          type="text"
          placeholder={"Feed Id"}
          value={feedId}
          onChange={(e) => setFeedId(e.target.value)}
        />

      <div className="z-30">
        <label className="form-label">Zone</label>

        <ReactSelect
          className="react-select"
          classNamePrefix="select"
          placeholder="All Zones"
          options={zoneOptions}
          value={filterZone}
          isSearchable
          isClearable
          onChange={(selected) => {
            setFilterZone(selected);
            setFilterDealer(null);
          }}
        />
      </div>

        <div className="z-20">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            //options={dealers}
            options={zoneWiseDealers}
            value={filterDealer}
            onChange={setFilterDealer}
          />
        </div>
        <div className="">
          <label className="form-label">Booking</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={feebookings}
            value={filterBooking}
            onChange={setFilterBooking}
          />
        </div>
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
<div></div>
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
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
                filterZone?.value || "",
                filterDealer?.value,
                filterBooking?.value,
                filterSalesPoint?.value,
                filterSalesPerson?.value,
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
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-br focus:outline-none focus:ring-4 focus:ring-purple-300 dark:focus:ring-purple-800"
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </div>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.feedOrder.print]}>
          <Link
            to={new QSURL("/_print/old-feed-sales/feed-order-print")
              .append("feedId", feedId)
              .append("filterZone", filterZone?.value || "")
              .append("filterDealer", filterDealer?.value)
              .append("filterBooking", filterBooking?.value)
              .append("filterSalesPoint", filterSalesPoint?.value)
              .append("filterSalesPerson", filterSalesPerson?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print Feed Order"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.feedOrder.create]}>
          <Link to="/old-feed-sales/feed-order-create">
            <Button
              text={"Add Feed Order"}
              icon={"heroicons:plus"}
              className="btn-sm bg-primary-500"
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <>
          <Card>
            {/* <ExportCSV data={feedorders} /> */}


          <div className="mb-3 flex flex-wrap items-center gap-3">

            {/* Existing CSV Export */}
            <ExportCSV data={feedorders} />

            {/* Approved Orders Count */}
            <div className="flex items-center gap-2 rounded-md border border-slate-600 px-3 py-2 text-xs">
              <span className="text-slate-500 dark:text-slate-300">
                Approved Orders:
              </span>
              <span className="font-bold text-blue-500">
                {approvedOrdersCount.toLocaleString("en-BD")}
              </span>
            </div>

            {/* Unique Selling Dealers */}
            <div className="flex items-center gap-2 rounded-md border border-slate-600 px-3 py-2 text-xs">
              <span className="text-slate-500 dark:text-slate-300">
                Unique Selling Dealers:
              </span>
              <span className="font-bold text-emerald-500">
                {uniqueSellingDealers.toLocaleString("en-BD")}
              </span>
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
                //rows={50}
                rows={pagination.rows}
                first={pagination.first}
                totalRecords={pagination.totalRecords}
                onPage={onPageChange} // Add pagination handler
                lazy // Enable lazy loading
                className={`custom-table text-sm`}
                rowsPerPageOptions={[50, 100, 150, 200]}
                scrollable // Enable scrollable for non-frozen columns
                //frozenWidth="250px" // Set width for the frozen section
                // expandedRows={expandedRows}
                // onRowToggle={(e) => setExpandedRows(e.data)}
                // rowExpansionTemplate={rowExpansionTemplate}
                dataKey="id"
                // editMode="cell"
                // onCellEditComplete={onCellEditComplete}
              >
                {/* <Column frozen expander style={{ width: "2em" }} /> */}
                <Column
                  // field="salesOrder"
                  header="Status"
                  className="min-w-32 border border-gray-300"
                  body={(rowData) => (
                    <Renderer
                      permissions={[permissions.feedOrder.approved]} // Pass permissions
                      status={rowData?.status?.status} // Pass the status
                    >
                      <UpdateFeedOrderStatus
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
                  header="FID & SPoint"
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
                  frozen={width > 768} // Mark the column as frozen
                  footer="FID & SPoint"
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
                {/* <Column
                  header='Sales Details'
                  className='min-w-60 border border-gray-300 text-center'
                  body={(rowData) => (
                    <Renderer
                      permissions={[permissions.feedOrder.salesDetails]}
                    >
                      <div className='text-center'>
                        {rowData.feed_details?.map((detail, index) => (
                          <div
                            key={index}
                            className='flex items-start border-b border-gray-300 pb-2 text-center'
                          >
                            <div>
                              <div className='text-xs text-center'>
                                {index + 1}.{' '}
                                {detail.product?.productName || 'N/A'}:
                              </div>
                              <div className='font-semibold text-center'>
                                {detail.bagQty || 'N/A'} Bag (
                                {detail.qty || 'N/A'}{' '}
                                {detail.unit?.name || 'N/A'}) *{' '}
                                {detail.salePrice || 'N/A'} /-
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </Renderer>
                  )}
                  footer='Sales Details'
                  footerClassName='border-0 text-center'
                /> */}
                <Column
                  header="Sales Details"
                  className="min-w-60 border border-gray-300 text-center"
                  body={(rowData) => (
                    <Renderer
                      permissions={[permissions.feedOrder.salesDetails]}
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
                                {detail.bagQty || "N/A"} Bag (
                                {detail.qty || "N/A"}{" "}
                                {detail.unit?.name || "N/A"}) *{" "}
                                {detail.salePrice || "N/A"} /-
                              </div>
                            </div>
                          </div>
                        ))}

                        {/* Feed Returns (Red colored text) */}
                        {rowData.feed_returns?.length > 0 && (
                          <div className="mt-2">
                            <div className="font-semibold text-red-600 underline">
                              Returns
                            </div>
                            {rowData.feed_returns.map((ret, rIndex) => (
                              <div
                                key={`return-${rIndex}`}
                                className="mt-1 text-sm text-red-600"
                              >
                                {rIndex + 1}.{" "}
                                {ret.product?.productName || "N/A"}:{" "}
                                {ret.return_bag_qty || "N/A"} Bag *{" "}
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
                    const totalReturn = rowData.feed_returns?.reduce(
                      (sum, ret) => {
                        return sum + parseFloat(ret.return_amount || 0);
                      },
                      0,
                    );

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
                    const totalReturn = rowData.feed_returns?.reduce(
                      (sum, ret) => {
                        return sum + parseFloat(ret.return_amount || 0);
                      },
                      0,
                    );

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
                      <span>Load: {rowData?.labInfo?.name || "N/A"}</span>
                      <br />
                      <span>
                        Transport: {rowData?.transportBy || "N/A"}
                      </span>{" "}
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
                      {/* <Renderer permissions={[permissions.feedOrder.read]}>
                        <Link to={`/old-feed-sales/feed-order-details/${row?.action}`}>
                          <Tooltip
                            content='View'
                            className='max-w-5xl'
                            placement='top'
                            arrow
                            animation='shift-away'
                            theme='success'
                          >
                            <button
                              type='button'
                              className={`action-btn bg-success-600 text-white p-0.5`}
                            >
                              <FaEye color='white' size={15} />
                            </button>
                          </Tooltip>
                        </Link>
                      </Renderer> */}
                      <Renderer permissions={[permissions.feedOrder.update]}>
                        <Link to={`/old-feed-sales/update-feed-order/${row?.action}`}>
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
                      <Renderer permissions={[permissions.feedOrder.delete]}>
                        <DeleteFeedOrderDialog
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
      )}
    </div>
  );
};
export default FeedOrderIndex;
