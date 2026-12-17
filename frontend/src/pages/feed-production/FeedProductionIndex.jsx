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
import { Link } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";
// Services
import ProductService from "@/services/ProductService";
//import FlockService from '@/services/FlockService';

// specific components
import DeleteFeedProductionDialog from "@/components/encaps/feed-productions/DeleteFeedProductionDialog";
import UpdateFeedProductionStatus from "@/components/encaps/feed-productions/UpdateFeedProductionStatus";
import FeedProductionDetails from "@/components/encaps/feed-productions/FeedProductionDetails";
import { FiRotateCw } from "react-icons/fi";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import SectorService from "@/services/SectorService";
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import ChildCategoryService from "@/services/ChildCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import FeedProductionService from "@/services/FeedProductionService";

const FeedProductionIndex = () => {
  const [selectedIds, setSelectedIds] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false); // State to manage clearing selected rows
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(30);
  const [totalRows, setTotalRows] = useState(0);

  // Handle selected rows
  const handleSelectedRowsChange = (state) => {
    const ids = state.selectedRows.map((row) => row.id);
    setSelectedIds(ids);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value); // Set status from event target value
  };

  const handleMultiStatusUpdate = async () => {
    if (!status || selectedIds.length === 0) {
      toast.error("Please select at least one record and a status.");
      return;
    }
    try {
      setLoading(true);
      const payload = {
        status,
        ids: selectedIds,
      };
      // Use the service class method instead of directly using axios
      const feedProductionService = new FeedProductionService();
      const response = await feedProductionService.updateMultiStatus(payload);
      toast.success("Statuses updated successfully");
      setSelectedIds([]); // Clear selected rows in UI
      setToggleCleared(!toggleCleared); // Additional toggle to force DataTable to clear selected rows
      setStatus(""); // Reset status input
      await getAll(); // Refresh table data after the update
      setLoading(false);
    } catch (error) {
      toast.error("Error updating statuses: " + error.message);
      setLoading(false);
    }
  };
  // Columns for showing data
  const COLUMNS = [
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  FarmFeedProduction details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new FeedProductionService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.feedFarmProduction.approved]}
            status={row?.status?.status}
          >
            <UpdateFeedProductionStatus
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
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "3rem",
    },
    {
      name: "Production Id",
      selector: (row) => row?.productionId,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Product",
      selector: (row) => row?.product,
      sortable: true,
      width: "9rem",
      wrap: true,
    },
    {
      name: "Sector",
      selector: (row) => row?.sector,
      sortable: true,
      width: "9rem",
      wrap: true,
    },
    {
      name: "P Date",
      selector: (row) => row?.productionDate,
      sortable: true,
      format: (row) => dayjs(row?.productionDate)?.format("MMMM D, YYYY"),
      wrap: true,
      width: "9rem",
    },
    {
      name: "Exp Date",
      selector: (row) => row?.expDate,
      sortable: true,
      format: (row) => dayjs(row?.expDate)?.format("MMMM D, YYYY"),
      wrap: true,
      width: "9rem",
    },
    {
      name: "Qty",
      selector: (row) => row?.qty,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "Batch No",
      selector: (row) => row?.batchNo,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "Note",
      selector: (row) => row?.note,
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
    // {
    //   name: 'Status',
    //   selector: (row) => row?.status,
    //   cell: (row) => {
    //     //  FarmFeedProduction details
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //         const data = await new FeedProductionService().getOne(id);
    //         setDetails(data);
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }
    //     return (
    //       <Renderer
    //         permissions={[permissions.feedFarmProduction.approved]}
    //         status={row?.status?.status}
    //       >
    //         <UpdateFeedProductionStatus
    //           onOpen={() => getOne(row?.status?.id)}
    //           label={row?.status?.status}
    //           details={details}
    //           onSuccess={getAll}
    //         />
    //       </Renderer>
    //     );
    //   },
    // },
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new FeedProductionService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.feedFarmProduction.read]}>
              <EffectModal
                title="Farm Feed Production Details"
                label="Details"
                className="max-w-4xl"
                labelClass="btn-success"
                // Or any of the sizes: 'sm', 'md', 'lg', 'xl', '2xl', 'full'
                onOpen={() => getOne(id)}
              >
                <FeedProductionDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.feedFarmProduction.update]}>
              <Link to={`/update-feed-production/${row?.action}`}>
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
            <Renderer permissions={[permissions.feedFarmProduction.delete]}>
              <DeleteFeedProductionDialog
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

  // farm-f-production list
  const [farmfeedproductions, setFarmFeedProductions] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  async function getAll(
    filterFeedProduction,
    filterSector,
    filterChildCategory,
    filterProduct,
    filterStatus,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new FeedProductionService().getAll(
        filterFeedProduction,
        filterSector,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );
      console.log("Fetched data sector and date:", data);
      //setFarmFeedProductions(data);
      setFarmFeedProductions(data.mergedData);
      setTotalItems(data.total);
      setTotalRows(data.total); // Set total rows for pagination
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      filterFeedProduction,
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
      start,
      end,
      page,
      rowsPerPage,
    );
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (newRowsPerPage, page) => {
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset to first page when changing rows per page
    getAll(
      filterFeedProduction,
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
      start,
      end,
      1, // Always go to first page when changing rows per page
      newRowsPerPage,
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getChildCateProApproveList();
      //const secData = await new SectorService().getFarmList();
      //const secData = await new SectorService().getSectorFilterList();
      const secData = await new SectorService().getFarmFilterList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setProducts(pros);
      setSectors(secs);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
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
      farmfeedproductions?.map((fep) => ({
        ...fep,
        product: `${fep?.product?.productName}`,
        sector: sectorLabel(fep?.sector),

        sectorCode: toSectorCode(fep?.sector),
        action: fep?.id,
        status: {
          id: fep?.id,
          status: fep?.status,
        },
      })),
    [farmfeedproductions],
  );
  // Form state
  const [productId, setProductId] = useState("");
  const [sectorId, setSectorId] = useState("");
  const [productionDate, setDate] = useState("");
  const [expDate, setExpDate] = useState("");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  //Filtering state
  const [filterFeedProduction, setFilterFeedProduction] = useState("");
  const [filterSector, setFilterSectorId] = useState(null);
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
      payload.append("productId", productId);
      payload.append("sectorId", sector?.value);
      payload.append("productionDate", productionDate);
      payload.append("expDate", expDate);
      payload.append("qty", qty);
      payload.append("note", note);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new FeedProductionService().create(payload);

      const msg = "Farm Feed Production added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductId("");
      setSectorId("");
      setDate("");
      setExpDate("");
      setQty("");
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

  const statusOptions = [
    { label: "Approved", value: "approved" },
    { label: "Pending", value: "pending" },
    { label: "Declined", value: "declined" },
  ];

  // Calculate total qty
  const calculateTotalQty = () => {
    return farmfeedproductions.reduce(
      (total, item) => total + (parseFloat(item.qty) || 0),
      0,
    );
  };

  const groupedProductions = farmfeedproductions.reduce((acc, item) => {
    const key = `${item?.sector?.name || "Unknown Sector"}__${
      item?.product?.productName || "Unknown Product"
    }`;

    if (!acc[key]) {
      acc[key] = {
        productName: item?.product?.productName || "Unknown Product",
        sectorName: sectorLabel(item?.sector, "Unknown Sector"),
        qty: parseFloat(item.qty) || 0,
      };
    } else {
      acc[key].qty += parseFloat(item.qty) || 0;
    }

    return acc;
  }, {});

  const groupedArray = Object.values(groupedProductions);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterFeedProduction("");
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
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
      <SearchFilterCard
        title="Search Farm Feed Production"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
        <Textinput
          label="Production Id"
          type="text"
          placeholder={"Production Id"}
          value={filterFeedProduction}
          onChange={(e) => setFilterFeedProduction(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Sector</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterSector}
            onChange={setFilterSectorId}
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
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              getAll(
                filterFeedProduction,
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterStatus,
                start,
                end,
              );
              setHasSearched(true);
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
        <Renderer permissions={[permissions.feedFarmProduction.print]}>
          <Link
            to={new QSURL("/_print/feed-production-print")
              .append("filterFeedProduction", filterFeedProduction)
              .append("filterSector", filterSector?.value)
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
        <Renderer permissions={[permissions.feedFarmProduction.create]}>
          <Link to="/feed-production-create">
            <Button
              text={"Add Farm Feed Production"}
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
          <ExportCSV data={farmfeedproductions} />
          <Renderer permissions={[permissions.feedFarmProduction.status]}>
            {selectedIds.length > 0 && (
              <div className="float-right mb-4 flex items-center">
                <div className="mr-4">
                  <h6 className="font-semibold">Multi Select Status</h6>
                  <Select
                    value={status}
                    onChange={handleStatusChange}
                    options={statusOptions}
                    placeholder="Select Option"
                    className="block w-full rounded-lg border border-blue-600 p-2.5 text-sm text-gray-900 ring-blue-500 focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-blue-500 dark:focus:ring-blue-500"
                  />
                </div>
                <Button
                  text={loading ? "Updating..." : "Update Status"}
                  onClick={handleMultiStatusUpdate}
                  className="mt-67 rounded bg-green-600 px-2 py-1 text-white"
                  disabled={loading}
                />
              </div>
            )}
          </Renderer>

          {hasSearched && (
            <div>
              <div>
                <h5 style={{ fontSize: "16px" }}>Total Production</h5>
              </div>

              <div>
                {Object.values(
                  groupedArray.reduce((acc, item) => {
                    const { sectorName, productName, qty } = item;

                    if (!acc[sectorName]) {
                      acc[sectorName] = {
                        sectorName,
                        products: [],
                        totalQty: 0,
                      };
                    }

                    acc[sectorName].products.push({ productName, qty });
                    acc[sectorName].totalQty += qty;

                    return acc;
                  }, {}),
                ).map((group, index) => (
                  <div
                    key={index}
                    style={{
                      border: "1px solid green",
                      padding: "5px",
                      borderRadius: "8px",
                      marginBottom: "5px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: "5px",
                      }}
                    >
                      <div style={{ fontWeight: "bold", fontSize: "14px" }}>
                        {group.sectorName}
                      </div>
                      <div
                        style={{
                          fontWeight: "bold",
                          backgroundColor: "#eaffea",
                          padding: "2px 4px",
                          borderRadius: "6px",
                          border: "1px solid green",
                          color: "#006400",
                          fontSize: "12px",
                        }}
                      >
                        Total: {group.totalQty}
                      </div>
                    </div>

                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}
                    >
                      {group.products.map((p, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            padding: "5px 10px",
                            borderRadius: "4px",
                            fontWeight: "bold",
                            fontSize: "13px",
                          }}
                        >
                          <span>{p.productName}</span>
                          <span style={{ margin: "0 4px" }}>-</span>
                          <span>{p.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Overall Total at Bottom */}
              <div
                style={{
                  marginTop: "5px",
                  paddingTop: "5px",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <div
                  style={{
                    fontWeight: "bold",
                    padding: "2px 4px",
                    border: "1px solid green",
                    borderRadius: "6px",
                    backgroundColor: "#f6fff6",
                    color: "#006400",
                    fontSize: "12px",
                  }}
                >
                  Total Quantity: {calculateTotalQty()}
                </div>
              </div>
            </div>
          )}

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Feed Production"
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationServer // Enable server-side pagination
            paginationTotalRows={totalRows} // Total rows from backend
            paginationDefaultPage={currentPage} // Current page
            paginationPerPage={rowsPerPage} // Rows per page
            paginationRowsPerPageOptions={[10, 30, 50, 100]} // Rows per page options
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
            selectableRows
            onSelectedRowsChange={handleSelectedRowsChange}
            clearSelectedRows={toggleCleared} // Clear selected rows after update
          />
        </Card>
      )}
    </div>
  );
};
export default FeedProductionIndex;
