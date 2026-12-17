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
import FeedBookingService from "@/services/FeedBookingService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import DealerService from "@/services/DealerService";
import EmployeeService from "@/services/EmployeeService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import {
  BookingActions,
  BookingExpansion,
  BookingItems,
  BookingStatus,
} from "./BookingActions";
import { money } from "../bank-ledger/ledgerHelpers.js";
import {
  bookingColumns,
  bookingSortFields,
  bookingPrintColumns,
  bookingPrintDetails,
  bookingAmount,
} from "./bookingColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new FeedBookingService();
const today = () => dayjs().format("YYYY-MM-DD");
const defaultFilters = () => ["", "", "", "", "", "", "", "", today()];
const filterLabels = [
  "Booking ID",
  "Dealer ID",
  "Booking Point ID",
  "Child Category ID",
  "Product ID",
  "Booking Person ID",
  "Status",
  "From Date",
  "To Date",
];

export default function FeedBookingIndex() {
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
  const [bookingPoints, setBookingPoints] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [bookingId, setBookingId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBookingPoint, setFilterBookingPoint] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterBookingPerson, setFilterBookingPerson] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState(today);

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
          error?.response?.data?.message || "Could not load feed bookings.",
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
      new SectorService().getSalesPointFilterList(),
      new EmployeeService().getSalesEmpList(),
      new ProductService().getChildCateProApproveList(),
      new ChildCategoryService().getFeedChildCateList(),
    ])
      .then(([dealers, points, employees, products, categories]) => {
        if (!active) return;
        setDealers(
          (dealers || []).map((dealer) => ({
            label: `(${dealer.dealerCode}) ${dealer.tradeName}-${dealer.contactPerson}-${dealer.phone}-${dealer.zoneName}`,
            value: dealer.id,
          })),
        );
        setBookingPoints(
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
        if (active) setError("Could not load feed booking filters.");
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

  function handleResetFilters() {
    const filters = defaultFilters();
    setBookingId("");
    setFilterDealer(null);
    setFilterBookingPoint(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterBookingPerson(null);
    setFilterStatus("");
    setStart("");
    setEnd(filters[8]);
    getAll(filters, 1, pagination.rows);
  }

  return (
    <div>
      <SearchFilterCard
        title="Search Feed Bookings"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Booking ID"
          id="feed-booking-id"
          type="text"
          placeholder={"Booking Id"}
          value={bookingId}
          onChange={(e) => setBookingId(e.target.value)}
        />
        <div className="z-10">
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
          <label className="form-label">Booking Point</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={bookingPoints}
            value={filterBookingPoint}
            onChange={setFilterBookingPoint}
          />
        </div>

        <div className="">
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
        <div className="">
          <label className="form-label">Product</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={filteredProducts}
            value={filterProduct}
            onChange={setFilterProductId}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Booking Person</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={employees}
            value={filterBookingPerson}
            onChange={setFilterBookingPerson}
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
          <label htmlFor="feed-booking-start" className="form-label">
            Start date
          </label>
          <input
            id="feed-booking-start"
            type="date"
            value={start}
            className="form-control bg-white py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
        <div className="">
          <label htmlFor="feed-booking-end" className="form-label">
            End date
          </label>
          <input
            id="feed-booking-end"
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
                    bookingId,
                    filterDealer?.value ?? "",
                    filterBookingPoint?.value ?? "",
                    filterChildCategory?.value ?? "",
                    filterProduct?.value ?? "",
                    filterBookingPerson?.value ?? "",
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
            <Renderer permissions={[permissions.feedBooking.print]}>
              <Button
                text={printOpen ? "Close Print" : "Print Feed Bookings"}
                icon={printOpen ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printOpen ? closePrintButtonClass : secondaryFilterButtonClass}`}
                disabled={getLoading}
                onClick={() => setPrintOpen((open) => !open)}
              />
            </Renderer>
            <Renderer permissions={[permissions.feedBooking.create]}>
              <Link to="/feed-booking-create">
                <Button
                  text="Add Feed Booking"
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
        <Renderer permissions={[permissions.feedBooking.print]}>
          <Suspense
            fallback={<WaveLoader label="Loading feed booking print preview" />}
          >
            <TablePdfViewer
              onCancel={() => setPrintOpen(false)}
              title="Feed Bookings"
              filename="feed-bookings.pdf"
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: rows,
                fetchPage: (page, limit) =>
                  service.getAll(...applied, page, limit),
              }}
              columns={bookingPrintColumns}
              recordTables={bookingPrintDetails}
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
                          (sum, row) => sum + bookingAmount(row),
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
          title="Manage Feed Bookings"
          loading={getLoading}
          loadingLabel="Updating feed bookings"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={rows} />}
        >
          <BookingExpansion.Provider value={{ expandedIds, toggle }}>
            <GroupedRecordsTable
              data={rows}
              schema={bookingColumns}
              sortFields={bookingSortFields}
              statusCell={BookingStatus}
              actionCell={BookingActions}
              renderExpandedRow={(row) =>
                expandedIds.has(row.id) ? (
                  <BookingItems row={row} expanded />
                ) : null
              }
              onReload={reload}
              totalKey="totalAmount"
              totalValue={bookingAmount}
              formatMoney={money}
              totalLabel="Total Amount (this page)"
              pagination={pagination}
              onPageChange={onPageChange}
              rowsPerPageOptions={[25, 50, 75, 100]}
              sortId="feed-booking-sort"
              defaultAscending={false}
              emptyMessage="No feed bookings found."
            />
          </BookingExpansion.Provider>
        </TableCard>
      )}
    </div>
  );
}
