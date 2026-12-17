import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, { useState, useMemo, useEffect, useCallback } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { Link } from "react-router-dom";

// New data table
import { useSelector } from "react-redux";

// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";

// for custom styles
import ChicksPriceData from "@/components/encaps/chicks-prices/chicks-price/ChicksPriceData";

// Services
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";

// specific components
import DeleteChicksPriceDialog from "@/components/encaps/chicks-prices/DeleteChicksPriceDialog";
import UpdateChicksPriceStatus from "@/components/encaps/chicks-prices/UpdateChicksPriceStatus";
import FormChicksPrice from "@/components/encaps/chicks-prices/FormChicksPrice";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import { FiRotateCw } from "react-icons/fi";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import ChicksPriceService from "@/services/ChicksPriceService";
import DealerService from "@/services/DealerService";
import ChicksPriceDataTable from "@/pages/chicks-price/ChicksPriceDataTable.jsx";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import TailwindPagination from "@/components/others/TailwindPagination.jsx";

const selectMenuProps = {
  menuPortalTarget: typeof document !== "undefined" ? document.body : null,
  menuPosition: "fixed",
  styles: {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({ ...base, zIndex: 9999 }),
  },
};

const ChicksPriceIndex = () => {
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
            const data = await new ChicksPriceService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.chicksPrice.approved]}
            status={row?.status?.status}
          >
            <UpdateChicksPriceStatus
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
      name: "Dealer",
      selector: (row) => row?.dealer?.name,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Sales Person",
      selector: (row) => row?.empId,
      sortable: true,
      wrap: true,
      width: "8rem",
    },
    {
      name: "Date",
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "Validity Date",
      selector: (row) => row?.validityDate,
      sortable: true,
      format: (row) => dayjs(row?.validityDate)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "outDealerName",
      selector: (row) => row?.outDealerName || "N/A",
      sortable: true,
      wrap: true,
      width: "8rem",
    },
    {
      name: "phone",
      selector: (row) => row?.phone || "N/A",
      sortable: true,
      wrap: true,
      width: "7rem",
    },
    {
      name: "Note",
      selector: (row) => row?.note,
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
    {
      name: "Action",
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new ChicksPriceService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className="flex space-x-3 rtl:space-x-reverse">
            <Renderer permissions={[permissions.chicksPrice.read]}>
              <Link to={`/chicks-price-details/${row?.action}`}>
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
            <Renderer permissions={[permissions.chicksPrice.update]}>
              <Link to={`/update-chicks-price/${row?.action}`}>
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
            <Renderer permissions={[permissions.chicksPrice.delete]}>
              <DeleteChicksPriceDialog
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

  // chicksPrice list
  const [chicksprices, setChicksPrices] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [dealers, setDealers] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  // Chicks Price data table
  const [selectedItems, setSelectedItems] = useState([]);
  // Loader wrapper for pagination component
  const loadDeliveries = (page = 1, rows = rowsPerPage) => {
    getAll(
      filterDealerId?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
      start,
      end,
      page,
      rows,
    );
  };

  const [pagination, setPagination] = useState({});

  async function getAll(
    filterDealerId,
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
      const data = await new ChicksPriceService().getAll(
        filterDealerId,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );
      //setChicksPrices(data);
      setChicksPrices(data.mergedData);
      setTotalItems(data.total);
      setTotalRows(data.total); // Set total rows for pagination

      // Update pagination state properly
      setPagination((prev) => ({
        ...prev,
        page: page - 1, // 0-based page index
        first: (page - 1) * limit,
        rows: limit,
        totalRecords: data.total,
        totalPages: Math.ceil(data.total / limit),
      }));
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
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

      setDealers(deals);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    // Initial fetch
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));

    // Detect dark mode
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );

    // 🔄 Auto-refresh every 60 seconds
    const interval = setInterval(() => {
      getAll(
        filterDealerId?.value,
        filterChildCategory?.value,
        filterProduct?.value,
        filterStatus,
        start,
        end,
        currentPage,
        rowsPerPage,
      );
    }, 60000); // 60000 ms = 1 minute

    return () => {
      clearInterval(interval); // cleanup when component unmounts
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      chicksprices?.map((chp) => ({
        ...chp,
        dealer: {
          name: `${chp?.dealer?.tradeName}(${chp?.dealer?.dealerCode})-${chp?.dealer?.phone}`,
        },
        action: chp?.id,
        status: {
          id: chp?.id,
          status: chp?.status,
        },
        details: chp?.details || [],
      })),
    [chicksprices],
  );

  //Filtering state
  const [filterDealerId, setFilterDealerId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  //const [end, setEnd] = useState(dayjs());
  const [end, setEnd] = useState(null);

  // Modal states
  const [showCreateModal, setShowCreateModal] = React.useState(false);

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
    setFilterDealerId(null);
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
        title="Search Chicks Price"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <div className="z-50">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealers}
            value={filterDealerId}
            onChange={setFilterDealerId}
            {...selectMenuProps}
          />
        </div>

        <div className="z-50">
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
            {...selectMenuProps}
          />
        </div>
        <div className="z-50">
          <label className="form-label">Product</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filteredProducts}
            value={filterProduct}
            onChange={setFilterProductId}
            {...selectMenuProps}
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

        {/* Search Button */}
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            onClick={() =>
              getAll(
                filterDealerId?.value,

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

      {/* Refresh Button and Print and Add Button */}
      <div className="my-2 flex justify-between">
        {/* Refresh Button */}
        <button
          type="button"
          aria-label="Refresh chick prices"
          className={`btn btn-sm ${secondaryFilterButtonClass}`}
          onClick={() => getAll()}
        >
          <ArrowPathIcon
            className={clsx(
              "h-4 w-4",
              getLoading && "animate-spin",
            )}
          />
        </button>

        {getLoading && (
          <p className="text-center text-emerald-600">Loading...</p>
        )}
        {/* Print and Add Button */}
        <div className="flex flex-wrap items-center gap-2">
          <Renderer permissions={[permissions.chicksPrice.print]}>
            <Link
              to={new QSURL("/_print/chicks-price-print")
                .append("filterDealerId", filterDealerId?.value)
                .append("filterDealerName", filterDealerId?.label)
                .append("filterChildCategory", filterChildCategory?.value)
                .append("filterChildCategoryName", filterChildCategory?.label)
                .append("filterProduct", filterProduct?.value)
                .append("filterProductName", filterProduct?.label)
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
          <Renderer permissions={[permissions.chicksPrice.create]}>
            <Button
              text={"Add Chicks Price"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
              onClick={() => setShowCreateModal(true)}
            />
          </Renderer>
        </div>
      </div>

      {/* Create Chicks Price Modal */}
      <div style={{ display: "none" }}>
        <Modal
          activeModal={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Add Chicks Price"
          size="5xl"
          className="max-w-[1000px]"
        >
          <FormChicksPrice
            onSuccess={() => {
              getAll();
            }}
            onClose={() => setShowCreateModal(false)}
          />
        </Modal>
      </div>

      {/*  Chicks Price Data Table */}
      <ChicksPriceDataTable
        initialData={data}
        loadDeliveries={loadDeliveries}
        setPagination={setPagination}
        pagination={pagination}
        selectedItems={selectedItems}
        setSelectedItems={setSelectedItems}
        getLoading={getLoading}
      />

      {/* pagination */}
      <TailwindPagination
        pagination={pagination}
        setPagination={setPagination}
        loadDeliveries={loadDeliveries}
      />
    </div>
  );
};
export default ChicksPriceIndex;
