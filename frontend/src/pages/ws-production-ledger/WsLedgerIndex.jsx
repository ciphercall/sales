import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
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

// specific components
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import SectorService from "@/services/SectorService";
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LbLedgerService from "@/services/LbLedgerService";
import ChildCategoryService from "@/services/ChildCategoryService";

const WsLedgerIndex = () => {
  // Columns for showing data
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [totalRows, setTotalRows] = useState(0);

  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Sector",
      selector: (row) => row?.sector,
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
      name: "Transaction Id",
      selector: (row) => row?.transactionId,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Tr Type",
      selector: (row) => row?.trType,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Date",
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Qty",
      selector: (row) => row?.qty,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Lock Qty",
      selector: (row) => row?.lockQty,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Closing Balance",
      selector: (row) => row?.closingBalance,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Remarks",
      selector: (row) => row?.remarks,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },
    {
      name: "App By",
      cell: (row) => (
        <div>
          <span className="text-purple-700 dark:text-purple-400">
            {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Status",
      selector: (row) => row?.status?.status,
      cell: (row) => (
        <span
          className={`font-bold capitalize ${
            row?.status?.status === "approved"
              ? "text-green-600"
              : row?.status?.status === "pending"
                ? "text-orange-500"
                : "text-red-600"
          }`}
        >
          {row?.status?.status}
        </span>
      ),
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // fp-ledger list
  const [fpledgers, setFpLedgers] = useState([]);
  const [totalItems, setTotalItems] = useState(0);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  async function getAllWsLedgers(
    filterSector,
    filterChildCategory,
    filterProduct,
    filterTrType,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new LbLedgerService().getAllWsLedgers(
        filterSector,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page,
        limit,
      );
      //setFpLedgers(data);
      setFpLedgers(data.mergedData);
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
    getAllWsLedgers(
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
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
    getAllWsLedgers(
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      start,
      end,
      1, // Always go to first page when changing rows per page
      newRowsPerPage,
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();
      //const proData = await new ProductService().getProList();
      // const chiData = await new ChildCategoryService().getFeedChildCateList();
      const chiData = await new ChildCategoryService().getFLWChildCateList();
      const proData = await new ProductService().getChildCateProApproveList();

      //console.log('products', proData);
      // console.log('sectors', secData);

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      // const pros = proData?.map((pro) => ({
      //   label: pro?.productName,
      //   value: pro?.id,
      // }));

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      const pros = proData?.map((pro) => ({
        // label: `${pro?.productName} (${pro?.basePrice})`,
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      setSectors(secs);
      setChildCategories(chis);
      setProducts(pros);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAllWsLedgers();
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
      fpledgers?.map((fpl) => ({
        ...fpl,
        sector: sectorLabel(fpl?.sector),

        sectorCode: toSectorCode(fpl?.sector),
        product: `${fpl?.product?.productName}`,
        status: {
          id: fpl?.id,
          status: fpl?.status,
        },
      })),
    [fpledgers],
  );
  // Form state
  const [sectorId, setSectorId] = useState("");
  const [productId, setProductId] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [trType, setTrType] = useState("");
  const [date, setDate] = useState("");
  const [qty, setQty] = useState("");
  const [lockQty, setLockQty] = useState("");
  const [closingBalance, setClosingBalance] = useState("");
  const [remarks, setRemarks] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterTrType, setFilterTrType] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterSectorId(null);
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

    // Reload all data unfiltered
    // getAllWsLedgers('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search WS Production Ledger"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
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
        {/* <div className='z-10'>
          <label className='form-label'>Product</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={products}
            value={filterProduct}
            onChange={setFilterProductId}
          />
        </div> */}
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
        <div>
          <Select
            label="Transaction Type"
            value={filterTrType}
            onChange={(e) => setFilterTrType(e.target.value)}
            options={[
              {
                label: "Farm Production",
                value: "Sector Production",
              },
              { label: "Stock Adjustment", value: "StockAdjustment" },
              { label: "Production Transfer", value: "productionTransfer" },
              { label: "Production Receive", value: "SalesPointReceive" },
            ]}
          />
        </div>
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

        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAllWsLedgers(
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterTrType,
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
        <Renderer permissions={[permissions.liveBirdLedger.print]}>
          <Link
            to={new QSURL("/_print/ws-ledger-print")
              .append("filterSector", filterSector?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterTrType", filterTrType)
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
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={fpledgers} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage WS Production Ledger"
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
            paginationRowsPerPageOptions={[50, 100, 150, 200]} // Rows per page options
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
          />
        </Card>
      )}
    </div>
  );
};
export default WsLedgerIndex;
