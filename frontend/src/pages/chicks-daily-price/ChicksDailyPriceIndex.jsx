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
import { Link } from "react-router-dom";
// New data table
// import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";
import { FiRotateCw } from "react-icons/fi";

//
import ChicksDPHistoryData from "@/components/encaps/chicks-daily-prices/chicks-daily-price/ChicksDPHistoryData";
import ChicksDPHistoryTable from "@/components/encaps/chicks-daily-prices/chicks-daily-price/ChicksDPHistoryTable";
// Services
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";

// specific components
import ChicksDailyPriceDetails from "@/components/encaps/chicks-daily-prices/ChicksDailyPriceDetails";
import UpdateChicksDailyPriceModal from "@/components/encaps/chicks-daily-prices/UpdateChicksDailyPriceModal";
import DeleteChicksDailyPriceDialog from "@/components/encaps/chicks-daily-prices/DeleteChicksDailyPriceDialog";
import UpdateChicksDailyPriceStatus from "@/components/encaps/chicks-daily-prices/UpdateChicksDailyPriceStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import ChildCategoryService from "@/services/ChildCategoryService";
import ChicksZoneService from "@/services/ChicksZoneService";

//react prime table
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
// import { FaEdit, FaEye } from "react-icons/fa";

import { InputText } from "primereact/inputtext";
import useWidth from "@/hooks/useWidth";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import ChicksDailyPriceService from "@/services/ChicksDailyPriceService";

const ChicksDailyPriceIndex = () => {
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
      await new ChicksDailyPriceService().updateMultiStatus({
        ids,
        status: bulkStatus,
      });
      toast.success(`Updated ${ids.length} rows → ${bulkStatus}`);
      setSelectedRows([]);
      getAll(
        // filterCategory?.value,
        filterChildCategory?.value,
        filterProduct?.value,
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

  const [expandedRows, setExpandedRows] = useState(null);
  const { width } = useWidth();

  // chicks dailyPrice list

  const [chicksdailyprices, setChicksDailyPrices] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [czones, setCZones] = useState([]);

  //filtering
  const [childCategories, setChildCategories] = useState([]);

  async function getAll(
    // filterCategory,
    filterChildCategory,
    filterProduct,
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
      const response = await new ChicksDailyPriceService().getAll(
        // filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setChicksDailyPrices(data);
      setChicksDailyPrices(response.mergedData);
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
      // filterCategory?.value,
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
      const proData = await new ProductService().getChildCateProApproveList();
      const cateData = await new CategoryService().getCateList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      const cZoneData = await new ChicksZoneService().getAll();

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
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

      const czns = cZoneData?.map((czn) => ({
        label: czn?.zoneName,
        value: czn?.id,
      }));

      setProducts(pros);
      setCategories(cates);
      setChildCategories(chis);
      setCZones(czns);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(
      //filterCategory?.value,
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
      chicksdailyprices?.map((cdpr) => ({
        ...cdpr,
        product: `${cdpr?.product?.productName} (${cdpr?.product?.basePrice})`,
        category: cdpr?.category?.name,
        cZone: cdpr?.cZone?.zoneName,
        action: cdpr?.id,
        status: {
          id: cdpr?.id,
          status: cdpr?.status,
        },
      })),
    [chicksdailyprices],
  );

  // Form state
  const [pId, setProductId] = useState("");
  const [cZoneId, setCZoneId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");
  const [pCost, setPCost] = useState("");
  const [mrp, setMrp] = useState("");
  const [salePrice, setSalePrice] = useState("");
  const [date, setDate] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  //const [filterCategory, setFilterCategoryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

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
      payload.append("pId", pId);
      payload.append("cZoneId", cZoneId);
      payload.append("categoryId", categoryId);
      payload.append("subCategoryId", subCategoryId);
      payload.append("childCategoryId", childCategoryId);
      payload.append("pCost", pCost);
      payload.append("mrp", mrp);
      payload.append("salePrice", salePrice);
      payload.append("date", date);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new ChicksDailyPriceService().create(payload);

      const msg = "Chicks Daily price added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductId("");
      setCZoneId("");
      setCategoryId("");
      setSubCategoryId("");
      setChildCategoryId("");
      setPCost("");
      setMrp("");
      setSalePrice("");
      setDate("");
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
  //prime react table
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

  const rowExpansionTemplate = (data) => {
    return <ChicksDPHistoryTable rowData={data} />;
  };

  // console.log("data", chicksdailyprices);

  //Action buttons cell renderer
  const actionTemplate = (row) => {
    const [details, setDetails] = useState(null);

    const { id } = row;

    async function getOne(id) {
      try {
        const data = await new ChicksDailyPriceService().getOne(id);
        setDetails(data);
      } catch (err) {
        console.log(err);
      }
    }

    return (
      <div className="flex justify-center space-x-2 rtl:space-x-reverse">
        <Renderer permissions={[permissions.chicksDailyPrice.read]}>
          <EffectModal
            title="Chicks Daily Price Details"
            label="Details"
            labelClass="btn-success"
            onOpen={() => getOne(id)}
          >
            <ChicksDailyPriceDetails details={details} />
          </EffectModal>
        </Renderer>
        <Renderer permissions={[permissions.chicksDailyPrice.update]}>
          <UpdateChicksDailyPriceModal
            onOpen={() => getOne(id)}
            details={details}
            onSuccess={getAll}
          />
        </Renderer>
        <Renderer permissions={[permissions.chicksDailyPrice.delete]}>
          <DeleteChicksDailyPriceDialog
            id={row?.action}
            onSuccess={getAll}
            name={""}
          />
        </Renderer>
      </div>
    );
  };

  //try date edit inline
  const onCellEditComplete = async (e) => {
    const { rowData, newValue, field, originalEvent: event } = e;

    const payload = new FormData();
    payload.append("_method", "PATCH");
    payload.append("id", rowData.id);

    if (newValue !== rowData[field]) {
      try {
        if (field === "date") {
          const formattedDate = dayjs(newValue).format("YYYY-MM-DD");
          payload.append(field, formattedDate);
          console.log("Updating date:", formattedDate);

          payload.append("salePrice", rowData.salePrice);
        } else if (field === "salePrice") {
          if (!newValue) {
            toast.error("Sale price cannot be empty!");
            return;
          }
          payload.append(field, newValue);
          console.log("Updating salePrice:", newValue);
        }

        console.log("Payload before update:", [...payload]);

        await new ChicksDailyPriceService().update(rowData.id, payload);

        const updatedData = [...chicksdailyprices];
        const index = updatedData.findIndex(
          (salePrice) => salePrice.id === rowData.id,
        );
        if (index !== -1) {
          updatedData[index][field] = newValue;
          setChicksDailyPrices(updatedData);
        }

        await getAll();
        toast.success("Data updated successfully!");
      } catch (error) {
        console.error("Error updating data:", error);
        toast.error("Failed to update data!");
        event.preventDefault();
      }

      // Log debugging
      console.log("Row Data:", rowData);
      console.log("New Value:", newValue);
      console.log("Field:", field);
    }
  };

  const textEditor = (options) => {
    return (
      <InputText
        className="!w-20 py-1 pl-2"
        type="text"
        value={options.value}
        onChange={(e) => options.editorCallback(e.target.value)}
      />
    );
  };

  const dateEditor = (options) => {
    return (
      <InputText
        type="date"
        className="!w-36 py-1 pl-2"
        value={dayjs(options.value).format("YYYY-MM-DD")} // Ensure input format is correct
        onChange={(e) => options.editorCallback(e.target.value)}
      />
    );
  };

  const handleResetFilters = () => {
    // Clear all filter states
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
  return (
    <div>
      <SearchFilterCard
        title="Search Chicks Daily Price"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        {/* <div className="z-10">
          <label className="form-label">Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={categories}
            value={filterCategory}
            onChange={setFilterCategoryId}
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
                //filterCategory?.value,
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
        <Renderer permissions={[permissions.chicksDailyPrice.print]}>
          <Link
            to={new QSURL("/_print/chicks-dp-print")
              // .append("filterCategory", filterCategory?.value)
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
        <Renderer permissions={[permissions.chicksDailyPrice.create]}>
          <Link to="/chicks-dp-create">
            <Button
              text={"Add Chicks Daily Price"}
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
          {/* <ExportCSV data={chicksdailyprices} /> */}
          {/* Toolbar */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ExportCSV data={chicksdailyprices} />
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
          <DataTable
            value={data}
            showGridlines
            stripedRows
            size="small"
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
            // className={`custom-table text-sm border border-gray-300`}
            rowsPerPageOptions={[25, 50, 75, 100]}
            scrollable // Enable scrollable for non-frozen columns
            dataKey="id"
            editMode="cell"
            onCellEditComplete={onCellEditComplete}
            selection={selectedRows}
            onSelectionChange={(e) => {
              setSelectedRows(e.value);
              if (e.value.length > 0) {
                setShowBulkPop(true);
              } else {
                setShowBulkPop(false);
              }
            }}
          >
            <Column
              selectionMode="multiple"
              headerStyle={{ width: "3rem" }}
              bodyStyle={{ textAlign: "center" }}
              frozen={width > 768}
            />
            <Column
              header="Status"
              className="min-w-35 border border-gray-300"
              body={(rowData) => {
                const [details, setDetails] = useState(null);

                // Get details
                async function getOne(id) {
                  try {
                    const data = await new ChicksDailyPriceService().getOne(id);
                    setDetails(data);
                  } catch (err) {
                    console.log(err);
                  }
                }

                return (
                  <Renderer
                    permissions={[permissions.chicksDailyPrice.approved]}
                    status={rowData?.status?.status}
                  >
                    <UpdateChicksDailyPriceStatus
                      onOpen={() => getOne(rowData?.status?.id)}
                      label={rowData?.status?.status}
                      details={details}
                      onSuccess={getAll}
                    />
                  </Renderer>
                );
              }}
              footer="Status"
              footerClassName="border-0 text-center"
              frozen={width > 768}
            />
            <Column
              header="DPH"
              footer="DPH"
              body={rowExpansionTemplate}
              frozen={width > 768}
              footerClassName="border-0 text-center"
            />
            {/* Frozen Columns start */}
            <Column
              field="id"
              header="ID"
              sortable
              className="min-w-16 border border-gray-300" // Added border classes
              frozen={width > 768} // Mark the column as frozen
              footer="ID"
              footerClassName="border-0 text-center"
            />

            {/* <Column
              field='category'
              header='Category'
              sortable
              className='min-w-28 border border-gray-300'
              frozen={width > 768} // Mark the column as frozen
              footer='Category'
              footerClassName='border-0 text-center'
            /> */}
            <Column
              field="product"
              header="Product"
              sortable
              className="min-w-48 border border-gray-300"
              footer="Product"
              footerClassName="border-0 text-center"
            />

            {/* Scrollable Columns */}
            <Column
              field="cZone"
              header="CZone"
              sortable
              className="min-w-28 border border-gray-300"
              footer="CZone"
              footerClassName="border-0 text-center"
            />
            <Column
              field="date"
              header="Date"
              sortable
              className="min-w-40 border border-gray-300"
              body={(rowData) => dayjs(rowData?.date).format("MMMM D, YYYY")}
              editor={(options) => dateEditor(options)}
              onCellEditComplete={onCellEditComplete}
              footer="Date"
              footerClassName="border-0 text-center"
            />
            <Column
              field="pCost"
              header="PCost"
              sortable
              className="min-w-20 border border-gray-300"
              footer="PCost"
              footerClassName="border-0 text-center"
            />
            <Column
              field="mrp"
              header="Mrp"
              sortable
              className="mx-auto min-w-40 border border-gray-300 text-center"
              footer="Mrp"
              footerClassName="border-0 text-center"
            />
            <Column
              field="salePrice"
              header="Sale Price"
              sortable
              className="min-w-40 border border-gray-300"
              editor={(options) => textEditor(options)}
              onCellEditComplete={onCellEditComplete}
              footer="Sale Price"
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
              // field="salesOrder"
              header="Action"
              className="min-w-40"
              body={actionTemplate}
              footer="Action"
              footerClassName="border-0 text-center"
            />
          </DataTable>
        </Card>
      )}
    </div>
  );
};
export default ChicksDailyPriceIndex;
