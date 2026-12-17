import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, { useState, useMemo, useEffect } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";

import SalesOrderService from "@/services/SalesOrderService";
import DealerService from "@/services/DealerService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import SalesBookingService from "@/services/SalesBookingService";
import EmployeeService from "@/services/EmployeeService";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { FiRotateCw } from "react-icons/fi";

import { useRef, lazy, Suspense } from "react";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import { OrderActionCell, OrderStatusCell } from "./OrderControls";
import {
  orderColumns,
  orderSortFields,
  orderExport,
  orderTotal,
  money,
} from "./orderColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const SalesOrderIndex = () => {
  const dispatch = useDispatch();
  const [salesorders, setSalesOrders] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 50,
    page: 0,
    totalRecords: 0,
  });
  const [applied, setApplied] = useState(Array(10).fill(""));
  const sequence = useRef(0);
  const [printRows, setPrintRows] = useState(null);
  const [printLoading, setPrintLoading] = useState(false);
  const [salesbookings, setSalesBookings] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  // Filtering state
  const [saleId, setSaleId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBooking, setFilterBooking] = useState(null);
  const [filterSalesPoint, setFilterSalesPoint] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  async function getAll(...args) {
    const page = args[10] || 1,
      limit = args[11] || 50;
    const query = Array.from({ length: 10 }, (_, index) => args[index] ?? "");
    query[8] = query[8] ? dayjs(query[8]).format("YYYY-MM-DD") : "";
    query[9] = query[9] ? dayjs(query[9]).format("YYYY-MM-DD") : "";
    if (query[8] && query[9] && query[8] > query[9]) {
      toast.error("Start date must be before end date.");
      return;
    }
    const request = ++sequence.current;
    setGetLoading(true);
    setError("");
    setPrintRows(null);
    try {
      const result = await new SalesOrderService().getAll(
        ...query,
        page,
        limit,
      );
      if (request !== sequence.current) return;
      setSalesOrders(result.mergedData || []);
      setApplied(query);
      setPagination({
        first: (page - 1) * limit,
        rows: limit,
        page: page - 1,
        totalRecords: result.total ?? result.mergedData?.length ?? 0,
      });
    } catch (err) {
      if (request === sequence.current)
        setError(
          err?.response?.data?.message ||
            err.message ||
            "Could not load sales orders.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }
  const reload = () => getAll(...applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(...applied, page, limit);
  function openPrint() {
    setPrintRows(printRows ? null : []);
  }
  async function getSupplements() {
    try {
      const bookingData = await new SalesBookingService().getBookList();
      //const dealData = await new DealerService().getDealList();
      const dealData = await new DealerService().getEggDealList();
      const secData = await new SectorService().getSalesPointList();
      const empData = await new EmployeeService().getSalesEmpList();

      const proData = await new ProductService().getChildCateProApproveList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getChildCateList();

      const books = bookingData?.map((bok) => ({
        label: `(${bok?.bookingId}) (${bok?.dealer?.dealerCode}) ${bok?.dealer?.tradeName}-${bok?.dealer?.zoneName} `,
        value: bok?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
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

      setSalesBookings(books);
      setDealers(deals);
      setSectors(secs);
      setEmployees(emps);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll("", "", "", "", "", "", "", "", "", dayjs(), 1, 50);
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      sequence.current++;
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (pro) =>
          !filterChildCategory || pro.childCateId === filterChildCategory.value,
      ),
    [products, filterChildCategory],
  );
  const handleResetFilters = () => {
    setSaleId("");
    setFilterDealer(null);
    setFilterBooking(null);
    setFilterSalesPoint(null);
    setFilterSalesPerson(null);
    setFilterChildCategoryId(null);
    setChildCategoryId("");
    setFilterProductId(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    getAll("", "", "", "", "", "", "", "", "", dayjs(), 1, pagination.rows);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Sales Order"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Sale Id"
          type="text"
          placeholder={"Sale Id"}
          value={saleId}
          onChange={(e) => setSaleId(e.target.value)}
        />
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
        <div className="">
          <label className="form-label">Booking</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salesbookings}
            value={filterBooking}
            onChange={setFilterBooking}
          />
        </div>
        <div className="z-10">
          <label className="form-label">SalesPoint</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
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

        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            disabled={printLoading}
            onClick={() => {
              // Reset to first page when searching
              getAll(
                saleId,
                filterDealer?.value,
                filterBooking?.value,
                filterSalesPoint?.value,
                filterSalesPerson?.value,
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
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.salesOrder.print]}>
          <Button
            text={printRows ? "Close Print" : "Print Order"}
            icon="heroicons:printer"
            className={`btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
            disabled={getLoading || printLoading}
            isLoading={printLoading}
            onClick={() => (printRows ? setPrintRows(null) : openPrint())}
          />
        </Renderer>
        <Renderer permissions={[permissions.salesOrder.create]}>
          <Link to="/sales-order-create">
            <Button
              text={"Add Sales Order"}
              icon={"heroicons:plus"}
              className={`btn-sm ${createFilterButtonClass}`}
            />
          </Link>
        </Renderer>
      </div>

      {error && (
        <p role="alert" className="my-3 text-danger-500">
          {error}
        </p>
      )}
      {printRows ? (
        <Renderer permissions={[permissions.salesOrder.print]}>
          <Suspense fallback={<WaveLoader />}>
            <TablePdfViewer
              onCancel={() => setPrintRows(null)}
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: salesorders,
                fetchPage: (page, limit) =>
                  new SalesOrderService().getAll(...applied, page, limit),
              }}
              title="Sales Orders"
              filename="sales-orders.pdf"
              data={printRows}
              columns={[
                ...orderColumns,
                {
                  key: "status",
                  label: "Status",
                  width: "6%",
                  value: (row) => row.status,
                },
              ]}
              summarySections={[
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: applied.map((value, index) => ({
                    label: [
                      "Sale ID",
                      "Dealer ID",
                      "Booking ID",
                      "Sales Point ID",
                      "Sales Person ID",
                      "Child Category ID",
                      "Product ID",
                      "Status",
                      "Start Date",
                      "End Date",
                    ][index],
                    value: value || "All",
                  })),
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Manage Sales Orders"
          loading={getLoading}
          loadingLabel="Updating sales orders"
          onReload={reload}
          compactHeaderActions
          headerActions={<ExportCSV data={orderExport(salesorders)} />}
        >
          <GroupedRecordsTable
            data={salesorders}
            schema={orderColumns}
            sortFields={orderSortFields}
            totalKey="totalAmount"
            totalValue={orderTotal}
            formatMoney={money}
            totalLabel="Total (this page)"
            readStatus={(row) => row.status}
            statusCell={OrderStatusCell}
            actionCell={OrderActionCell}
            onReload={reload}
            pagination={pagination}
            onPageChange={onPageChange}
            sortId="sales-orders-sort"
          />
        </TableCard>
      )}
    </div>
  );
};
export default SalesOrderIndex;
