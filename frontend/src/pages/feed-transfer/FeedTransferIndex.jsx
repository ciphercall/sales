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
import FeedTransferData from "@/components/encaps/feed-transfers/feed-transfer/FeedTransferData";
import FeedTransferDetailsTable from "@/components/encaps/feed-transfers/feed-transfer/FeedTransferDetailsTable";

import SectorService from "@/services/SectorService";

// Services
import ProductService from "@/services/ProductService";
import { FiRotateCw } from "react-icons/fi";

// specific components
import DeleteFeedTransferDialog from "@/components/encaps/feed-transfers/DeleteFeedTransferDialog";
import UpdateFeedTransferStatus from "@/components/encaps/feed-transfers/UpdateFeedTransferStatus";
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
import FeedTransferService from "@/services/FeedTransferService";
import LabourInfoService from "@/services/LabourInfoService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { sectorLabel } from "@/services/SectorService";

const FeedTransferIndex = () => {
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

  // const handleNavigateTransferChalan = (row) => {
  //   // console.log("row", row);
  //   localStorage.setItem('feedTransfer', JSON.stringify(row));
  //   navigate(`/feed-transfer-chalan?id=${row?.id}`);
  // };

  // with validation status approved
  const handleNavigateTransferChalan = (row) => {
    // if (row?.status?.status !== 'approved') {
    if (
      row?.status?.status !== "approved" &&
      row?.status?.status !== "received"
    ) {
      toast.error("Transfer must be approved before generating an Challan!");
      return;
    }

    localStorage.setItem("feedTransfer", JSON.stringify(row));
    navigate(`/feed-transfer-chalan?id=${row?.id}`);
  };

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

  // feed-transfer list
  const [feedtransfers, setFeedTransfers] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [productId, setProductId] = useState("");

  const [toStores, setToStores] = useState([]);
  //transferHead to fromStore state
  const [sectors, setSectors] = useState([]);
  const [fromStoreOptions, setFromStoreOptions] = useState([]);
  const [labInfos, setLabInfos] = useState([]);

  const [details, setDetails] = useState(null); // State to store sales order details
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new FeedTransferService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    filterTrId,
    filterTransferHead,
    filterFromStore,
    filterToStore,
    filterChildCategory,
    filterProduct,
    filterTrType,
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
      const response = await new FeedTransferService().getAll(
        filterTrId,
        filterTransferHead,
        filterFromStore,
        filterToStore,
        filterChildCategory,
        filterProduct,
        filterTrType,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setFeedTransfers(data);
      setFeedTransfers(response.mergedData);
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
      filterTrId,
      filterTransferHead,
      filterFromStore?.value,
      filterToStore?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      filterStatus,
      start,
      end,
      backendPage, // Pass 1-based page to API
      event.rows,
    );
  };

  async function getSupplements() {
    try {
      //const proData = await new ProductService().getApproveProList();
      const proData = await new ProductService().getChildCateProApproveList();
      const secData = await new SectorService().getSecList();
      //const secFData = await new SectorService().getSecList();
      const secFData = await new SectorService().getSectorFilterList();
      const labData = await new LabourInfoService().getLabInfoList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      // const optProducts = proData?.map((item, i) => ({
      //   label: item?.productName,
      //   value: item?.id || i,
      // }));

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

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const secsF = secFData?.map((secf) => ({
        label: `${sectorLabel(secf)} (${!!Number(secf?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: secf.id,
        isSalesPoint: secf.isSalesPoint,
        isFarm: secf.isFarm,
      }));
      const lbs = labData?.map((lab) => ({
        // label: lab?.labourName,
        label: ` ${lab?.labourName}-${lab?.name}`,
        value: lab?.id,
      }));
      //setProducts(optProducts);
      setProducts(pros);
      setChildCategories(chis);
      setToStores(secs);
      setSectors(secsF);
      setLabInfos(lbs);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(
      filterTrId,
      filterTransferHead,
      filterFromStore?.value,
      filterToStore?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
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
      feedtransfers?.map((ftr) => ({
        ...ftr,

        tStoreN: `${ftr?.tStore?.name}`,
        fromStoreN: `${ftr?.fromStore?.name}`,
        tStore: `${ftr?.tStore?.name}-${ftr?.tStore?.inchargePhone}(${ftr?.tStore?.description})`,
        fromStore: `${ftr?.fromStore?.name}-${ftr?.fromStore?.inchargePhone}(${ftr?.fromStore?.description}) `,
        description: ftr?.fromStore?.description,
        labInfo: {
          name: `${ftr?.labInfo?.labourName}-${ftr?.labInfo?.name}`,
        },
        action: ftr?.id,
        status: {
          id: ftr?.id,
          status: ftr?.status,
        },
      })),
    [feedtransfers],
  );
  // Form state
  const [transferHead, setTransferHead] = useState("");
  const [trType, setTrType] = useState("");
  const [fromStore, setFromStore] = useState("");
  const [toStore, setToStore] = useState("");
  const [transportType, setTransportType] = useState("");
  const [driverName, setDriverName] = useState("");
  const [mobile, setMobile] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [date, setDate] = useState("");
  const [loadBy, setLoadBy] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  //Filtering state
  const [filterTrId, setFilterTrId] = useState("");
  const [filterTransferHead, setFilterTransferHead] = useState("");
  const [filterFromStore, setFilterFromStore] = useState(null);
  const [filterToStore, setFilterToStore] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterTrType, setFilterTrType] = useState("");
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

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("transferHead", transferHead);
      payload.append("trType", trType);
      payload.append("fromStore", fromStore);
      payload.append("toStore", toStore);
      payload.append("transportType", transportType);
      payload.append("driverName", driverName);
      payload.append("mobile", mobile);
      payload.append("vehicleNo", vehicleNo);
      payload.append("date", date);
      payload.append("loadBy", loadBy);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new FeedTransferService().create(payload);

      const msg = "Feed Transfer added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setTransferHead("");
      setTrType("");
      setFromStore("");
      setToStore("");
      setTransportType("");
      setDriverName("");
      setMobile("");
      setVehicleNo("");
      setDate("");
      setLoadBy("");
      setNote("");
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

  const chalanBodyTemplate = (transfer) => {
    return (
      <div className="flex items-center justify-center gap-2">
        <Renderer permissions={[permissions.feedTransfer.posChallan]}>
          <button
            onClick={() => handleNavigateTransferChalan(transfer)}
            className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
          >
            <HiOutlineNewspaper size={16} />
          </button>
        </Renderer>
        <FeedTransferDetailsTable rowData={transfer} />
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
    setFilterTrId("");
    setFilterTransferHead("");
    setFilterFromStore(null);
    setFilterToStore(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterTrType("");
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
  return (
    <div>
      <SearchFilterCard
        title="Search Feed Transfer"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Transfer Id"
          type="text"
          placeholder={"Transfer Id"}
          value={filterTrId}
          onChange={(e) => setFilterTrId(e.target.value)}
        />
        <Select
          label="Transfer Head"
          value={filterTransferHead}
          onChange={(e) => setFilterTransferHead(e.target.value)}
          options={[
            { label: "Sales Point", value: "Sales Point From" },
            {
              label: "Farm",
              value: "Farm From",
            },
          ]}
        />
        <div className="z-20">
          <label className="form-label">Transfer From</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterFromStore}
            onChange={setFilterFromStore}
          />
        </div>
        <div className="z-20">
          <label className="form-label">Transfer To</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={toStores}
            value={filterToStore}
            onChange={setFilterToStore}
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
          label="Transfer Type"
          value={filterTrType}
          onChange={(e) => setFilterTrType(e.target.value)}
          options={[
            {
              label: "Sales Point Transfer",
              value: "Sales Point",
            },
            { label: "Farm Transfer", value: "Farm" },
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
                filterTrId,
                filterTransferHead,
                filterFromStore?.value,
                filterToStore?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterTrType,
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
        <Renderer permissions={[permissions.feedTransfer.print]}>
          <Link
            to={new QSURL("/_print/feed-transfer-print")
              .append("filterTrId", filterTrId)
              .append("filterTransferHead", filterTransferHead)
              .append("filterFromStore", filterFromStore?.value)
              .append("filterToStore", filterToStore?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterTrType", filterTrType)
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
        <Renderer permissions={[permissions.feedTransfer.create]}>
          <Link to="/feed-trans-create">
            <Button
              text={"Add Feed Transfer"}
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
          <ExportCSV data={feedtransfers} />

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
              scrollable
              dataKey="id"
            >
              <Column
                header="Status"
                className="min-w-32 border border-gray-300"
                body={(rowData) => (
                  <Renderer
                    permissions={[permissions.feedTransfer.approved]}
                    status={rowData?.status?.status}
                  >
                    <UpdateFeedTransferStatus
                      onOpen={() => getOne(rowData?.status?.id)}
                      label={rowData?.status?.status}
                      details={details}
                      onSuccess={getAll}
                    />
                  </Renderer>
                )}
                footer="Status"
                footerClassName="border-0 text-center"
              />

              {/* Frozen Columns */}

              <Column
                field=""
                header="CH/FTD"
                body={chalanBodyTemplate}
                className="min-w-20 border border-gray-300"
                frozen={width > 768} // Mark the column as frozen
                footer="Ch/FTD"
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
                field="trId"
                header="Tr ID"
                sortable
                className="min-w-28 border border-gray-300"
                frozen={width > 768} // Mark the column as frozen
                footer="Tr Id"
                footerClassName="border-0 text-center"
              />
              {/* Scrollable Columns */}
              <Column
                field="date"
                header="Tr Date"
                sortable
                className="min-w-40 border border-gray-300"
                body={(rowData) => dayjs(rowData?.date).format("MMMM D, YYYY")}
                footer="Tr Date"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Transfer H & T"
                sortable
                className="min-w-48 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span className="text-green-700 dark:text-green-400">
                      Transfer Head: {rowData?.transferHead || "N/A"}
                    </span>
                    <br />
                    <span className="text-blue-700 dark:text-blue-400">
                      Transfer Type: {rowData?.trType || "N/A"}
                    </span>
                  </div>
                )}
                footer="Transfer Head & Type"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                field='transferHead'
                header='Tr Head'
                sortable
                className='min-w-28 border border-gray-300'
                footer='Tr Head'
                footerClassName='border-0 text-center'
              />
              <Column
                field='trType'
                header='Transfer Type'
                sortable
                className='min-w-40 mx-auto text-center border border-gray-300'
                footer='Transfer Type'
                footerClassName='border-0 text-center'
              /> */}
              <Column
                field="fromStoreN"
                header="Transfer From"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Transfer From"
                footerClassName="border-0 text-center"
              />
              <Column
                field="tStoreN"
                header="Transfer To"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Transfer To"
                footerClassName="border-0 text-center"
              />
              <Column
                header="Transfer Details"
                className="min-w-48 border border-gray-300 text-xs font-semibold"
                body={(rowData) => (
                  <div className="space-y-1 text-xs">
                    {rowData.details?.map((detail, index) => (
                      <div key={index}>
                        {detail.product?.shortName || "N/A"}:{" "}
                        {detail.bagQty || "N/A"}Bag ({detail.qty || "N/A"}Kg)
                      </div>
                    ))}
                  </div>
                )}
                footer="Transfer Details"
                footerClassName="border-0 text-center text-xs"
              />
              <Column
                header="Transport & Driver"
                sortable
                className="min-w-48 border border-gray-300"
                body={(rowData) => (
                  <div>
                    <span>T Type: {rowData?.transportType || "N/A"}</span>
                    <br />
                    <span>Vh No: {rowData?.vehicleNo || "N/A"}</span>
                    <br />
                    <span>D Name: {rowData?.driverName || "N/A"}</span>
                    <br />
                    <span>D Phone: {rowData?.mobile || "N/A"}</span>
                    <br />
                    {/* <span>LoadBy: {rowData?.loadBy || 'N/A'}</span> */}
                  </div>
                )}
                footer="Transport & Driver"
                footerClassName="border-0 text-center"
              />
              {/* <Column
                field='transportType'
                header='Transport Type'
                sortable
                className=' min-w-30 border border-gray-300'
                footer='Transport Type'
                footerClassName='border-0 text-center'
              />
              <Column
                field='driverName'
                header='Driver Name'
                sortable
                className='min-w-40 border border-gray-300'
                footer='Driver Name'
                footerClassName='border-0 text-center'
              />
              <Column
                field='mobile'
                header='Mobile'
                sortable
                className=' min-w-40 border border-gray-300'
                footer='Mobile'
                footerClassName='border-0 text-center'
              />
              <Column
                field='vehicleNo'
                header='Vehicle No'
                sortable
                className=' min-w-40 border border-gray-300'
                footer='Vehicle No'
                footerClassName='border-0 text-center'
              />*/}
              <Column
                field="labInfo.name"
                header="Load By"
                sortable
                className="min-w-40 border border-gray-300"
                footer="Load By"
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
                    permissions={[permissions.feedTransfer.approved]}
                    status={rowData?.status?.status}
                  >
                    <UpdateFeedTransferStatus
                      onOpen={() => getOne(rowData?.status?.id)}
                      label={rowData?.status?.status}
                      details={details}
                      onSuccess={getAll}
                    />
                  </Renderer>
                )}
                footer='Status'
                footerClassName='border-0 text-center'
              /> */}
              <Column
                header="Action"
                className="min-w-40"
                footer="Action"
                footerClassName="border-0 text-center"
                body={(row) => (
                  <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                    <Renderer permissions={[permissions.feedTransfer.read]}>
                      {/* <Link to={`/feed-transfer-details/${row?.action}`}>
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
                      </Link> */}
                    </Renderer>
                    <Renderer permissions={[permissions.feedTransfer.update]}>
                      <Link to={`/update-feed-transfer/${row?.action}`}>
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
                    <Renderer permissions={[permissions.feedTransfer.delete]}>
                      <DeleteFeedTransferDialog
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
export default FeedTransferIndex;
