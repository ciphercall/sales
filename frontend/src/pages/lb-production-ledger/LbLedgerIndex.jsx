import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  filterActionsClass,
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
import CategoryService from "@/services/CategoryService";

import SpinnerSquare from "@/components/common/SpinnerSquare.jsx";
import ReloadButton from "@/components/ui/ReloadButton.jsx";

import BirdTypePermissionTabs, {
  getBirdCategoryId,
} from "@/components/common/BirdTypePermissionTabs";

const LbLedgerIndex = () => {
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
    // KG Qty
    {
      name: "Qty",
      selector: (row) => row?.qty,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    // NEW: PCS Qty
    {
      name: "PCS Qty",
      selector: (row) => row?.pcsQty,
      sortable: true,
      wrap: true,
      width: "9rem",
    },

    // KG Lock Qty
    {
      name: "Lock Qty",
      selector: (row) => row?.lockQty,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    // NEW: Lock PCS Qty
    {
      name: "Lock PCS Qty",
      selector: (row) => row?.lockPcsQty,
      sortable: true,
      wrap: true,
      width: "9rem",
    },

    // KG Closing Balance
    {
      name: "Closing Balance",
      selector: (row) => row?.closingBalance,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    // NEW: PCS Closing Balance
    {
      name: "PCS Closing Balance",
      selector: (row) => row?.pcsClosingBalance,
      sortable: true,
      wrap: true,
      width: "10rem",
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
  const [reloading, setReloading] = useState(false);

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
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState(null);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  const [birdTableView, setBirdTableView] = useState("");

  async function getAll(
    filterSector,
    filterCategory,
    filterChildCategory,
    filterProduct,
    filterTrType,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage,
  ) {
    setGetLoading(true);
    setReloading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new LbLedgerService().getAll(
        filterSector,
        filterCategory,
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
    setReloading(false);
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      filterSector?.value,
      getBirdTableCategoryId() || filterCategory?.value,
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
    getAll(
      filterSector?.value,
      getBirdTableCategoryId() || filterCategory?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      start,
      end,
      1, // Always go to first page when changing rows per page
      newRowsPerPage,
    );
  };

  //
  const getBirdTableCategoryId = (type = birdTableView) => {
    return getBirdCategoryId(type);
  };

  const getActivePrintCategoryId = () => {
    const birdCategoryId = getBirdTableCategoryId();

    if (birdCategoryId) {
      return birdCategoryId;
    }

    return filterCategory?.value || "";
  };

  const handleBirdTableView = async (type) => {
    const categoryId = getBirdTableCategoryId(type);

    setBirdTableView(type);

    setFilterCategoryId(null);
    setFilterChildCategoryId(null);

    setCurrentPage(1);

    await getAll(
      filterSector?.value,
      getBirdTableCategoryId(type),
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      start,
      end,
      1,
      rowsPerPage,
    );
    await getSupplements(categoryId);
  };

  // Helper data
  async function getSupplements(selectedCategoryId = "") {
    try {
      const sendCategoryId =
        selectedCategoryId && selectedCategoryId !== "all"
          ? selectedCategoryId
          : "";

      const secData = await new SectorService().getFarmFilterList();
      const cateData = await new CategoryService().getCateList();
      const chiData = await new ChildCategoryService().getLBChildCateList(
        sendCategoryId,
      );
      const proData = await new ProductService().getChildCateProApproveList();

      //console.log('products', proData);
      // console.log('sectors', secData);

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const allowedCategoryIds = sendCategoryId
        ? [Number(sendCategoryId)]
        : [2, 3];

      const cates = (cateData ?? [])
        .filter((cat) => allowedCategoryIds.includes(Number(cat?.id)))
        .map((cat) => ({
          label: cat?.name,
          value: cat?.id,
        }));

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
      setCategories(cates);
      setChildCategories(chis);
      setProducts(pros);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    // getAll();
    // getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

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

  // Filtering state
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterCategory, setFilterCategoryId] = useState(null);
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
    setFilterCategoryId(null);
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
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };

  const handleReload = async () => {
    await getAll(
      filterSector?.value,
      getBirdTableCategoryId() || filterCategory?.value || "",
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      start,
      end,
    );
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Live & Cull Bird Production Ledger"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-7"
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
          <label className="form-label">Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={categories}
            value={filterCategory}
            onChange={(selected) => {
              setFilterCategoryId(selected);

              const categoryId = selected?.value || "";

              if (Number(categoryId) === 2) {
                setBirdTableView("live");
              } else if (Number(categoryId) === 3) {
                setBirdTableView("cull");
              }

              getSupplements(categoryId);
            }}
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
              { label: "Sales Delivery", value: "LbSalesDelivery" },
              // { label: "Stock Adjustment", value: "StockAdjustment" },
              // { label: "Production Transfer", value: "productionTransfer" },
              // { label: "Production Receive", value: "SalesPointReceive" },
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

        <div className={`mt-2 flex flex-nowrap items-end gap-2 md:col-span-2 ${filterActionsClass}`}>
          {" "}
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterSector?.value,
                getBirdTableCategoryId() || filterCategory?.value || "",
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
        <div className="flex justify-between">
          <h5 className="mb-4 text-2xl font-semibold"></h5>
          {reloading && <SpinnerSquare />}
          <ReloadButton reloading={reloading} onClick={handleReload} />
        </div>
        <Renderer permissions={[permissions.liveBirdLedger.print]}>
          <Link
            to={new QSURL("/_print/lb-ledger-print")
              .append("filterSector", filterSector?.value)
              .append("filterCategory", getActivePrintCategoryId())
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
      {/* {getLoading ? (
        <Loading />
      ) : ( */}
      <Card>
        {/* <ExportCSV data={fpledgers} /> */}
        <div className="mb-4 flex flex-col gap-3 border-b border-slate-200 pb-4 dark:border-slate-700 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <ExportCSV data={fpledgers} />
          </div>

          <BirdTypePermissionTabs
            permissionBase={permissions.liveBirdLedger}
            value={birdTableView}
            onChange={(type) => handleBirdTableView(type)}
          />
        </div>
        <DataTable
          // Must use the name solarzied
          theme={darkMode ? "solarized" : "default"}
          title="Manage Live & Cull Bird Production Ledger"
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
      {/* )} */}
    </div>
  );
};
export default LbLedgerIndex;
