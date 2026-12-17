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
import FeedSalesReturnService from "@/services/FeedSalesReturnService";
import FeedOrderService from "@/services/FeedOrderService";
import QSURL from "@/services/QSURL";
import ProductService from "@/services/ProductService";
import DealerService from "@/services/DealerService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import {
  ReturnActions,
  ReturnExpansion,
  ReturnItems,
  ReturnStatus,
} from "./ReturnActions";
import { money } from "../bank-ledger/ledgerHelpers.js";
import {
  returnColumns,
  returnSortFields,
  returnPrintColumns,
  returnPrintDetails,
  returnAmount,
} from "./returnColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new FeedSalesReturnService();
const today = () => dayjs().format("YYYY-MM-DD");
const defaultFilters = () => [...Array(7).fill(""), today()];
const filterLabels = [
  "Return ID",
  "Feed Order ID",
  "Dealer ID",
  "Child Category ID",
  "Product ID",
  "Status",
  "From Date",
  "To Date",
];
const printKeys = [
  "saleReturnId",
  "filterSaleOrder",
  "filterDealer",
  "filterChildCategory",
  "filterProduct",
  "filterStatus",
  "start",
  "end",
];

export default function FeedSalesReturnIndex() {
  const dispatch = useDispatch();
  const sequence = useRef(0);
  const [rows, setRows] = useState([]);
  const [applied, setApplied] = useState(defaultFilters);
  const [pagination, setPagination] = useState({
    first: 0,
    page: 0,
    rows: 25,
    totalRecords: 0,
  });
  const [getLoading, setGetLoading] = useState(false);
  const [error, setError] = useState("");
  const [printOpen, setPrintOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  function toggle(id) {
    setExpandedIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const [dealers, setDealers] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [saleReturnId, setSaleReturnId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterSaleOrder, setFilterSaleOrder] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState(today);

  async function getAll(filters, page = 1, limit = 25) {
    const [from, to] = filters.slice(-2);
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
      setExpandedIds(new Set());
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
          error?.response?.data?.message ||
            "Could not load feed sales returns.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }

  useEffect(() => {
    getAll(defaultFilters());
    let active = true;
    Promise.all([
      new FeedOrderService().getFeedOrderList(),
      new DealerService().getFeedDealList(),
      new ProductService().getChildCateProApproveList(),
      new ChildCategoryService().getFeedChildCateList(),
    ])
      .then(([orders, dealers, products, categories]) => {
        if (!active) return;
        setSalesOrders(
          (orders || []).map((order) => ({
            label: `(${order.feedId}) (${order.dealer?.dealerCode || "—"}) ${order.dealer?.tradeName || ""} ${order.dealer?.phone || ""} ${order.dealer?.zoneName || ""}`,
            value: order.id,
          })),
        );
        setDealers(
          (dealers || []).map((dealer) => ({
            label: `${dealer.tradeName} (${dealer.dealerCode})`,
            value: dealer.id,
          })),
        );
        setProducts(
          (products || []).map((product) => ({
            label: product.productName,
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
      .catch(() => {
        if (active) setError("Could not load feed sales return filters.");
      });
    dispatch(handleSidebarCollapsed(true));
    return () => {
      active = false;
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.childCategoryId === filterChildCategory?.value &&
          Boolean(filterChildCategory),
      ),
    [products, filterChildCategory],
  );
  const reload = () => getAll(applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(applied, page, limit);
  const printFilters = applied.flatMap((value, index) =>
    value ? [{ label: filterLabels[index], value }] : [],
  );

  const printQuery = printKeys.reduce(
    (url, key, index) => url.append(key, applied[index]),
    new QSURL("/_print/feed-sales-return-print"),
  );
  const printUrl = [salesOrders, dealers, childCategories, products]
    .reduce((url, options, index) => {
      const key = index + 1;
      const option = options.find(({ value }) => value === applied[key]);
      return option ? url.append(`${printKeys[key]}Name`, option.label) : url;
    }, printQuery)
    .get();

  function handleResetFilters() {
    const filters = defaultFilters();
    setSaleReturnId("");
    setFilterDealer(null);
    setFilterSaleOrder(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterStatus("");
    setStart("");
    setEnd(filters[7]);
    getAll(filters, 1, pagination.rows);
  }

  return (
    <div>
      <SearchFilterCard
        title="Search Feed Sales Returns"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Return ID"
          id="feed-sales-return-id"
          type="text"
          placeholder="Return ID"
          value={saleReturnId}
          onChange={(e) => setSaleReturnId(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Feed Order</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salesOrders}
            value={filterSaleOrder}
            onChange={setFilterSaleOrder}
          />
        </div>
        <div className="z-20">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={dealers}
            value={filterDealer}
            onChange={setFilterDealer}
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
          <label htmlFor="feed-sales-return-start" className="form-label">
            Start date
          </label>
          <input
            id="feed-sales-return-start"
            type="date"
            value={start}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="">
          <label htmlFor="feed-sales-return-end" className="form-label">
            End date
          </label>
          <input
            id="feed-sales-return-end"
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
                    saleReturnId,
                    filterSaleOrder?.value ?? "",
                    filterDealer?.value ?? "",
                    filterChildCategory?.value ?? "",
                    filterProduct?.value ?? "",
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
            <Renderer permissions={[permissions.feedSalesReturn.print]}>
              <Button
                text={printOpen ? "Close Print" : "Print Feed Sales Returns"}
                icon={printOpen ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printOpen ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading}
                onClick={() => setPrintOpen((open) => !open)}
              />
            </Renderer>
            <Renderer permissions={[permissions.feedSalesReturn.create]}>
              <Link to="/feed-sales-return-create">
                <Button
                  text="Add Feed Sales Return"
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
        <Renderer permissions={[permissions.feedSalesReturn.print]}>
          <div className="flex justify-end">
            <Link
              to={printUrl}
              className={`btn btn-sm ${secondaryFilterButtonClass}`}
            >
              Print Return Summary
            </Link>
          </div>
          <Suspense
            fallback={
              <WaveLoader label="Loading feed sales return print preview" />
            }
          >
            <TablePdfViewer
              onCancel={() => setPrintOpen(false)}
              title="Feed Sales Returns"
              filename="feed-sales-returns.pdf"
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: rows,
                fetchPage: (page, limit) =>
                  service.getAll(...applied, page, limit),
              }}
              columns={returnPrintColumns}
              recordTables={returnPrintDetails}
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
                      label: "Total Return Amount",
                      value: money(
                        partRows.reduce(
                          (sum, row) => sum + returnAmount(row),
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
          title="Manage Feed Sales Returns"
          loading={getLoading}
          loadingLabel="Updating feed sales returns"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={rows} />}
        >
          <ReturnExpansion.Provider value={{ expandedIds, toggle }}>
            <GroupedRecordsTable
              data={rows}
              schema={returnColumns}
              sortFields={returnSortFields}
              statusCell={ReturnStatus}
              actionCell={ReturnActions}
              renderExpandedRow={(row) =>
                expandedIds.has(row.id) ? (
                  <ReturnItems row={row} expanded />
                ) : null
              }
              onReload={reload}
              totalKey="totalReturnAmount"
              totalValue={returnAmount}
              formatMoney={money}
              totalLabel="Total Return Amount (this page)"
              pagination={pagination}
              onPageChange={onPageChange}
              rowsPerPageOptions={[25, 50, 75, 100]}
              sortId="feed-sales-return-sort"
              defaultAscending={false}
              emptyMessage="No feed sales returns found."
            />
          </ReturnExpansion.Provider>
        </TableCard>
      )}
    </div>
  );
}
