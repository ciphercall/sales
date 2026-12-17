import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  filterActionsClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import { FiRotateCw } from "react-icons/fi";
import Textinput from "@/components/ui/Textinput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import SalesBookingService from "@/services/SalesBookingService";
import DealerService from "@/services/DealerService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { handleSidebarCollapsed } from "@/store/layout";
import { BookingActionCell, BookingStatusCell } from "./BookingControls";
import {
  bookingColumns,
  bookingSortFields,
  bookingAmount,
  bookingExport,
  bookingPrintColumns,
  money,
} from "./bookingColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const service = new SalesBookingService();
const today = () => dayjs().format("YYYY-MM-DD");
const initialArgs = () => ["", "", "", "", "", "", "", "", today()];
export default function SalesBookingIndex() {
  const dispatch = useDispatch(),
    sequence = useRef(0);
  const [salesbookings, setSalesBookings] = useState([]);
  const [pagination, setPagination] = useState({
    first: 0,
    page: 0,
    rows: 50,
    totalRecords: 0,
  });
  const [getLoading, setGetLoading] = useState(false),
    [fetchError, setFetchError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [appliedArgs, setAppliedArgs] = useState(initialArgs);
  const [printRows, setPrintRows] = useState(null),
    [printLoading, setPrintLoading] = useState(false);
  const [dealers, setDealers] = useState([]),
    [bookingpoints, setBookingPoints] = useState([]),
    [employees, setEmployees] = useState([]),
    [products, setProducts] = useState([]),
    [childCategories, setChildCategories] = useState([]);
  const [bookingId, setBookingId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null),
    [filterBookingPoint, setFilterBookingPoint] = useState(null),
    [filterChildCategory, setFilterChildCategoryId] = useState(null),
    [filterProduct, setFilterProductId] = useState(null),
    [filterBookingPerson, setFilterBookingPerson] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");
  const [start, setStart] = useState(null),
    [end, setEnd] = useState(today);
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          String(product.childCateId) ===
          String(filterChildCategory?.value || childCategoryId),
      ),
    [products, filterChildCategory, childCategoryId],
  );
  async function getAll(
    bookingId = "",
    dealer = "",
    point = "",
    child = "",
    product = "",
    person = "",
    status = "",
    start = "",
    end = today(),
    page = 1,
    limit = 50,
    background = false,
  ) {
    const args = [
      bookingId || "",
      dealer || "",
      point || "",
      child || "",
      product || "",
      person || "",
      status || "",
      start && dayjs(start).isValid() ? dayjs(start).format("YYYY-MM-DD") : "",
      end && dayjs(end).isValid() ? dayjs(end).format("YYYY-MM-DD") : "",
    ];
    if (args[7] && args[8] && args[7] > args[8]) {
      setFetchError("Start Date cannot be greater than End Date.");
      return;
    }
    const request = ++sequence.current;
    setGetLoading(!background);
    setRefreshing(background);
    setFetchError("");
    setPrintRows(null);
    try {
      const result = await service.getAll(...args, page, limit);
      if (request !== sequence.current) return;
      const rows = Array.isArray(result?.mergedData) ? result.mergedData : [];
      setSalesBookings(rows);
      setAppliedArgs(args);
      setPagination({
        first: (page - 1) * limit,
        page: page - 1,
        rows: limit,
        totalRecords: Number(result?.total ?? rows.length),
      });
    } catch (error) {
      if (request === sequence.current)
        setFetchError(
          error?.response?.data?.message || "Could not load sales bookings.",
        );
    } finally {
      if (request === sequence.current) {
        setGetLoading(false);
        setRefreshing(false);
      }
    }
  }
  const reload = () =>
    getAll(...appliedArgs, pagination.page + 1, pagination.rows, true);
  function openPrint() {
    setPrintRows(printRows ? null : []);
  }
  async function getSupplements() {
    try {
      //const dealData = await new DealerService().getDealList();
      const dealData = await new DealerService().getEggDealList();
      const secData = await new SectorService().getSecList();
      const empData = await new EmployeeService().getSalesEmpList();

      const proData = await new ProductService().getChildCateProApproveList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getChildCateList();

      const deals = dealData?.map((del) => ({
        label: `(${del?.dealerCode}) ${del?.tradeName}-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
        value: del?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const pros = proData?.map((pro) =>
        //console.log('Product ss:', pro),
        // console.log(
        //   'Product childCateId:',
        //   pro?.childCategoryId || 'No childCategory'
        // ),
        ({
          label: pro?.productName,
          value: pro?.id,
          childCateId: pro?.childCategoryId,
          childCateName: pro?.childCategoryName,
        }),
      );

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setDealers(deals);

      setBookingPoints(secs);
      setEmployees(emps);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll(...initialArgs(), 1, 50);
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      sequence.current += 1;
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);
  const handleResetFilters = () => {
    setBookingId("");
    setFilterDealer(null);
    setFilterBookingPoint(null);
    setFilterChildCategoryId(null);
    setChildCategoryId("");
    setFilterProductId(null);
    setFilterBookingPerson(null);
    setFilterStatus("");
    setStart(null);
    setEnd(today());
    getAll(...initialArgs(), 1, pagination.rows);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Sales Bookings"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Booking Id"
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
          <label className="form-label">BookingPoint</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={bookingpoints}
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
              //console.log('Selected ChildCategoryID:', selected?.value);
              setFilterChildCategoryId(selected);
              setChildCategoryId(selected?.value || "");
              setFilterProductId(null); // Reset Product selection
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
          className="my-2"
        />
        <div className="">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date[0] || null)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date[0] || null)}
          />
        </div>
        <div></div>
        <div className={`mt-2 flex flex-wrap items-center justify-between gap-3 md:col-span-5 ${filterActionsClass}`}>
          <div className="flex flex-wrap gap-2">
            <Button
              className={`btn-sm ${searchButtonClass}`}
              isLoading={getLoading}
              disabled={getLoading || printLoading}
              onClick={() => {
                getAll(
                  bookingId,
                  filterDealer?.value,
                  filterBookingPoint?.value,
                  filterChildCategory?.value,
                  filterProduct?.value,
                  filterBookingPerson?.value,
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
              disabled={getLoading || printLoading}
            >
              <FiRotateCw className="text-base" />
              Reset
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Renderer permissions={[permissions.salesBooking.print]}>
              <Button
                text={printRows ? "Close Print" : "Print Bookings"}
                icon={printRows ? "heroicons:x-mark" : "heroicons:printer"}
                className={`btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
                onClick={openPrint}
                disabled={
                  getLoading ||
                  refreshing ||
                  printLoading ||
                  !pagination.totalRecords
                }
                isLoading={printLoading}
              />
            </Renderer>
            <Renderer permissions={[permissions.salesBooking.create]}>
              <Link to="/sales-booking-create">
                <Button
                  text="Add Sales Booking"
                  icon="heroicons:plus"
                  className={`btn-sm ${createFilterButtonClass}`}
                />
              </Link>
            </Renderer>
          </div>
        </div>
      </SearchFilterCard>

      {fetchError && (
        <p
          role="alert"
          className="my-3 rounded border border-red-400 p-3 text-red-600"
        >
          {fetchError}
        </p>
      )}
      {printRows ? (
        <Renderer permissions={[permissions.salesBooking.print]}>
          <Suspense fallback={<p role="status">Loading print preview…</p>}>
            <TablePdfViewer
              onCancel={() => setPrintRows(null)}
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: salesbookings,
                fetchPage: (page, limit) =>
                  new SalesBookingService().getAll(...appliedArgs, page, limit),
              }}
              title="Sales Bookings"
              filename="sales-bookings.pdf"
              columns={bookingPrintColumns}
              data={printRows}
              summaryForData={(partRows) => [
                {
                  title: "Report",
                  inline: true,
                  fields: [
                    { label: "Records", value: partRows.length },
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
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: [
                    "Booking ID",
                    "Dealer ID",
                    "Booking Point ID",
                    "Child Category ID",
                    "Product ID",
                    "Booking Person ID",
                    "Status",
                    "Start Date",
                    "End Date",
                  ]
                    .map((label, index) => ({
                      label,
                      value: appliedArgs[index],
                    }))
                    .filter((field) => field.value !== ""),
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Manage Sales Bookings"
          loading={getLoading || refreshing}
          loadingLabel="Updating sales bookings"
          className="relative"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={bookingExport(salesbookings)} />}
        >
          <GroupedRecordsTable
            data={salesbookings}
            schema={bookingColumns}
            sortFields={bookingSortFields}
            totalValue={bookingAmount}
            totalKey="totalAmount"
            formatMoney={money}
            readStatus={(row) => row.status}
            statusCell={BookingStatusCell}
            actionCell={BookingActionCell}
            onReload={reload}
            emptyMessage="No sales bookings found."
            sortId="sales-booking-sort"
            totalLabel="Total (this page)"
            pagination={pagination}
            onPageChange={(page, limit) => getAll(...appliedArgs, page, limit)}
          />
        </TableCard>
      )}
    </div>
  );
}
