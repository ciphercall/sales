import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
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
import ChicksSalesReturnData from "@/components/encaps/chicks-sales-returns/chicks-sales-return/ChicksSalesReturnData";
import ChicksReturnDetailsTable from "@/components/encaps/chicks-sales-returns/chicks-sales-return/ChicksReturnDetailsTable";

// Services
import DealerService from "@/services/DealerService";

// specific components
import DeleteChicksSalesReturnDialog from "@/components/encaps/chicks-sales-returns/DeleteChicksSalesReturnDialog";
import UpdateChicksSalesReturnStatus from "@/components/encaps/chicks-sales-returns/UpdateChicksSalesReturnStatus";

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
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import ChildCategoryService from "@/services/ChildCategoryService";
import ProductService from "@/services/ProductService";
import { FiRotateCw } from "react-icons/fi";
import ChicksSalesReturnService from "@/services/ChicksSalesReturnService";
import ChicksSaleService from "@/services/ChicksSaleService";
import ChicksZoneService from "@/services/ChicksZoneService";
import SectorService from "@/services/SectorService";
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import ChicksBookingService from "@/services/ChicksBookingService";
//import EmployeeService from "@/services/EmployeeService";

const ChicksSalesReturnIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 25, // Number of rows per page
    page: 0, // Page number (0-based)
    totalRecords: 0, // Total number of records
  });

  console.log("pagination", pagination);

  // chicksSalesReturn list
  const [salesreturns, setSalesReturns] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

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

  //  Call init theme like this
  initTheme();

  //filter
  const [chicksorders, setChicksOrders] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [czones, setCZones] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [employees, setEmployees] = useState([]);

  const [details, setDetails] = useState(null); // State to store sales order details
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  // Async function to fetch sales return details
  async function getOne(id) {
    try {
      const data = await new ChicksSalesReturnService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  async function getAll(
    saleReturnId,
    filterSaleOrder,
    filterDealer,
    filterChildCategory,
    filterProduct,
    filterStatus,
    start,
    end,
    page = 1,
    limit = 25,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const response = await new ChicksSalesReturnService().getAll(
        saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );

      // setSalesReturns(data);
      setSalesReturns(response.mergedData);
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
      saleReturnId,
      filterSaleOrder?.value,
      filterDealer?.value,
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
      const secData = await new SectorService().getSectorTypeFilterList();
      const orderData = await new ChicksSaleService().getChicksOrderList();
      const bookData = await new ChicksBookingService().getChicksBookList();
      const dealData = await new DealerService().getFeedDealList();
      const cZoneData = await new ChicksZoneService().getAll();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      // empData = await new EmployeeService().withoutProductionFarm();

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const orders = orderData?.map((sr) => ({
        label: `(${sr?.chicksId}) (${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}-${sr?.dealer?.phone}-${sr?.dealer?.zoneName} `,
        value: sr?.id,
      }));

      const cbooks = bookData?.map((cbok) => ({
        label: `(${cbok?.cBookingId}) (${cbok?.dealer?.dealerCode}) ${cbok?.dealer?.tradeName}-${cbok?.dealer?.zoneName} `,
        value: cbok?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const czns = cZoneData?.map((czn) => ({
        label: czn?.zoneName,
        value: czn?.id,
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

      // const emps = empData?.map((emp) => ({
      //   label: `${emp?.employeeName}`,
      //   value: emp?.employeeId,
      // }));

      setSectors(secs);
      setChicksOrders(orders);
      setBookings(cbooks);
      setDealers(deals);
      setCZones(czns);
      setProducts(pros);
      setChildCategories(chis);
      //setEmployees(emps);
    } catch (err) {
      console.log(err);
    }
  }
  // Runs once, to get data
  useEffect(() => {
    getAll(
      saleReturnId,
      filterSaleOrder?.value,
      filterDealer?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
      start,
      end,
      1, // Start with page 1 (1-based)
      25,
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
      salesreturns?.map((csr) => ({
        ...csr,
        chicks: {
          name: `(${csr?.chicks?.chicksId}) (${csr?.chicks?.dealerCode}) ${csr?.chicks?.tradeName} ${csr?.chicks?.phone} ${csr?.chicks?.zoneName}`,
        },
        dealer: {
          name: `${csr?.dealer?.tradeName} (${csr?.dealer?.dealerCode})`,
        },
        booking: {
          name: `(${csr?.booking?.cBookingId}) (${csr?.booking?.dealerCode}) ${csr?.booking?.tradeName}  ${csr?.booking?.zoneName}`,
        },
        sector: sectorLabel(csr?.sector),

        sectorCode: toSectorCode(csr?.sector),
        cZone: csr?.cZone?.zoneName,
        //employeeName: csr?.employeeName || "N/A",
        employee: csr?.employee?.employeeName || "-",
        action: csr?.id,
        status: {
          id: csr?.id,
          status: csr?.status,
        },
      })),
    [salesreturns],
  );

  // Filtering state
  const [saleReturnId, setSaleReturnId] = useState("");
  const [filterSaleOrder, setFilterSaleOrder] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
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

  const rowExpansionTemplate = (data) => {
    return <ChicksReturnDetailsTable rowData={data} />;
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
    setSaleReturnId("");
    setFilterSaleOrder(null);
    setFilterDealer(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 25,
      page: 0,
      totalRecords: 0,
    });
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Chicks Sales Return"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
        <Textinput
          label="Chicks SaleReturn Id"
          type="text"
          placeholder={"SaleReturn Id"}
          value={saleReturnId}
          onChange={(e) => setSaleReturnId(e.target.value)}
        />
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
            placeholder="YYYY-MM-DD"
            options={{
              dateFormat: "Y-m-d",
            }}
            className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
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
        {/* <div className='flex items-end'> */}
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            // className='btn btn-primary btn-sm'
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
                saleReturnId,
                filterSaleOrder?.value,
                filterDealer?.value,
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
        <Renderer permissions={[permissions.chicksSalesReturn.print]}>
          <Link
            to={new QSURL("/_print/cs-return-print")
              .append("saleReturnId", saleReturnId)
              .append("filterSaleOrder", filterSaleOrder?.value)
              .append("filterDealer", filterDealer?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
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
        <Renderer permissions={[permissions.chicksSalesReturn.create]}>
          <Link to="/cs-return-create">
            <Button
              text={"Add Chicks Sales Return"}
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
          <ExportCSV data={salesreturns} />

          <div className="mt-4">
            <PrimeDataTable
              value={data}
              showGridlines
              stripedRows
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
              //rowsPerPageOptions={[5, 10, 25, 50]}
              rowsPerPageOptions={[25, 50, 75, 100]}
              scrollable
              scrollHeight="800px"
              dataKey="id"
            >
              {/* <Column
                header="Status"
                className="min-w-32 border border-gray-300"
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.chicksSalesReturn.approved]}
                    status={rowData?.status?.status}
                  >
                    <UpdateChicksSalesReturnStatus
                      onOpen={() => getOne(rowData?.status?.id)} // Fetch details on open
                      label={rowData?.status?.status} // Display the status label
                      details={details} // Pass the fetched details
                      onSuccess={getAll} // Refresh data on success
                    />
                  </Renderer>
                )}
                footer="Status"
                footerClassName="border-0 text-center"
              /> */}
              <Column
                header="Status&RD"
                className="min-w-32 border border-gray-300"
                frozen={width > 768}
                bodyClassName="!p-0"
                headerClassName="!py-0"
                footer="Status&RD"
                footerClassName="border-0 text-center"
                body={(row) => (
                  <div className="flex flex-col items-center gap-1 py-1">
                    {/* CSRD content (what you previously rendered in the CSRD column) */}
                    {rowExpansionTemplate(row)}
                    {/* Status button */}
                    <Renderer
                      permissions={[permissions.chicksSalesReturn.approved]}
                      status={row?.status?.status}
                    >
                      <UpdateChicksSalesReturnStatus
                        onOpen={() => getOne(row?.status?.id)}
                        label={row?.status?.status}
                        details={details}
                        onSuccess={getAll}
                      />
                    </Renderer>
                  </div>
                )}
              />
              {/* Frozen Columns */}
              {/* <Column
                header="CSRD"
                footer="CSRD"
                body={rowExpansionTemplate}
                frozen={width > 768}
              /> */}
              {/* <Column
                field="id"
                header="ID"
                sortable
                className="min-w-16 border border-gray-300"
                frozen={width > 768}
                footer="ID"
                footerClassName="border-0 text-center"
              /> */}
              <Column
                field="saleReturnId"
                header="CSR Id"
                sortable
                className="min-w-28 border border-gray-300"
                frozen={width > 768}
                footer="CSR Id"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Sector & Date"
                className="min-w-40 border border-gray-300 font-semibold"
                body={(rowData) => (
                  <div>
                    <span className="">{rowData?.sector || "—"}</span>
                    <br />
                    <span className="text-purple-700 dark:text-purple-400">
                      R D: {dayjs(rowData?.returnDate).format("DD-MM-YYYY")}
                    </span>
                    <br />
                    <span className="text-green-700 dark:text-green-400">
                      IN D: {dayjs(rowData?.invoiceDate).format("DD-MM-YYYY")}
                    </span>
                  </div>
                )}
                footer="Sector & Date"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                header="Re&Inv Date"
                className="min-w-40 border border-gray-300 font-semibold"
                body={(rowData) => (
                  <div>
                    <span className="text-purple-700 dark:text-purple-400">
                      R D: {dayjs(rowData?.returnDate).format("DD-MM-YYYY")}
                    </span>
                    <br />
                    <span className="text-green-700 dark:text-green-400">
                      IN D: {dayjs(rowData?.invoiceDate).format("DD-MM-YYYY")}
                    </span>
                  </div>
                )}
                footer="Re&Inv Date"
                footerClassName="border-0 text-center"
              /> */}
              {/* <Column
                field="sector"
                header="Sector"
                sortable
                className="mx-auto min-w-40 border border-gray-300 text-center"
                footer="Sector"
                footerClassName="border-0 text-center"
              /> */}
              <Column
                field="chicks.name"
                header="Chicks Order"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Chicks Order"
                footerClassName="border-0 text-center"
              />
              <Column
                field="booking.name"
                header="Booking"
                sortable
                className="mx-auto min-w-40 border border-gray-300 text-center"
                footer="Booking"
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
                header="Return Details"
                className="min-w-40 border border-gray-300 text-center"
                body={(rowData) => (
                  <div className="max-h-24 overflow-y-auto px-1 text-xs leading-tight">
                    {rowData.sales_return_details?.map((detail, index) => (
                      <div key={index} className="py-0.5">
                        <div
                          className="truncate"
                          title={detail?.product?.productName || "N/A"}
                        >
                          {index + 1}. {detail?.product?.productName || "N/A"}
                        </div>
                        <div className="font-semibold">
                          {detail.rQty || "N/A"} Pcs ({detail.rBoxQty || "N/A"}{" "}
                          ) * {detail.salePrice || "N/A"} /-
                        </div>
                        <div className="my-1 h-px bg-slate-600 dark:bg-slate-700" />
                      </div>
                    ))}
                  </div>
                )}
                footer="Return Details"
                footerClassName="border-0 text-center"
              />
              <Column
                field="totalReturnQty"
                header="TR Qty"
                sortable
                className="mx-auto min-w-40 border border-gray-300 text-center"
                footer="TR Qty"
                footerClassName="border-0 text-center"
              />
              <Column
                field="totalReturnAmount"
                header="TR Amount"
                sortable
                className="mx-auto min-w-40 border border-gray-300 text-center"
                footer="TR Amount"
                footerClassName="border-0 text-center"
              />
              <Column
                field="detectionAmount"
                header="D Amount"
                sortable
                className="min-w-30 border border-gray-300"
                footer="D Amount"
                footerClassName="border-0 text-center"
              />
              <Column
                field="cZone"
                header="CZone"
                sortable
                className="mx-auto min-w-28 border border-gray-300 text-center"
                footer="CZone"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                field="employeeName"
                header="Return By"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Return By"
                footerClassName="border-0 text-center"
              /> */}
              <Column
                header="Return"
                className="min-w-48 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span className="">R T: {rowData?.returnType}</span>
                    <br />
                    <span className="">R By: {rowData?.employee || "-"}</span>
                  </div>
                )}
                footer="Return"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                field="returnType"
                header="R Type"
                sortable
                className="min-w-20 border border-gray-300"
                footer="R Type"
                footerClassName="border-0 text-center"
              /> */}
              <Column
                field="reasonSummary"
                header="R Summary"
                sortable
                className="min-w-20 border border-gray-300"
                footer="R Summary"
                footerClassName="border-0 text-center"
              />
              <Column
                field="remarks"
                header="Remarks"
                // sortable
                className="min-w-40 border border-gray-300"
                footer="Remarks"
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
                // field="salesReturn"
                header="Action"
                className="min-w-40"
                footer="Action"
                footerClassName="border-0 text-center"
                body={(row) => (
                  <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                    <Renderer
                      permissions={[permissions.chicksSalesReturn.read]}
                    >
                      <Link to={`/cs-return-details/${row?.action}`}>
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
                    <Renderer
                      permissions={[permissions.chicksSalesReturn.update]}
                    >
                      <Link to={`/update-cs-return/${row?.action}`}>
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
                    <Renderer
                      permissions={[permissions.chicksSalesReturn.delete]}
                    >
                      <DeleteChicksSalesReturnDialog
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
export default ChicksSalesReturnIndex;
