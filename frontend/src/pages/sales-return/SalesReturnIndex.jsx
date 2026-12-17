import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import React, {
  useState,
  useMemo,
  useEffect,
  useRef,
  lazy,
  Suspense,
} from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import SalesReturnService from "@/services/SalesReturnService";
import SalesOrderService from "@/services/SalesOrderService";
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { FiRotateCw } from "react-icons/fi";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import { ReturnActionCell, ReturnStatusCell } from "./ReturnControls";
import {
  returnColumns,
  returnSortFields,
  returnExport,
  returnAmount,
  money,
} from "./returnColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
const SalesReturnIndex = () => {
  const dispatch = useDispatch();
  const [salesreturns, setSalesReturns] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [error, setError] = useState("");
  const [pagination, setPagination] = useState({
    first: 0,
    rows: 25,
    page: 0,
    totalRecords: 0,
  });
  const [applied, setApplied] = useState(Array(8).fill(""));
  const sequence = useRef(0);
  const [printRows, setPrintRows] = useState(null);
  const [printLoading, setPrintLoading] = useState(false);
  const [salesorders, setSalesOrders] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  // Filtering state
  const [saleReturnId, setSaleReturnId] = useState("");
  const [filterSaleOrder, setFilterSaleOrder] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  async function getAll(...args) {
    const page = args[8] || 1,
      limit = args[9] || 25;
    const query = Array.from({ length: 8 }, (_, index) => args[index] ?? "");
    query[6] = query[6] ? dayjs(query[6]).format("YYYY-MM-DD") : "";
    query[7] = query[7] ? dayjs(query[7]).format("YYYY-MM-DD") : "";
    if (query[6] && query[7] && query[6] > query[7]) {
      toast.error("Start date must be before end date.");
      return;
    }
    const request = ++sequence.current;
    setGetLoading(true);
    setError("");
    setPrintRows(null);
    try {
      const result = await new SalesReturnService().getAll(
        ...query,
        page,
        limit,
      );
      if (request !== sequence.current) return;
      setSalesReturns(result.mergedData || []);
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
            "Could not load sales returns.",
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
      const orderData = await new SalesOrderService().getOrderList();
      //const dealData = await new DealerService().getDealList();
      const dealData = await new DealerService().getEggDealList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChildCateList();

      const orders = orderData?.map((sr) => ({
        label: `(${sr?.saleId}) (${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}-${sr?.dealer?.phone}-${sr?.dealer?.zoneName} `,
        value: sr?.id,
      }));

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

      setSalesOrders(orders);
      setDealers(deals);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }
  useEffect(() => {
    getAll("", "", "", "", "", "", "", dayjs(), 1, 25);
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
    setSaleReturnId("");
    setFilterSaleOrder(null);
    setFilterDealer(null);
    setFilterChildCategoryId(null);
    setChildCategoryId("");
    setFilterProductId(null);
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    getAll("", "", "", "", "", "", "", dayjs(), 1, pagination.rows);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Sales Return"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
        <Textinput
          label="SaleReturn Id"
          type="text"
          placeholder={"SaleReturn Id"}
          value={saleReturnId}
          onChange={(e) => setSaleReturnId(e.target.value)}
        />
        <div className="z-10">
          <label className="form-label">Sale Order</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salesorders}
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
                saleReturnId,
                filterSaleOrder?.value,
                filterDealer?.value,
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
            disabled={printLoading}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.salesReturn.print]}>
          <Button
            text={printRows ? "Close Print" : "Print"}
            icon="heroicons:printer"
            className={`btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
            disabled={getLoading || printLoading}
            isLoading={printLoading}
            onClick={() => (printRows ? setPrintRows(null) : openPrint())}
          />
        </Renderer>
        <Renderer permissions={[permissions.salesReturn.create]}>
          <Link to="/sales-return-create">
            <Button
              text={"Add Sales Return"}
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
        <Renderer permissions={[permissions.salesReturn.print]}>
          <Suspense fallback={<WaveLoader />}>
            <TablePdfViewer
              onCancel={() => setPrintRows(null)}
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: salesreturns,
                fetchPage: (page, limit) =>
                  new SalesReturnService().getAll(...applied, page, limit),
              }}
              title="Sales Returns"
              filename="sales-returns.pdf"
              data={printRows}
              columns={[
                ...returnColumns,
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
                      "Return ID",
                      "Sales Order ID",
                      "Dealer ID",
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
          title="Manage Sales Returns"
          loading={getLoading}
          loadingLabel="Updating sales returns"
          onReload={reload}
          compactHeaderActions
          headerActions={<ExportCSV data={returnExport(salesreturns)} />}
        >
          <GroupedRecordsTable
            data={salesreturns}
            schema={returnColumns}
            sortFields={returnSortFields}
            totalKey="totalReturnAmount"
            totalValue={returnAmount}
            formatMoney={money}
            totalLabel="Total (this page)"
            readStatus={(row) => row.status}
            statusCell={ReturnStatusCell}
            actionCell={ReturnActionCell}
            onReload={reload}
            pagination={pagination}
            onPageChange={onPageChange}
            sortId="sales-returns-sort"
          />
        </TableCard>
      )}
    </div>
  );
};
export default SalesReturnIndex;
