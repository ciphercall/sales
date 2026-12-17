import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Select from "@/components/ui/Select";
import ReactSelect from "@/components/ui/LayeredSelect";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import QSURL from "@/services/QSURL";
import AuthorizationService from "@/services/AuthorizationService";
import FeedBookingService from "@/services/FeedBookingService";
import FeedOrderService from "@/services/FeedOrderService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import DealerService from "@/services/DealerService";
import EmployeeService from "@/services/EmployeeService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import {
  OrderActions,
  OrderExpansion,
  OrderItems,
  OrderStatus,
} from "./OrderActions";
import { money } from "../bank-ledger/ledgerHelpers.js";
import {
  orderTableColumns,
  orderTableColumnsWithSales,
  orderSortFields,
  orderPrintColumns,
  orderPrintDetails,
  orderAmount,
} from "./orderColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new FeedOrderService();
const defaultFilters = () => Array(11).fill("");
const filterParams = [
  "feedId",
  "filterZone",
  "filterDealer",
  "filterBooking",
  "filterSalesPoint",
  "filterSalesPerson",
  "filterChildCategory",
  "filterProduct",
  "filterStatus",
  "start",
  "end",
];
const filterLabels = [
  "Feed ID",
  "Zone ID",
  "Dealer ID",
  "Booking ID",
  "Sales Point ID",
  "Sales Person ID",
  "Child Category ID",
  "Product ID",
  "Status",
  "From Date",
  "To Date",
];

export default function FeedOrderIndex() {
  const dispatch = useDispatch();
  const userPermissions = useSelector(
    (state) => state.auth?.user?.permissions || [],
  );
  const authorization = new AuthorizationService();
  const can = (permission) =>
    authorization.canRender([permission], userPermissions);
  const showSales = can(permissions.feedOrder.salesDetails);
  const showReturns = can(permissions.feedOrder.salesReturns);
  const showPrice = can(permissions.feedOrder.salePrice);
  const sequence = useRef(0);
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({ approved: 0, dealers: 0 });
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
  const [salesPoints, setSalesPoints] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [feedId, setFeedId] = useState("");
  const [bookings, setBookings] = useState([]);
  const [filterZone, setFilterZone] = useState(null);
  const [filterBooking, setFilterBooking] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterSalesPoint, setFilterSalesPoint] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  async function getAll(filters, page = 1, limit = 50) {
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
      setCounts({
        approved: result.approvedOrdersCount ?? 0,
        dealers: result.uniqueSellingDealers ?? 0,
      });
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
          error?.response?.data?.message || "Could not load feed orders.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }

  useEffect(() => {
    getAll(defaultFilters());
    let active = true;
    Promise.all([
      new DealerService().getFeedDealList(),
      new FeedBookingService().getFeedBookList(),
      new SectorService().getSalesPointFilterList(),
      new EmployeeService().getSalesEmpList(),
      new ProductService().getChildCateProApproveList(),
      new ChildCategoryService().getFeedChildCateList(),
    ])
      .then(([dealers, bookings, points, employees, products, categories]) => {
        if (!active) return;
        setDealers(
          (dealers || []).map((dealer) => {
            const zoneName = dealer.zoneName || dealer.zone?.zoneName || "";
            return {
              label: `${dealer.tradeName} — ${zoneName || "No Zone"} (${dealer.dealerCode})`,
              value: dealer.id,
              zoneId: dealer.zoneId ?? dealer.zone?.id,
              zoneName,
            };
          }),
        );
        setBookings(
          (bookings || []).map((booking) => ({
            label: `(${booking.bookingId}) (${booking.dealer?.dealerCode || "—"}) ${booking.dealer?.tradeName || ""} ${booking.dealer?.zoneName || ""}`,
            value: booking.id,
          })),
        );
        setSalesPoints(
          (points || []).map((point) => ({
            label: `${sectorLabel(point)} (${Number(point.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
            value: point.id,
          })),
        );
        setEmployees(
          (employees || [])
            .filter(
              (employee) => employee.departmentName === "Sales & Marketing",
            )
            .map((employee) => ({
              label: employee.employeeName,
              value: employee.employeeId,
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
        if (active) setError("Could not load feed order filters.");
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
  const zoneOptions = useMemo(() => {
    const zones = new Map();
    dealers.forEach(({ zoneId, zoneName }) => {
      if (zoneId != null && !zones.has(String(zoneId))) {
        zones.set(String(zoneId), {
          value: zoneId,
          label: zoneName || `Zone ${zoneId}`,
        });
      }
    });
    return [...zones.values()].sort((left, right) =>
      left.label.localeCompare(right.label),
    );
  }, [dealers]);
  const zoneDealers = filterZone
    ? dealers.filter(
        (dealer) => String(dealer.zoneId) === String(filterZone.value),
      )
    : dealers;
  const printTables = orderPrintDetails
    .filter((table) => (table.key === "sales" ? showSales : showReturns))
    .map((table) => ({
      ...table,
      columns: table.columns.filter(
        (column) => showPrice || column.key !== "salePrice",
      ),
    }));
  const printUrl = filterParams
    .reduce(
      (url, key, index) => url.append(key, applied[index]),
      new QSURL("/_print/feed-order-print"),
    )
    .get();

  const reload = () => getAll(applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(applied, page, limit);
  const printFilters = applied.flatMap((value, index) =>
    value ? [{ label: filterLabels[index], value }] : [],
  );

  function handleResetFilters() {
    const filters = defaultFilters();
    setFeedId("");
    setFilterZone(null);
    setFilterBooking(null);
    setFilterDealer(null);
    setFilterSalesPoint(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterSalesPerson(null);
    setFilterStatus("");
    setStart("");
    setEnd(filters[10]);
    getAll(filters, 1, pagination.rows);
  }

  return (
    <div>
      <SearchFilterCard
        title="Search Feed Orders"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <Textinput
          label="Feed ID"
          id="feed-order-id"
          type="text"
          placeholder={"Feed Id"}
          value={feedId}
          onChange={(e) => setFeedId(e.target.value)}
        />

        <div className="z-30">
          <label className="form-label">Zone</label>

          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            placeholder="All Zones"
            options={zoneOptions}
            value={filterZone}
            isSearchable
            isClearable
            onChange={(selected) => {
              setFilterZone(selected);
              setFilterDealer(null);
            }}
          />
        </div>

        <div className="z-20">
          <label className="form-label">Dealer</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={zoneDealers}
            value={filterDealer}
            onChange={setFilterDealer}
          />
        </div>
        <div className="">
          <label className="form-label">Booking</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={bookings}
            value={filterBooking}
            onChange={setFilterBooking}
          />
        </div>
        <div className="z-10">
          <label className="form-label">SalesPoint</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salesPoints}
            value={filterSalesPoint}
            onChange={setFilterSalesPoint}
          />
        </div>
        <div className="">
          <label className="form-label">Sales Person</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={employees}
            value={filterSalesPerson}
            onChange={setFilterSalesPerson}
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
          <label htmlFor="feed-order-start" className="form-label">
            Start date
          </label>
          <input
            id="feed-order-start"
            type="date"
            value={start}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="">
          <label htmlFor="feed-order-end" className="form-label">
            End date
          </label>
          <input
            id="feed-order-end"
            type="date"
            value={end}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            onChange={(event) => setEnd(event.target.value)}
          />
        </div>

        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-6 ${filterActionsClass}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading}
              onClick={() =>
                getAll(
                  [
                    feedId,
                    filterZone?.value ?? "",
                    filterDealer?.value ?? "",
                    filterBooking?.value ?? "",
                    filterSalesPoint?.value ?? "",
                    filterSalesPerson?.value ?? "",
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
            <Renderer permissions={[permissions.feedOrder.print]}>
              <Button
                text={printOpen ? "Close Print" : "Print Feed Orders"}
                icon={printOpen ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printOpen ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading}
                onClick={() => setPrintOpen((open) => !open)}
              />
            </Renderer>
            <Renderer permissions={[permissions.feedOrder.create]}>
              <Link to="/feed-order-create">
                <Button
                  text="Add Feed Order"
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
        <Renderer permissions={[permissions.feedOrder.print]}>
          <div className="flex justify-end">
            <Link
              to={printUrl}
              className={`btn btn-sm ${secondaryFilterButtonClass}`}
            >
              Print Sales Summary
            </Link>
          </div>
          <Suspense
            fallback={<WaveLoader label="Loading feed order print preview" />}
          >
            <TablePdfViewer
              onCancel={() => setPrintOpen(false)}
              title="Feed Orders"
              filename="feed-orders.pdf"
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: rows,
                fetchPage: (page, limit) =>
                  service.getAll(...applied, page, limit),
              }}
              columns={orderPrintColumns}
              recordTables={printTables}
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
                      label: "Total Amount",
                      value: money(
                        partRows.reduce(
                          (sum, row) => sum + orderAmount(row),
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
          title="Manage Feed Orders"
          loading={getLoading}
          loadingLabel="Updating feed orders"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={rows} />}
        >
          <OrderExpansion.Provider
            value={{ expandedIds, toggle, showSales, showReturns, showPrice }}
          >
            <GroupedRecordsTable
              data={rows}
              schema={
                showSales ? orderTableColumnsWithSales : orderTableColumns
              }
              sortFields={orderSortFields}
              statusCell={OrderStatus}
              actionCell={OrderActions}
              renderExpandedRow={(row) =>
                expandedIds.has(row.id) ? <OrderItems row={row} /> : null
              }
              onReload={reload}
              toolbarActions={
                <>
                  <span>
                    Approved Orders: {counts.approved.toLocaleString("en-BD")}
                  </span>
                  <span>
                    Unique Selling Dealers:{" "}
                    {counts.dealers.toLocaleString("en-BD")}
                  </span>
                </>
              }
              totalKey="totalAmount"
              totalValue={orderAmount}
              formatMoney={money}
              totalLabel="Total Amount (this page)"
              pagination={pagination}
              onPageChange={onPageChange}
              rowsPerPageOptions={[25, 50, 75, 100]}
              sortId="feed-order-sort"
              defaultAscending={false}
              emptyMessage="No feed orders found."
            />
          </OrderExpansion.Provider>
        </TableCard>
      )}
    </div>
  );
}
