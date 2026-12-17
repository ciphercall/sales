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
import FeedReceiveData from "@/components/encaps/feed-receives/feed-receive/FeedReceiveData";

// Services
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";

// specific components
import DeleteFeedReceiveDialog from "@/components/encaps/feed-receives/DeleteFeedReceiveDialog";
import UpdateFeedReceiveStatus from "@/components/encaps/feed-receives/UpdateFeedReceiveStatus";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import SectorService from "@/services/SectorService";
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import FeedReceiveService from "@/services/FeedReceiveService";
import FeedTransferService from "@/services/FeedTransferService";
import LabourInfoService from "@/services/LabourInfoService";
import { sectorLabel } from "@/services/SectorService";

const FeedReceiveIndex = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(30);
  const [totalRows, setTotalRows] = useState(0);
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Status",
      selector: (row) => row?.status,
      cell: (row) => {
        //  fp ledger details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new FeedReceiveService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.feedReceive.approved]}
            status={row?.status?.status}
          >
            <UpdateFeedReceiveStatus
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
      name: "Rec Id",
      selector: (row) => row?.recId,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "Rec Date",
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Transfer",
      selector: (row) => row?.feedTransfers?.name,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Transfer From",
      selector: (row) => row?.transferFrom,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Rec Head",
      selector: (row) => row?.recHead,
      sortable: true,
      width: "7rem",
      wrap: true,
    },

    {
      name: "Rec Store",
      selector: (row) => row?.recStore,
      sortable: true,
      wrap: true,
      width: "6rem",
    },
    {
      name: "ChNo & UnLBy",
      cell: (row) => (
        <div>
          <span className="">ChalanNo: {row?.chalanNo}</span>
          <br />
          <span className="">UnloadBy: {row?.labInfo?.name}</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    // {
    //   name: 'Chalan No',
    //   selector: (row) => row?.chalanNo,
    //   sortable: true,
    //   wrap: true,
    //   width: '6rem',
    // },

    // {
    //   name: 'UnLoad By',
    //   selector: (row) => row?.unLoadBy,
    //   sortable: true,
    //   wrap: true,
    //   width: '7rem',
    // },
    {
      name: "Remarks",
      selector: (row) => row?.remarks,
      sortable: true,
      wrap: true,
      width: "7rem",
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
    //     //  fp ledger details
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //         const data = await new FeedReceiveService().getOne(id);
    //         setDetails(data);
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }
    //     return (
    //       <Renderer
    //         permissions={[permissions.feedReceive.approved]}
    //         status={row?.status?.status}
    //       >
    //         <UpdateFeedReceiveStatus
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
            const data = await new FeedReceiveService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.feedReceive.read]}>
              <Link to={`/feed-receive-details/${row?.action}`}>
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
            <Renderer permissions={[permissions.feedReceive.update]}>
              <Link to={`/update-feed-receive/${row?.action}`}>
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
            <Renderer permissions={[permissions.feedReceive.delete]}>
              <DeleteFeedReceiveDialog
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

  // feed-receive list
  const [feedreceives, setFeedReceives] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [feedtransfers, setFeedTransfers] = useState([]);

  //transferFrom & recStore states
  const [sectors, setSectors] = useState([]);
  const [toStores, setToStores] = useState([]);
  const [labInfos, setLabInfos] = useState([]);

  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  async function getAll(
    filterRecId,
    filterReceiveStore,
    filterTransferFrom,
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
      const data = await new FeedReceiveService().getAll(
        filterRecId,
        filterReceiveStore,
        filterTransferFrom,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );
      //setFeedReceives(data);
      setFeedReceives(data.mergedData);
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
      filterRecId,
      filterReceiveStore?.value,
      filterTransferFrom?.value,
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
      filterRecId,
      filterReceiveStore?.value,
      filterTransferFrom?.value,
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
      const transData = await new FeedTransferService().getAll();
      console.log("check transData", transData);

      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();
      const secFData = await new SectorService().getSecList();
      const labData = await new LabourInfoService().getLabInfoList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      //const trans = transData?.map((etr) => ({
      const trans = transData?.mergedData?.map((etr) => ({
        label: `(${etr?.trId}) ${etr?.fromStore}`,
        value: etr?.id,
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

      setFeedTransfers(trans);
      setToStores(secs);
      setSectors(secsF);
      setLabInfos(lbs);
      setProducts(pros);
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
      feedreceives?.map((fdr) => ({
        ...fdr,
        feedTransfers: {
          name: `(${fdr?.feedTransfers?.trId || ""}) ${
            fdr?.feedTransfers?.fromStore?.name || ""
          } ${fdr?.feedTransfers?.fromStore?.salesPointName || ""}`,
        },
        //transferFrom: `${fdr?.transferFrom?.name} (${fdr?.transferFrom?.description}) `,
        // recStore: `${fdr?.recStore?.name} (${fdr?.recStore?.description}) `,
        transferFrom: `${fdr?.transferFrom?.name} `,
        recStore: `${fdr?.recStore?.name} `,
        labInfo: {
          name: `${fdr?.labInfo?.labourName}-${fdr?.labInfo?.name}`,
        },
        action: fdr?.id,
        status: {
          id: fdr?.id,
          status: fdr?.status,
        },
        details: fdr?.details || [],
      })),
    [feedreceives],
  );

  // Form state
  const [transferId, setTransferId] = useState("");
  const [transferFrom, setTransferFrom] = useState("");
  const [recHead, setRecHead] = useState("");
  const [recStore, setRecStore] = useState("");
  const [chalanNo, setChalanNo] = useState("");
  const [date, setDate] = useState("");
  const [unLoadBy, setUnLoadBy] = useState("");
  const [remarks, setRemarks] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  //Filtering state
  const [filterRecId, setFilterRecId] = useState("");
  const [filterReceiveStore, setFilterReceiveStore] = useState(null);
  const [filterTransferFrom, setFilterTransferFrom] = useState(null);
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

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("transferId", transferId);
      payload.append("transferFrom", transferFrom);
      payload.append("recHead", recHead);
      payload.append("recStore", recStore);
      payload.append("chalanNo", chalanNo);
      payload.append("date", date);
      payload.append("unLoadBy", unLoadBy);
      payload.append("remarks", remarks);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new FeedReceiveService().create(payload);

      const msg = "Feed Receive added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setTransferId("");
      setTransferFrom("");
      setRecHead("");
      setRecStore("");
      setChalanNo("");
      setDate("");
      setUnLoadBy("");
      setRemarks("");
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
    setFilterRecId("");
    setFilterReceiveStore(null);
    setFilterTransferFrom(null);
    setFilterChildCategoryId(null);
    setFilterProductId("");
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
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Feed Receive"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
        <Textinput
          label="Receive Id"
          type="text"
          placeholder={"Receive Id"}
          value={filterRecId}
          onChange={(e) => setFilterRecId(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Receive Store</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={toStores}
            value={filterReceiveStore}
            onChange={setFilterReceiveStore}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Transfer From</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterTransferFrom}
            onChange={setFilterTransferFrom}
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
        {/* <div></div> */}
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterRecId,
                filterReceiveStore?.value,
                filterTransferFrom?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterStatus,
                start,
                end,
              )
            }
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
        <Renderer permissions={[permissions.feedReceive.print]}>
          <Link
            to={new QSURL("/_print/feed-receive-print")
              .append("filterRecId", filterRecId)
              .append("filterReceiveStore", filterReceiveStore?.value)
              .append("filterTransferFrom", filterTransferFrom?.value)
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
        <Renderer permissions={[permissions.feedReceive.create]}>
          <Link to="/feed-receive-create">
            <Button
              text={"Add Feed Receive"}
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
          <ExportCSV data={feedreceives} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Feed Receive"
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
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
            expandableRows
            expandableRowsComponent={FeedReceiveData}
          />
        </Card>
      )}
    </div>
  );
};
export default FeedReceiveIndex;
