// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/old/components/ui/Card.jsx";
import Icon from "@/old/components/ui/Icon.jsx";
import Tooltip from "@/old/components/ui/Tooltip.jsx";
import Modal from "@/old/components/ui/Modal.jsx";
import Select from "@/old/components/ui/Select.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Fileinput from "@/old/components/ui/Fileinput.jsx";
import Checkbox from "@/old/components/ui/Checkbox.jsx";
import Loading from "@/old/components/Loading.jsx";
import Button from "@/old/components/ui/Button.jsx";
import Alert from "@/old/components/ui/Alert.jsx";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
import EffectModal from "@/old/components/ui/EffectModal.jsx";
import { Link, useNavigate } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/old/components/ui/data-table-component/CustomTheme.js";
//  for CSV
import ExportCSV from "@/old/components/ui/data-table-component/ExportCSV.jsx";
// for custom styles
import customStyles from "@/old/components/ui/data-table-component/CustomStyles.js";
import FeedBookingData from "@/old/components/encaps/feed-bookings/feed-booking/FeedBookingData.jsx";
import FeedBookingDetailsTable from "@/old/components/encaps/feed-bookings/feed-booking/FeedBookingDetailsTable.jsx";
import { FiRotateCw } from "react-icons/fi";

// Services
import DealerService from "@/services/DealerService.js";

// specific components
import DeleteFeedBookingDialog from "@/old/components/encaps/feed-bookings/DeleteFeedBookingDialog.jsx";
import UpdateFeedBookingStatus from "@/old/components/encaps/feed-bookings/UpdateFeedBookingStatus.jsx";
import UpdateFeedBookingModal from "@/old/components/encaps/feed-bookings/UpdateFeedBookingModal.jsx";

import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL.js";
import CategoryService from "@/services/CategoryService.js";
import SectorService from "@/services/SectorService.js";
import EmployeeService from "@/services/EmployeeService.js";

import { DataTable as PrimeDataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { FaEdit, FaEye } from "react-icons/fa";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import useWidth from "@/old/hooks/useWidth.js";
import ProductService from "@/services/ProductService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import FeedBookingService from "@/services/FeedBookingService.js";
import { sectorLabel } from "@/services/SectorService.js";

const FeedBookingIndex = () => {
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

  // feedBooking list
  const [salesbookings, setSalesBookings] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  //  Call init theme like this
  initTheme();

  // console.log("sale bookings", salesbookings);

  // Supplementary form states
  const [dealers, setDealers] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [bookingpoints, setBookingPoints] = useState([]);

  const [employees, setEmployees] = useState([]);
  // const [employee, setEmployee] = useState(null);

  const [products, setProducts] = useState([]);
  // const [productId, setProductId] = useState("");

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  const [details, setDetails] = useState(null); // State to store sales order details

  // Async function to fetch sales booking details
  async function getOne(id) {
    try {
      const data = await new FeedBookingService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    bookingId,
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

      const response = await new FeedBookingService().getAll(
        bookingId,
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
      bookingId,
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
      //const secData = await new SectorService().getSecList();
      //const secData = await new SectorService().getSectorFilterList();
      const secData = await new SectorService().getSalesPointFilterList();
      const empData = await new EmployeeService().getSalesEmpList();

      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      const deals = dealData?.map((del) => ({
        label: `(${del?.dealerCode}) ${del?.tradeName}-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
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
        value: emp?.employeeId,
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
      setSalesCategories(cates);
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
      bookingId,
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

  const data = useMemo(
    () =>
      salesbookings?.map((fbo) => ({
        ...fbo,

        // dealer: fbo?.dealer?.dealerCode,
        dealer: {
          name: `(${fbo?.dealer?.dealerCode}) ${fbo?.dealer?.tradeName} ${fbo?.dealer?.phone} ${fbo?.dealer?.zoneName}`,
        },
        saleCategory: fbo?.saleCategory?.name,
        bookingPoint: fbo?.bookingPoint?.name,
        employeeName: fbo?.employeeName || "N/A",
        commission: fbo?.commission?.commissionNo,
        action: fbo?.id,
        status: {
          id: fbo?.id,
          status: fbo?.status,
        },
      })),
    [salesbookings],
  );
  // Form state
  // const [dealerId, setDealerId] = useState("");
  // const [saleCategoryId, setSaleCategoryId] = useState("");
  // const [bookingPointId, setBookingPointId] = useState("");
  // const [bookingPerson, setBookingPerson] = useState("");
  // const [commissionId, setCommissionId] = useState("");
  // const [bookingType, setBookingType] = useState("");
  // const [isBookingMoney, setIsBookingMoney] = useState(false);
  // const [discount, setDiscount] = useState("");
  // const [discountType, setDiscountType] = useState("");
  // const [advanceAmount, setAdvanceAmount] = useState("");
  // const [totalAmount, setTotalAmount] = useState("");
  // const [bookingDate, setBookingDate] = useState("");
  // const [invoiceDate, setInvoiceDate] = useState("");
  // const [note, setNote] = useState("");
  // const [crBy, setCrBy] = useState("");
  // const [appBy, setAppBy] = useState("");
  // const [status, setStatus] = useState("");

  // Filtering state
  const [bookingId, setBookingId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBookingPoint, setFilterBookingPoint] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterBookingPerson, setFilterBookingPerson] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  // const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  // const [success, setSuccess] = useState("");
  // const [error, setError] = useState("");
  // const [loading, setLoading] = useState(false);
  // const [valMsgs, setValMsgs] = useState({});

  // async function handleCreate(e) {
  //   e.preventDefault();

  //   setLoading(true);
  //   try {
  //     setSuccess('');
  //     setError('');
  //     setValMsgs({});

  //     const payload = new FormData();
  //     payload.append('dealerId', dealerId);
  //     payload.append('saleCategoryId', saleCategoryId);
  //     payload.append('bookingPointId', bookingPointId);
  //     payload.append('bookingPerson', bookingPerson);
  //     payload.append('commissionId', commissionId);
  //     payload.append('bookingType', bookingType);
  //     payload.append('isBookingMoney', isBookingMoney ? 'Yes' : 'No');
  //     payload.append('discount', discount);
  //     payload.append('discountType', discountType);
  //     payload.append('advanceAmount', advanceAmount);
  //     payload.append('totalAmount', totalAmount);
  //     payload.append('bookingDate', bookingDate);
  //     payload.append('invoiceDate', invoiceDate);
  //     payload.append('note', note);
  //     payload.append('crBy', crBy);
  //     payload.append('appBy', appBy);
  //     payload.append('status', status);

  //     const data = await new FeedBookingService().create(payload);

  //     const msg = 'Feed Bookings added successfully!';
  //     setSuccess(msg);
  //     await getAll();
  //     setShowCreateModal(false);
  //     toast.success(msg);

  //     setDealerId('');
  //     setSaleCategoryId('');
  //     setBookingPointId('');
  //     setBookingPerson('');
  //     setCommissionId('');
  //     setBookingType('');
  //     setIsBookingMoney(false);
  //     setDiscount('');
  //     setDiscountType('');
  //     setAdvanceAmount('');
  //     setTotalAmount('');
  //     setBookingDate('');
  //     setInvoiceDate('');
  //     setNote('');
  //     setCrBy('');
  //     setAppBy('');
  //     setStatus('');
  //   } catch (err) {
  //     console.log(err);
  //     setError(
  //       err?.message || err?.response?.data?.message || 'Something went wrong!'
  //     );
  //     setValMsgs(err?.response?.data?.errors);
  //   }
  //   setLoading(false);
  // }

  // Template for expanded row content
  // const rowExpansionTemplate = (rowData) => {
  //   return <SalesBookingData data={rowData} />;
  // };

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
    return <FeedBookingDetailsTable rowData={data} />;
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
      <h4>Search Feed Bookings</h4>
      <div className="my-4 grid grid-cols-1 gap-2 running-filter-border rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-5">
        <Textinput
          label="Booking Id"
          type="text"
          placeholder={"Booking Id"}
          value={bookingId}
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
          {/* Search Button */}
          <Button
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-br from-purple-600 to-blue-500 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-bl focus:outline-none focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800"
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              setPagination((prev) => ({
                ...prev,
                first: 0,
                page: 0,
              }));
              getAll(
                bookingId,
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
            className="btn-sm flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 px-5 py-2 text-sm font-medium text-white transition-all duration-150 hover:bg-gradient-to-br focus:outline-none focus:ring-4 focus:ring-purple-300 dark:focus:ring-purple-800"
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
        {/* <div className='flex items-end gap-2'>
  <Button
    className='btn btn-primary btn-sm'
    isLoading={getLoading}
    disabled={getLoading}
    onClick={() => {
      setPagination((prev) => ({
        ...prev,
        first: 0,
        page: 0,
      }));
      getAll(
        bookingId,
        filterDealer?.value,
        filterBookingPoint?.value,
        filterChildCategory?.value,
        filterProduct?.value,
        filterBookingPerson?.value,
        filterStatus,
        start,
        end,
        1,
        pagination.rows
      );
    }}
  >
    Search
  </Button>

  <Button
    className='btn btn-secondary btn-sm'
    onClick={handleResetFilters}
  >
    Reset
  </Button>
</div> */}
      </div>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.feedBooking.print]}>
          <Link
            to={new QSURL("/_print/old-feed-sales/feed-booking-print")
              .append("bookingId", bookingId)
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
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.feedBooking.create]}>
          <Link to="/old-feed-sales/feed-booking-create">
            <Button
              text={"Add Feed Booking"}
              icon={"heroicons:plus"}
              className="btn-sm bg-primary-500"
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={salesbookings} />

          {/* <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Sales Bookings'
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            expandableRows
            expandableRowsComponent={SalesBookingData}
            pagination
          /> */}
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
              className={`custom-table text-sm`}
              rowsPerPageOptions={[25, 50, 75, 100]}
              scrollable // Enable scrollable for non-frozen columns
              scrollHeight="800px" // Set the height of the scrollable area with a fixed header
              //frozenWidth="250px" // Set width for the frozen section

              // expandedRows={expandedRows}
              // onRowToggle={(e) => setExpandedRows(e.data)}
              // rowExpansionTemplate={rowExpansionTemplate}
              dataKey="id"
              // editMode="cell"
              // onCellEditComplete={onCellEditComplete}
            >
              {/* <Column frozen expander style={{ width: '2em' }} /> */}

              <Column
                header="Status"
                className="min-w-32 border border-gray-300"
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.feedBooking.approved]} // Pass permissions
                    status={rowData?.status?.status} // Pass the status
                  >
                    <UpdateFeedBookingStatus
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
                header="FBD"
                footer="FBD"
                body={rowExpansionTemplate}
                frozen={width > 768}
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

              {/* <Column
                field='bookingId'
                header='B ID'
                sortable
                className='min-w-28 border border-gray-300'
                frozen={width > 768} // Mark the column as frozen
                footer='B Id'
                footerClassName='border-0 text-center'
              /> */}
              <Column
                header="BID & BPoint"
                sortable
                className="min-w-48 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>B ID: {rowData?.bookingId}</span>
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
                className="min-w-60 border border-gray-300 text-center"
                body={(rowData) => (
                  <div className="text-center">
                    {rowData.feed_bookings?.map((detail, index) => (
                      <div
                        key={index}
                        className="flex items-start border-b border-gray-300 pb-2 text-center"
                      >
                        {/* <span className="text-gray-500 font-bold">{index + 1}.</span> */}
                        <div>
                          <div className="text-center text-xs">
                            {index + 1}. {detail.product?.productName || "N/A"}:
                          </div>
                          <div className="text-center font-semibold">
                            {detail.bagQty || "N/A"} Bag (
                            {detail.bookingQty || "N/A"}{" "}
                            {detail.unit?.name || "N/A"}) *{" "}
                            {detail.bookingPrice || "N/A"} /-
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
                field='saleCategory'
                header='Category'
                sortable
                className='min-w-20 border border-gray-300'
                footer='Category'
                footerClassName='border-0 text-center'
              /> */}
              {/* <Column
                field='bookingPoint'
                header='B Point'
                sortable
                className='min-w-40 mx-auto text-center border border-gray-300'
                footer='B Point'
                footerClassName='border-0 text-center'
              /> */}
              {/* <Column
                field='commission'
                header='C ID'
                sortable
                className='min-w-40 mx-auto text-center border border-gray-300'
                footer='C Id'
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
                field="employeeName"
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

              {/* <Column
                field='discountType'
                header='Discount Type'
                sortable
                className=' min-w-40 border border-gray-300'
                footer='Discount Type'
                footerClassName='border-0 text-center'
              /> */}
              {/*
              <Column
                field='bookingDate'
                header='Booking Date'
                sortable
                className='min-w-40 border border-gray-300'
                body={(rowData) =>
                  dayjs(rowData?.bookingDate).format('MMMM D, YYYY')
                }
                footer='Booking Date'
                footerClassName='border-0 text-center'
              />
              <Column
                field='invoiceDate'
                header='Invoice Date'
                sortable
                className='min-w-40 border border-gray-300'
                body={(rowData) =>
                  dayjs(rowData?.invoiceDate).format('MMMM D, YYYY')
                }
                footer='Invoice Date'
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
              {/* <Column
                header='Status'
                className='min-w-32 border border-gray-300'
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.feedBooking.approved]} // Pass permissions
                    status={rowData?.status?.status} // Pass the status
                  >
                    <UpdateFeedBookingStatus
                      onOpen={() => getOne(rowData?.status?.id)} // Fetch details on open
                      label={rowData?.status?.status} // Display the status label
                      details={details} // Pass the fetched details
                      onSuccess={getAll} // Refresh data on success
                    />
                  </Renderer>
                )}
                footer='Status'
                footerClassName='border-0 text-center'
              /> */}
              <Column
                // field="feedBooking"
                header="Action"
                className="min-w-40"
                footer="Action"
                footerClassName="border-0 text-center"
                body={(row) => (
                  <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                    <Renderer permissions={[permissions.feedBooking.read]}>
                      <Link to={`/old-feed-sales/feed-booking-details/${row?.action}`}>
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
                    <Renderer permissions={[permissions.feedBooking.update]}>
                      <Link to={`/old-feed-sales/update-feed-booking/${row?.action}`}>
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
                    <Renderer permissions={[permissions.feedBooking.delete]}>
                      <DeleteFeedBookingDialog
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
export default FeedBookingIndex;
