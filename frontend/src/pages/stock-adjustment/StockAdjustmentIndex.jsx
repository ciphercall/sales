import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Select from "@/components/ui/Select";
import ReactSelect from "@/components/ui/LayeredSelect";
import dayjs from "dayjs";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import StockAdjustmentService from "@/services/StockAdjustmentService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import { AdjustmentActions, AdjustmentStatus } from "./AdjustmentActions";
import { money } from "@/pages/bank-ledger/ledgerHelpers";
import {
  adjustmentColumns,
  adjustmentSortFields,
  adjustmentPrintColumns,
  adjustmentQuantity,
} from "./adjustmentColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new StockAdjustmentService();
const today = () => dayjs().format("YYYY-MM-DD");
const defaultFilters = () => ["", "", "", "", "", "", "", today()];
const filterLabels = [
  "Adjustment ID",
  "Sector ID",
  "Child Category ID",
  "Product ID",
  "Adjustment Category",
  "Status",
  "From Date",
  "To Date",
];

export default function StockAdjustmentIndex() {
  const dispatch = useDispatch();
  const sequence = useRef(0);
  const [rows, setRows] = useState([]);
  const [applied, setApplied] = useState(defaultFilters);
  const [pagination, setPagination] = useState({
    first: 0,
    page: 0,
    rows: 50,
    totalRecords: 0,
  });
  const [getLoading, setGetLoading] = useState(false);
  const [error, setError] = useState("");
  const [printOpen, setPrintOpen] = useState(false);
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [filterAdjId, setFilterAdjId] = useState("");
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterAdjCategory, setFilterAdjCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState(today);

  async function getAll(filters, page = 1, limit = 50) {
    const [, , , , , , from, to] = filters;
    if (from && to && from > to) {
      setError("Start date must be before end date.");
      return;
    }
    const request = ++sequence.current;
    setGetLoading(true);
    setError("");
    setPrintOpen(false);
    try {
      const result = await service.getAll(...filters, page, limit);
      if (request !== sequence.current) return;
      const records = result.mergedData || [];
      const total = result.total ?? records.length;
      if (!records.length && page > 1) {
        await getAll(
          filters,
          Math.max(1, Math.min(page - 1, Math.ceil(total / limit))),
          limit,
        );
        return;
      }
      setRows(records);
      setApplied(filters);
      setPagination({
        first: (page - 1) * limit,
        page: page - 1,
        rows: limit,
        totalRecords: total,
      });
    } catch (error) {
      if (request === sequence.current)
        setError(
          error?.response?.data?.message || "Could not load stock adjustments.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }

  useEffect(() => {
    getAll(defaultFilters());
    Promise.all([
      new SectorService().getSecList(),
      new ProductService().getChildCateProApproveList(),
      new ChildCategoryService().getChildCateList(),
    ])
      .then(([sectors, products, categories]) => {
        setSectors(
          (sectors || []).map((sector) => ({
            label: `${sectorLabel(sector)} (${Number(sector.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
            value: sector.id,
          })),
        );
        setProducts(
          (products || []).map((product) => ({
            label: product.shortName || product.productName,
            value: product.id,
            childCategoryId: product.childCategoryId,
          })),
        );
        setChildCategories(
          (categories || []).map((category) => ({
            label: `${category.childCategoryName}-(${category.subCategoryName})`,
            value: category.id,
          })),
        );
      })
      .catch(() => setError("Could not load stock adjustment filters."));
    dispatch(handleSidebarCollapsed(true));
    return () => {
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          !filterChildCategory ||
          product.childCategoryId === filterChildCategory.value,
      ),
    [products, filterChildCategory],
  );
  const data = useMemo(() => {
    const seen = new Set();
    return rows.map((row) => {
      const key = row.adjId || row.id;
      const showActions = !seen.has(key);
      seen.add(key);
      return { ...row, showActions };
    });
  }, [rows]);

  const reload = () => getAll(applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(applied, page, limit);
  const printFilters = applied.flatMap((value, index) =>
    value ? [{ label: filterLabels[index], value }] : [],
  );

  function handleResetFilters() {
    const filters = defaultFilters();
    setFilterAdjId("");
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterAdjCategory("");
    setFilterStatus("");
    setStart("");
    setEnd(filters[7]);
    getAll(filters, 1, pagination.rows);
  }

  return (
    <div>
      <SearchFilterCard
        title="Search Egg Stock Adjustments"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Adjustment ID"
          id="stock-adjustment-id"
          type="text"
          placeholder={"Adjustment Id"}
          value={filterAdjId}
          onChange={(e) => setFilterAdjId(e.target.value)}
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
              setFilterChildCategoryId(selected);
              setFilterProductId(null);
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
          label="Adj Category"
          value={filterAdjCategory}
          onChange={(e) => setFilterAdjCategory(e.target.value)}
          options={[
            {
              label: " Due to Broken,Liquid Occured",
              value: " Due to Broken,Liquid Occured",
            },
            { label: " Due to Wastage", value: " Due to Wastage" },
            { label: " Wrong Sale", value: " Wrong Sale" },
            {
              label: " Received in Wrong Grading",
              value: " Received in Wrong Grading",
            },
            { label: " Wrong Transfer", value: " Wrong Transfer" },
            { label: " Wrong Production", value: " Wrong Production" },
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
        />
        <div className="">
          <label htmlFor="stock-adjustment-start" className="form-label">
            Start date
          </label>
          <input
            id="stock-adjustment-start"
            type="date"
            value={start}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="">
          <label htmlFor="stock-adjustment-end" className="form-label">
            End date
          </label>
          <input
            id="stock-adjustment-end"
            type="date"
            value={end}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            onChange={(event) => setEnd(event.target.value)}
          />
        </div>

        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-5 ${filterActionsClass}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() =>
                getAll(
                  [
                    filterAdjId,
                    filterSector?.value ?? "",
                    filterChildCategory?.value ?? "",
                    filterProduct?.value ?? "",
                    filterAdjCategory,
                    filterStatus,
                    start,
                    end,
                  ],
                  1,
                  pagination.rows,
                )
              }
            >
              Search
            </Button>
            <Button
              className={`btn-sm ${secondaryFilterButtonClass}`}
              onClick={handleResetFilters}
            >
              <FiRotateCw className="text-base" />
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-4">
            <Renderer permissions={[permissions.stockAdjustment.print]}>
              <Button
                text={printOpen ? "Close Print" : "Print Stock Adjustments"}
                icon={printOpen ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printOpen ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading}
                onClick={() => setPrintOpen((open) => !open)}
              />
            </Renderer>
            <Renderer permissions={[permissions.stockAdjustment.create]}>
              <Link to="/stock-adj">
                <Button
                  text="Add Stock Adjustment"
                  icon="heroicons:plus"
                  className={`btn-sm ${createFilterButtonClass}`}
                />
              </Link>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>
      {error && (
        <p role="alert" className="my-3 text-danger-500">
          {error}
        </p>
      )}
      {printOpen ? (
        <Renderer permissions={[permissions.stockAdjustment.print]}>
          <Suspense
            fallback={
              <WaveLoader label="Loading stock adjustment print preview" />
            }
          >
            <TablePdfViewer
              onCancel={() => setPrintOpen(false)}
              title="Egg Stock Adjustments"
              filename="egg-stock-adjustments.pdf"
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: rows,
                fetchPage: (page, limit) =>
                  service.getAll(...applied, page, limit),
              }}
              columns={adjustmentPrintColumns}
              summarySections={
                printFilters.length
                  ? [{ inline: true, fields: printFilters }]
                  : []
              }
              summaryForData={(partRows) => [
                {
                  inline: true,
                  fields: [
                    {
                      label: "Total Adjustment Qty",
                      value: money(
                        partRows.reduce(
                          (sum, row) => sum + adjustmentQuantity(row),
                          0,
                        ),
                      ),
                    },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Manage Stock Adjustments"
          loading={getLoading}
          loadingLabel="Updating stock adjustments"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={rows} />}
        >
          <GroupedRecordsTable
            data={data}
            schema={adjustmentColumns}
            sortFields={adjustmentSortFields}
            statusCell={AdjustmentStatus}
            actionCell={AdjustmentActions}
            onReload={reload}
            totalKey="adjQty"
            totalValue={adjustmentQuantity}
            formatMoney={money}
            totalLabel="Total Adjustment Qty (this page)"
            pagination={pagination}
            onPageChange={onPageChange}
            rowsPerPageOptions={[25, 50, 75, 100]}
            sortId="egg-stock-adjustment-sort"
            defaultAscending={false}
            emptyMessage="No stock adjustments found."
          />
        </TableCard>
      )}
    </div>
  );
}
