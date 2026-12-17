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

import CommissionData from "@/old/components/encaps/commissions/commission/CommissionData.jsx";
import CommissionDetailsTable from "@/old/components/encaps/commissions/commission/CommissionDetailsTable.jsx";

// Services
import DealerService from "@/services/DealerService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel, toSectorCode } from "@/services/SectorService.js";
import CategoryService from "@/services/CategoryService.js";
import CompanyService from "@/services/CompanyService.js";
import ProductService from "@/services/ProductService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import ZoneService from "@/services/ZoneService.js";

// specific components
import DeleteCommissionDialog from "@/old/components/encaps/commissions/DeleteCommissionDialog.jsx";
import UpdateCommissionStatus from "@/old/components/encaps/commissions/UpdateCommissionStatus.jsx";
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
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import FeedCommissionService from "@/services/FeedCommissionService.js";
import { commissionTypeMapping } from "@/old/util/data.js";

const FeedCommissionIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 30, // Number of rows per page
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

  // commission list
  const [commissions, setCommissions] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // console.log("darkmode", darkMode);

  //console.log('commissions', commissions);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [zones, setZones] = useState([]);

  const [details, setDetails] = useState(null); // State to store sales order details

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");

  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new FeedCommissionService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  // New handler to control when to fetch details
  const handleModalOpen = (id) => {
    if (!details || details.id !== id) {
      getOne(id);
    }
  };

  async function getAll(
    filterCommissionNo,
    filterCompany,
    filterCommissionType,
    filterDealer,
    filterZone,
    //filterCategory,
    filterChildCategory,
    filterProduct,
    filterIncentiveCashBack,
    filterStatus,
    start,
    end,
    page = 1, // Default to page 1 (1-based)
    limit = 30,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const response = await new FeedCommissionService().getAll(
        filterCommissionNo,
        filterCompany,
        filterCommissionType,
        filterDealer,
        filterZone,
        // filterCategory,
        filterChildCategory,
        filterProduct,
        filterIncentiveCashBack,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setCommissions(data);
      setCommissions(response.mergedData);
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
      filterCommissionNo,
      filterCompany?.value,
      filterCommissionType,
      filterDealer?.value,
      filterZone?.value,
      //filterCategory?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterIncentiveCashBack,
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
      const comData = await new CompanyService().getAll();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getFeedDealList();
      //const secData = await new SectorService().getSalesPointList();
      const secData = await new SectorService().getSectorFilterList();
      const zoneData = await new ZoneService().getAll();

      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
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
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const zns = zoneData?.map((zn) => ({
        label: zn?.zoneName,
        value: zn?.id,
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

      setCompanies(coms);
      setCategories(cates);
      setDealers(deals);
      setSectors(secs);
      setZones(zns);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(
      filterCommissionNo,
      filterCompany?.value,
      filterCommissionType,
      filterDealer?.value,
      filterZone?.value,
      //filterCategory?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterIncentiveCashBack,
      filterStatus,
      start,
      end,
      1, // Start with page 1 (1-based)
      30,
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
      commissions?.map((cmn) => ({
        ...cmn,
        company: cmn?.company?.nameEn,
        category: cmn?.category?.name,
        dealer: {
          name: `${cmn?.dealer?.tradeName || "N/A"} (${
            cmn?.dealer?.dealerCode || "N/A"
          })`,
        },
        sector: sectorLabel(cmn?.sector),

        sectorCode: toSectorCode(cmn?.sector),
        zone: cmn?.zoneName || "N/A",
        commissionType: commissionTypeMapping[cmn.commissionType] || "Unknown",
        action: cmn?.id,
        status: {
          id: cmn?.id,
          status: cmn?.status,
        },
      })),
    [commissions],
  );
  // Form state
  const [companyId, setCompanyId] = useState("");
  const [commissionNo, setCommissionNo] = useState("");
  const [commissionDate, setCommissionDate] = useState("");
  const [commissionType, setCommissionType] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterCommissionNo, setFilterCommissionNo] = useState("");
  const [filterCompany, setFilterCompany] = useState(null);
  const [filterCommissionType, setFilterCommissionType] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterZone, setFilterZone] = useState(null);
  // const [filterCategory, setFilterCategory] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterIncentiveCashBack, setFilterIncentiveCashBack] = useState("");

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

  // console.log("data", data);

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
    return <CommissionDetailsTable rowData={data} />;
  };
  const handleResetFilters = () => {
    // Clear all filter states
    setFilterCommissionNo("");
    setFilterCompany(null);
    setFilterCommissionType("");
    setFilterDealer(null);
    setFilterZone(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterIncentiveCashBack("");
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 30,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  return (
    <div>
      <h4>Search Commission</h4>
      <div className="my-4 grid grid-cols-1 gap-2 running-filter-border rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400 md:grid-cols-6">
        <Textinput
          label="Commission No"
          type="text"
          placeholder={"Commission No"}
          value={filterCommissionNo}
          onChange={(e) => setFilterCommissionNo(e.target.value)}
        />
        <div className="z-20">
          <label className="form-label">Company</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={companies}
            value={filterCompany}
            onChange={setFilterCompany}
          />
        </div>
        <Select
          label="Commission Type"
          value={filterCommissionType}
          onChange={(e) => setFilterCommissionType(e.target.value)}
          options={[
            {
              label: "Individual Dealer",
              value: 1,
            },
            { label: "Zone", value: 2 },
            { label: "Dealer Type", value: 3 },
          ]}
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
        <div className="">
          <label className="form-label">Zone</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={zones}
            value={filterZone}
            onChange={setFilterZone}
          />
        </div>
        {/* <div className='z-10'>
          <label className='form-label'>Category</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={categories}
            value={filterCategory}
            onChange={setFilterCategory}
          />
        </div> */}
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
          label="Incentive Cashback"
          value={filterIncentiveCashBack}
          onChange={(e) => setFilterIncentiveCashBack(e.target.value)}
          options={[
            { label: "Yes", value: "yes" },
            { label: "No", value: "no" },
          ]}
        />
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
                filterCommissionNo,
                filterCompany?.value,
                filterCommissionType,
                filterDealer?.value,
                filterZone?.value,
                //filterCategory?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterIncentiveCashBack,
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
        <Renderer permissions={[permissions.feedCommission.print]}>
          <Link
            to={new QSURL("/_print/old-feed-sales/feed-commission-print")
              .append("filterCommissionNo", filterCommissionNo)
              .append("filterCompany", filterCompany?.value)
              .append("filterCommissionType", filterCommissionType)
              .append("filterDealer", filterDealer?.value)
              .append("filterZone", filterZone?.value)
              // .append('filterCategory', filterCategory?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterIncentiveCashBack", filterIncentiveCashBack)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print Commission"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.feedCommission.create]}>
          <Link to="/old-feed-sales/create-feed-commission">
            <Button
              text={"Add Feed Commission"}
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
            <ExportCSV data={commissions} />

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
                <Column
                  header="Status"
                  className="min-w-32 border border-gray-300"
                  body={(rowData) => (
                    <Renderer
                      permissions={[permissions.feedCommission.approved]} // Pass permissions
                      status={rowData?.status?.status} // Pass the status
                    >
                      <UpdateCommissionStatus
                        onOpen={() => handleModalOpen(rowData?.status?.id)} // Fetch details on open
                        label={rowData?.status?.status} // Display the status label
                        details={details} // Pass the fetched details
                        onSuccess={getAll} // Refresh data on success
                      />
                    </Renderer>
                  )}
                  footer="Status"
                  footerClassName="border-0 text-center"
                />
                <Column
                  header="CMD"
                  footer="CMD"
                  body={rowExpansionTemplate}
                  frozen={width > 768}
                  footerClassName="border-0 text-center"
                />

                {/* <Column
                  header="CMD"
                  footer="CMD"
                  frozen={width > 768}
                  footerClassName="border-0 text-center"
                  body={(rowData) => (
                    <div className="flex items-center justify-center gap-2">

                      {rowExpansionTemplate(rowData)}


                      <Renderer permissions={[permissions.feedCommission.read]}>
                        <Link to={`/old-feed-sales/commission-details/${rowData?.action}`}>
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
                              className="action-btn bg-success-600 p-0.5 text-white"
                            >
                              <FaEye color="white" size={15} />
                            </button>
                          </Tooltip>
                        </Link>
                      </Renderer>
                    </div>
                  )}
                /> */}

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
                  header="Commission"
                  sortable
                  className="min-w-48 border border-gray-300"
                  body={(rowData) => (
                    <div>
                      <span>C No: {rowData?.commissionNo}</span>
                      <br />
                      <span className="text-blue-700 dark:text-blue-400">
                        C Date:{" "}
                        {dayjs(rowData?.commissionDate).format("DD-MM-YYYY")}
                      </span>
                    </div>
                  )}
                  frozen={width > 768} // Mark the column as frozen
                  footer="Commission"
                  footerClassName="border-0 text-center"
                />
                {/* <Column
                  field="commissionNo"
                  header="Commission No"
                  sortable
                  className="min-w-28 border border-gray-300"
                  frozen={width > 768} // Mark the column as frozen
                  footer="Commission No"
                  footerClassName="border-0 text-center"
                /> */}
                {/* <Column
                  field="commissionDate"
                  header="Commission Date"
                  sortable
                  className="min-w-40 border border-gray-300"
                  body={(rowData) =>
                    dayjs(rowData?.commissionDate).format("MMMM D, YYYY")
                  }
                  footer="Commission Date"
                  footerClassName="border-0 text-center"
                /> */}
                <Column
                  field="company"
                  header="Company"
                  sortable
                  className="min-w-40 border border-gray-300"
                  footer="Company"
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
                  field="zone"
                  header="Zone"
                  sortable
                  className="mx-auto min-w-40 border border-gray-300 text-center"
                  footer="Zone"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="commissionType"
                  header="Commission Type"
                  sortable
                  className="min-w-40 border border-gray-300"
                  footer="Commission Type"
                  footerClassName="border-0 text-center"
                /> */}
                <Column
                  header="Zone & C Type"
                  sortable
                  className="min-w-40 border border-gray-300"
                  body={(rowData) => (
                    <div>
                      <span>Zone: {rowData?.zone || "-"}</span>
                      <br />
                      <span className="">
                        C Type: {rowData?.commissionType || "-"}
                      </span>
                    </div>
                  )}
                  footer="Zone & C Type"
                  footerClassName="border-0 text-center"
                />

                {/* <Column
                  header="Commission Details"
                  className="min-w-56 border border-gray-300"
                  body={(rowData) => {
                    const items = rowData?.products || [];

                    const nf = (n) => Number(n || 0).toLocaleString();

                    return (
                      <div className="mx-auto w-full max-w-[280px]">
                        <div className="max-h-24 overflow-y-auto rounded-md px-2 py-1 text-[12px] leading-tight">
                          <div className="divide-y divide-gray-400/30">
                            {items.length ? (
                              items.map((detail, index) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between gap-2 py-1"
                                >
                                  <span
                                    className="truncate font-medium"
                                    title={detail?.product?.shortName || "N/A"}
                                  >
                                    {detail?.product?.shortName || "N/A"}
                                  </span>

                                  <span className="font-semibold tabular-nums">
                                    {nf(detail?.incentiveCashBack)} -{" "}
                                    {nf(detail?.currentProductAmount)}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <div className="py-1 text-center text-gray-500">
                                —
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }}
                  footer="Commission Details"
                  footerClassName="border-0 text-center"
                /> */}

                <Column
                  header="Commission Details"
                  className="min-w-80 border border-gray-300"
                  body={(rowData) => {
                    const items = rowData?.products || [];
                    const nf = (n) => Number(n || 0).toLocaleString();

                    return (
                      <div className="w-full max-w-[350px]">
                        {" "}
                        <div className="max-h-24 overflow-y-auto rounded-md px-2 py-1 text-[12px] leading-tight">
                          <div className="divide-y divide-gray-400/30">
                            {items.length ? (
                              items.map((detail, index) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between gap-3 py-1"
                                >
                                  <span
                                    className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-medium"
                                    title={detail?.product?.shortName || "N/A"}
                                  >
                                    {detail?.product?.shortName || "N/A"}
                                  </span>

                                  <span className="shrink-0 font-semibold tabular-nums">
                                    {nf(detail?.incentiveCashBack)} -{" "}
                                    {nf(detail?.currentProductAmount)}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <div className="py-1 text-center text-gray-500">
                                —
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  }}
                  footer="Commission Details"
                  footerClassName="border-0 text-center"
                />

                {/* <Column
                  field='category'
                  header='Category'
                  sortable
                  className='min-w-20 border border-gray-300'
                  footer='Category'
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
                  // field="pOverRideBy"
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
                  // field="salesOrder"
                  header='Status'
                  className='min-w-32 border border-gray-300'
                  body={(rowData) => (
                    <Renderer
                      permissions={[permissions.feedCommission.approved]} // Pass permissions
                      status={rowData?.status?.status} // Pass the status
                    >
                      <UpdateCommissionStatus
                        onOpen={() => handleModalOpen(rowData?.status?.id)} // Fetch details on open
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
                  // field="salesOrder"
                  header="Action"
                  className="min-w-40"
                  footer="Action"
                  footerClassName="border-0 text-center"
                  body={(row) => (
                    <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                      <Renderer permissions={[permissions.feedCommission.read]}>
                        <Link to={`/old-feed-sales/commission-details/${row?.action}`}>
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
                        permissions={[permissions.feedCommission.update]}
                      >
                        <Link to={`/old-feed-sales/update-commission/${row?.action}`}>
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
                        permissions={[permissions.feedCommission.delete]}
                      >
                        <DeleteCommissionDialog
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
export default FeedCommissionIndex;
