import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, useRef, useMemo, lazy, Suspense } from "react";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";
import { FiRotateCw } from "react-icons/fi";
import { handleSidebarCollapsed } from "@/store/layout";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
import DailyPriceService from "@/services/DailyPriceService";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { priceColumns, priceSortFields, dateValue } from "./priceColumns";
import {
  DailyPriceActionCell,
  DailyPriceStatusCell,
  InlinePriceCell,
} from "./DailyPriceControls";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function DailyPriceIndex() {
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 25,
    page: 0,
    totalRecords: 0,
  });
  const [dailyprices, setDailyPrices] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [filterCategory, setFilterCategoryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs().format("YYYY-MM-DD"));
  const [applied, setApplied] = useState([
    "",
    "",
    "",
    "",
    "",
    dayjs().format("YYYY-MM-DD"),
  ]);
  const [printPreview, setPrintPreview] = useState(false);
  const [printLoading, setPrintLoading] = useState(false);
  const [printData, setPrintData] = useState([]);
  const sequence = useRef(0);
  const dispatch = useDispatch();
  const reload = () => getAll(...applied, pagination.page + 1, pagination.rows);
  const filteredProducts = useMemo(
    () =>
      filterChildCategory
        ? products.filter(
            (product) =>
              String(product.childCateId) === String(filterChildCategory.value),
          )
        : products,
    [products, filterChildCategory],
  );
  async function getAll(
    category = "",
    child = "",
    product = "",
    status = "",
    from = "",
    to = "",
    page = 1,
    limit = 25,
  ) {
    const request = ++sequence.current;
    const args = [
      category,
      child,
      product,
      status,
      dateValue(from),
      dateValue(to),
    ];
    setGetLoading(true);
    try {
      const response = await new DailyPriceService().getAll(
        ...args,
        page,
        limit,
      );
      if (request !== sequence.current) return;
      setDailyPrices(response.mergedData || []);
      setPagination({
        first: (page - 1) * limit,
        rows: limit,
        page: page - 1,
        totalRecords: response.total ?? response.mergedData?.length ?? 0,
      });
      setApplied(args);
      setPrintPreview(false);
    } catch (error) {
      if (request === sequence.current)
        toast.error(
          error?.response?.data?.message || "Could not load daily prices.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }
  function openPrint() {
    setPrintPreview((value) => !value);
  }
  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getChildCateProApproveList();
      const cateData = await new CategoryService().getCateList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getChildActiveList();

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
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setProducts(pros);
      setCategories(cates);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll(...applied);
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);
  function handleResetFilters() {
    setFilterCategoryId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterStatus("");
    setStart(null);
    const today = dayjs().format("YYYY-MM-DD");
    setEnd(today);
    getAll("", "", "", "", "", today, 1, pagination.rows);
  }
  const columns = priceColumns.map((column) =>
    ["date", "currentPrice"].includes(column.key)
      ? {
          ...column,
          render: (row) => (
            <InlinePriceCell row={row} field={column.key} onReload={reload} />
          ),
        }
      : column,
  );
  return (
    <div>
      <SearchFilterCard
        title="Search Daily Price"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <div className="z-10">
          <label className="form-label">Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={categories}
            value={filterCategory}
            onChange={setFilterCategoryId}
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
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              getAll(
                filterCategory?.value,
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
        <div className="mt-2 flex items-end justify-end gap-3 md:col-span-5">
          <Renderer permissions={[permissions.dailyPrice.print]}>
            <Button
              text={printPreview ? "Close Print" : "Print Daily Prices"}
              icon="heroicons:printer"
              className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
              disabled={getLoading || printLoading}
              isLoading={printLoading}
              onClick={openPrint}
            />
          </Renderer>
          <Renderer permissions={[permissions.dailyPrice.create]}>
            <Link to="/daily-price-create">
              <Button
                text={"Add Daily Price"}
                icon={"heroicons:plus"}
                className={`btn-sm ${createFilterButtonClass}`}
              />
            </Link>
          </Renderer>
        </div>
      </SearchFilterCard>

      {printPreview ? (
        <Renderer permissions={[permissions.dailyPrice.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              onCancel={() => setPrintPreview(false)}
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: dailyprices,
                fetchPage: (page, limit) =>
                  new DailyPriceService().getAll(...applied, page, limit),
              }}
              title="Daily Prices"
              filename="daily-prices.pdf"
              data={printData}
              columns={priceColumns}
              summarySections={[
                {
                  title: "Report",
                  inline: true,
                  fields: [
                    { label: "Records", value: pagination.totalRecords },
                    { label: "Start Date", value: applied[4] || "All" },
                    { label: "End Date", value: applied[5] || "All" },
                    { label: "Status", value: applied[3] || "All" },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Manage Daily Prices"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={dailyprices} />}
        >
          <GroupedRecordsTable
            data={dailyprices}
            schema={columns}
            sortFields={priceSortFields}
            readStatus={(row) => row.status}
            actionCell={DailyPriceActionCell}
            statusCell={DailyPriceStatusCell}
            onReload={reload}
            renderFooter={() => null}
            pagination={pagination}
            onPageChange={(page, limit) => getAll(...applied, page, limit)}
            sortId="daily-price-sort"
            emptyMessage="No daily prices found."
          />
        </TableCard>
      )}
    </div>
  );
}
