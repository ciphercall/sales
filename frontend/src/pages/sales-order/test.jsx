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

import SalesOrderData from "@/components/encaps/sales-orders/sales-order/SalesOrderData";

// Services
import SalesOrderService from "@/services/SalesOrderService";
import DealerService from "@/services/DealerService";
import SectorService from "@/services/SectorService";
import SalesBookingService from "@/services/SalesBookingService";
import EmployeeService from "@/services/EmployeeService";
import CategoryService from "@/services/CategoryService";

// specific components
import DeleteSalesOrderDialog from "@/components/encaps/sales-orders/DeleteSalesOrderDialog";
import UpdateSalesOrderStatus from "@/components/encaps/sales-orders/UpdateSalesOrderStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import { DataTable as PrimeDataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { FaEdit, FaEye } from "react-icons/fa";
import "primereact/resources/themes/lara-light-indigo/theme.css"; // Light theme (preloaded)
import "primereact/resources/themes/lara-dark-indigo/theme.css";

const SalesOrderIndex = () => {
  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);
  const navigate = useNavigate();

  const handleNavigateOrderInvoice = (row) => {
    // console.log("row", row);
    localStorage.setItem("saleOrder", JSON.stringify(row));
    navigate(`/sales-order-invoice?id=${row?.id}`);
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

  // Columns for showing data
  const COLUMNS = [
    {
      name: "Invoice",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        return (
          <Renderer permissions={[permissions.salesOrder.print]}>
            {/* <Link to={"/sales-order-invoice"}> */}
            <button
              onClick={() => handleNavigateOrderInvoice(row)}
              className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
            >
              <HiOutlineNewspaper size={16} />
            </button>
            {/* </Link> */}
          </Renderer>
        );
      },
    },
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "S Id",
      selector: (row) => row?.saleId,
      sortable: true,
    },
    {
      name: "Booking",
      selector: (row) => row?.booking?.name,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "S Category",
      selector: (row) => row?.saleCategory,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Dealer",
      selector: (row) => row?.dealer?.name,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Sales Point",
      selector: (row) => row?.sector,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "S Type",
      selector: (row) => row?.saleType,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "S Person",
      selector: (row) => row?.employeeName,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Transport Type",
      selector: (row) => row?.transportType,
      sortable: true,
      wrap: true,
      width: "10rem",
    },
    {
      name: "OutTransportInfo",
      selector: (row) => row?.outTransportInfo,
      sortable: true,
      wrap: true,
      width: "10rem",
    },
    {
      name: "DueAmount",
      selector: (row) => row?.dueAmount,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "TotalAmount",
      selector: (row) => row?.totalAmount,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Discount",
      selector: (row) => row?.discount,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "DiscountType",
      selector: (row) => row?.discountType,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "fDiscount",
      selector: (row) => row?.fDiscount,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "vat",
      selector: (row) => row?.vat,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "invoiceDate",
      selector: (row) => row?.invoiceDate,
      sortable: true,
      format: (row) => dayjs(row?.invoiceDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "dueDate",
      selector: (row) => row?.dueDate,
      sortable: true,
      format: (row) => dayjs(row?.dueDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Note",
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
    },
    {
      name: "pOverRideBy",
      selector: (row) => row?.pOverRideBy,
      sortable: true,
      wrap: true,
    },
    {
      name: "Auth By",
      cell: (row) => (
        <div>
          <span className="text-purple-700 dark:text-purple-400">
            C: {row?.crBy}
          </span>
          <br />
          <span className="text-green-700 dark:text-green-400">
            A: {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        // Sales order details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new SalesOrderService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.salesOrder.approved]}
            status={row?.status?.status}
          >
            <UpdateSalesOrderStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      },
    },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new SalesOrderService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.salesOrder.read]}>
              <Link to={`/sales-order-details/${row?.action}`}>
                <Tooltip
                  content="View"
                  className="max-w-5xl"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="success"
                >
                  <button type="button" className={`action-btn bg-success-600`}>
                    <Icon icon="heroicons:eye" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.salesOrder.update]}>
              <Link to={`/update-sales-order/${row?.action}`}>
                <Tooltip
                  content="Update"
                  placement="top"
                  arrow
                  animation="shift-away"
                  theme="warning"
                >
                  <button type="button" className={`action-btn bg-warning-600`}>
                    <Icon icon="heroicons:pencil-square" />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.salesOrder.delete]}>
              <DeleteSalesOrderDialog
                id={row?.action}
                onSuccess={getAll}
                name={""}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // sales order list
  const [salesorders, setSalesOrders] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  console.log("sales orders", salesorders);

  console.log("darkmode", darkMode);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [salesbookings, setSalesBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);

  //salesperson
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);

  const [details, setDetails] = useState(null); // State to store sales order details

  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new SalesOrderService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    saleId,
    filterDealer,
    filterBooking,
    filterSalesPoint,
    filterSalesPerson,
    filterCategory,
    filterStatus,
    start,
    end,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new SalesOrderService().getAll(
        saleId,
        filterDealer,
        filterBooking,
        filterSalesPoint,
        filterSalesPerson,
        filterCategory,
        filterStatus,
        start,
        end,
      );
      setSalesOrders(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data

  async function getSupplements() {
    try {
      const bookingData = await new SalesBookingService().getBookList();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getDealList();
      const secData = await new SectorService().getSecList();
      const empData = await new EmployeeService().getSalesEmpList();
      const books = bookingData?.map((bok) => ({
        label: `(${bok?.bookingId}) (${bok?.dealer?.dealerCode}) ${bok?.dealer?.tradeName}-${bok?.dealer?.zoneName} `,
        value: bok?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sec?.name} (${!!Number(sec?.isFarm) ? "Farm" : "Not Farm"})`,
        value: sec?.id,
      }));

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      setSalesBookings(books);
      setSalesCategories(cates);
      setDealers(deals);
      setSectors(secs);
      setEmployees(emps);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  const data = useMemo(
    () =>
      salesorders?.map((sor) => ({
        ...sor,

        //booking: sor?.booking?.bookingId,
        booking: {
          name: `(${sor?.booking?.bookingId}) (${sor?.booking?.dealerCode}) ${sor?.booking?.tradeName}  ${sor?.booking?.zoneName}`,
        },
        saleCategory: sor?.saleCategory?.name,
        dealer: {
          name: `${sor?.dealer?.tradeName} (${sor?.dealer?.dealerCode})`,
        },
        sector: sor?.sector?.name,
        employeeName: sor?.employeeName || "N/A",
        action: sor?.id,
        status: {
          id: sor?.id,
          status: sor?.status,
        },
        outTransportInfo: `${sor?.outTransportInfo?.driverName}, ${sor?.outTransportInfo?.driverPhone}, ${sor?.outTransportInfo?.driverPlace}`,
      })),
    [salesorders],
  );
  // Form state
  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [saleType, setSaleType] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [transportType, setTransportType] = useState("");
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
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [saleId, setSaleId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBooking, setFilterBooking] = useState(null);
  const [filterSalesPoint, setFilterSalesPoint] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  console.log("data", data);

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
      payload.append("transportType", transportType);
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
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new SalesOrderService().create(payload);

      const msg = "Sales Order added successfully!";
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
      setTransportType("");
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

  const invoiceBodyTemplate = (order) => {
    return (
      <button
        onClick={() => handleNavigateOrderInvoice(row)}
        className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
      >
        <HiOutlineNewspaper size={16} />
      </button>
    );
  };

  // Template for expanded row content
  const rowExpansionTemplate = (rowData) => {
    return <SalesOrderData data={rowData} />;
  };

  return (
    <div>
      <h4>Search Sales Order</h4>
      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-3">
        <Textinput
          label="Sale Id"
          type="text"
          placeholder={"Sale Id"}
          value={saleId}
          onChange={(e) => setSaleId(e.target.value)}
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
        <div className="">
          <label className="form-label">Booking</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salesbookings}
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
        <div className="">
          <label className="form-label">SaleCategory</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salescategories}
            value={filterCategory}
            onChange={setFilterCategory}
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

        <div className="flex items-end">
          <Button
            className="btn btn-primary btn-sm"
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                saleId,
                filterDealer?.value,
                filterBooking?.value,
                filterSalesPoint?.value,
                filterSalesPerson?.value,
                filterCategory?.value,
                filterStatus,
                start,
                end,
              )
            }
          >
            Search
          </Button>
        </div>
      </div>
      <div className="my-2 flex justify-end gap-4">
        {/* <Renderer permissions={[permissions.salesOrder.print]}>
          <Link to={"/sales-order-invoice"}>
            <Button
              text={'Invoice'}
              icon={'heroicons:newspaper'}
              className='bg-success-600 btn-sm text-white'
              textColor='text-black'
            />
          </Link>
        </Renderer> */}
        <Renderer permissions={[permissions.salesOrder.print]}>
          <Link
            to={new QSURL("/_print/order-print")
              .append("saleId", saleId)
              .append("filterDealer", filterDealer?.value)
              .append("filterBooking", filterBooking?.value)
              .append("filterSalesPoint", filterSalesPoint?.value)
              .append("filterSalesPerson", filterSalesPerson?.value)
              .append("filterCategory", filterCategory?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print Order"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.salesOrder.create]}>
          <Link to="/sales-order-create">
            <Button
              text={"Add Sales Order"}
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
            <ExportCSV data={salesorders} />

            {/* <DataTable
              // Must use the name solarzied
              theme={darkMode ? "solarized" : "default"}
              title="Manage Sales Order"
              columns={columns}
              // These two lines for fixed header and scroll size

              fixedHeader
              fixedHeaderScrollHeight="800px"
              data={data}
              // custom styles, imported above
              customStyles={customStyles}
              expandableRows
              expandableRowsComponent={SalesOrderData}
              pagination
            /> */}
            <div className="card mt-4">
              <style>
                {`.p-datatable-thead th {
                  text-align: center;
                  background-color: ${darkMode ? "bg-black-500" : "aliceblue"};
                }`}
              </style>
              <PrimeDataTable
                value={data}
                showGridlines
                // stripedRows
                tableStyle={{ minWidth: "50rem" }}
                paginator
                rows={5}
                className={`custom-table text-sm`}
                rowsPerPageOptions={[5, 10, 25, 50]}
                scrollable // Enable scrollable for non-frozen columns
                //frozenWidth="250px" // Set width for the frozen section
                expandedRows={expandedRows}
                onRowToggle={(e) => setExpandedRows(e.data)}
                rowExpansionTemplate={rowExpansionTemplate}
                dataKey="id"
              >
                <Column frozen expander style={{ width: "2em" }} />
                {/* Frozen Columns */}
                <Column
                  field=""
                  header="Invoice"
                  body={invoiceBodyTemplate}
                  className="min-w-20"
                  frozen // Mark the column as frozen
                />
                <Column
                  field="id"
                  header="ID"
                  sortable
                  className="min-w-16"
                  frozen // Mark the column as frozen
                />
                <Column
                  field="saleId"
                  header="S ID"
                  sortable
                  className="min-w-28"
                  frozen // Mark the column as frozen
                />
                <Column
                  field="booking.name"
                  header="Booking"
                  sortable
                  className="min-w-48"
                />

                {/* Scrollable Columns */}
                <Column
                  field="saleCategory"
                  header="S Category"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="dealer.name"
                  header="Dealer"
                  sortable
                  className="mx-auto min-w-40 text-center"
                />
                <Column
                  field="sector"
                  header="Sales Point"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="saleType"
                  header="Sales Type"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="employeeName"
                  header="Sales Person"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="transportType"
                  header="Transport Type"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="outTransportInfo"
                  header="Out Transport Info"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="dueAmount"
                  header="Due Amount"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="totalAmount"
                  header="Total Amount"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="discount"
                  header="Discount(%)"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="fDiscount"
                  header="Flat Discount"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="vat"
                  header="Vat(%)"
                  sortable
                  className="min-w-36"
                />
                <Column
                  field="invoiceDate"
                  header="Invoice Date"
                  sortable
                  className="min-w-40"
                  body={(rowData) =>
                    dayjs(rowData?.invoiceDate).format("MMMM D, YYYY")
                  }
                />
                <Column
                  field="dueDate"
                  header="Due Date"
                  sortable
                  className="min-w-40"
                  body={(rowData) =>
                    dayjs(rowData?.dueDate).format("MMMM D, YYYY")
                  }
                />
                <Column
                  field="note"
                  header="Note"
                  sortable
                  className="min-w-40"
                />
                <Column
                  field="pOverRideBy"
                  header="pOverRideBy"
                  sortable
                  className="min-w-40"
                />
                <Column
                  // field="pOverRideBy"
                  header="Auth By"
                  sortable
                  className="min-w-40"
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
                />
                <Column
                  // field="salesOrder"
                  header="Status"
                  className="min-w-32"
                  body={(rowData) => (
                    <Renderer
                      permissions={[permissions.salesOrder.approved]} // Pass permissions
                      status={rowData?.status?.status} // Pass the status
                    >
                      <UpdateSalesOrderStatus
                        onOpen={() => getOne(rowData?.status?.id)} // Fetch details on open
                        label={rowData?.status?.status} // Display the status label
                        details={details} // Pass the fetched details
                        onSuccess={getAll} // Refresh data on success
                      />
                    </Renderer>
                  )}
                />
                <Column
                  // field="salesOrder"
                  header="Action"
                  className="min-w-40"
                  body={(row) => (
                    <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                      <Renderer permissions={[permissions.salesOrder.read]}>
                        <Link to={`/sales-order-details/${row?.action}`}>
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
                      <Renderer permissions={[permissions.salesOrder.update]}>
                        <Link to={`/update-sales-order/${row?.action}`}>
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
                      <Renderer permissions={[permissions.salesOrder.delete]}>
                        <DeleteSalesOrderDialog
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
export default SalesOrderIndex;
