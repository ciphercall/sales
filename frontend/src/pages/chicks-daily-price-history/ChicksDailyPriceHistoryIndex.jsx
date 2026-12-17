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
import CategoryService from "@/services/CategoryService";
import { FiRotateCw } from "react-icons/fi";

// specific components
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import ChildCategoryService from "@/services/ChildCategoryService";
import ChicksDailyPriceHistoryService from "@/services/ChicksDailyPriceHistoryService";
import ChicksZoneService from "@/services/ChicksZoneService";

const ChicksDailyPriceHistoryIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "C Zone",
      selector: (row) => row?.cZone,
      sortable: true,
      wrap: true,
    },
    {
      name: "Product",
      selector: (row) => row?.product,
      sortable: true,
      wrap: true,
    },
    {
      name: "ChangeType",
      selector: (row) => row?.changeType || "N/A",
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
      name: "P Cost",
      selector: (row) => row?.pCost,
      sortable: true,
      wrap: true,
      width: "7rem",
    },
    {
      name: "Mrp",
      selector: (row) => row?.mrp,
      sortable: true,
      wrap: true,
      width: "7rem",
    },
    {
      name: "Sale Price",
      selector: (row) => row?.salePrice,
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
      name: "Status",
      selector: (row) => row?.status?.status,
      cell: (row) => (
        <span
          className={`font-bold capitalize ${
            row?.status?.status === "running"
              ? "text-green-600"
              : row?.status?.status === "old"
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

  // chicksDailyPriceHistory list
  const [chicksdphistories, setChicksDPHistories] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [czones, setCZones] = useState([]);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");

  async function getAll(filterChildCategory, filterProduct, start, end) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new ChicksDailyPriceHistoryService().getAll(
        filterChildCategory,
        filterProduct,
        start,
        end,
      );
      setChicksDPHistories(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const cZoneData = await new ChicksZoneService().getAll();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChicksChildCateList();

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
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setCZones(czns);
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
  }, []);

  const data = useMemo(
    () =>
      chicksdphistories?.map((cdph) => ({
        ...cdph,
        product: cdph?.product?.productName,
        cZone: cdph?.cZone?.zoneName,
        status: {
          id: cdph?.id,
          status: cdph?.status,
        },
      })),
    [chicksdphistories],
  );

  // Filtering state
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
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

  const handleResetFilters = () => {
    // Clear all filter states

    setFilterChildCategoryId(null);
    setFilterProductId(null);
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
        title="Search Chicks Daily Price History"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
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
            onClick={() =>
              getAll(
                filterChildCategory?.value,
                filterProduct?.value,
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
        <Renderer permissions={[permissions.chicksDailyPriceHistory.print]}>
          <Link
            to={new QSURL("/_print/chicks-dp-h-print")
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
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
          <ExportCSV data={chicksdphistories} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Chicks Daily Price History"
            columns={columns}
            // These two lines for fixed header and scroll size
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            paginationPerPage={25}
            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
          />
        </Card>
      )}
    </div>
  );
};
export default ChicksDailyPriceHistoryIndex;
