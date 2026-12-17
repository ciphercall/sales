import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Select from "@/components/ui/Select";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import EggReceiveService from "@/services/EggReceiveService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import EggReceiveData from "@/components/encaps/egg-receives/egg-receive/EggReceiveData";
import {
  ReceiveActions,
  ReceiveExpansion,
  ReceiveStatus,
} from "./ReceiveActions";
import { money } from "@/pages/bank-ledger/ledgerHelpers";
import {
  receiveTableColumns,
  receivePrintColumns,
  receivePrintDetails,
  receiveSortFields,
  receiveExport,
  receiveQuantity,
} from "./receiveColumns";
const printFilterLabels = [
  "Receive ID",
  "Transfer From ID",
  "Receive Store ID",
  "Child Category ID",
  "Product ID",
  "Status",
  "From Date",
  "To Date",
];

const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function EggReceiveIndex() {
  const dispatch = useDispatch();
  const sequence = useRef(0);
  const [receives, setEggReceives] = useState([]),
    [getLoading, setGetLoading] = useState(false),
    [error, setError] = useState("");
  const [applied, setApplied] = useState(Array(8).fill(""));
  const [pagination, setPagination] = useState({
    first: 0,
    page: 0,
    rows: 30,
    totalRecords: 0,
  });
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
  const [sectors, setSectors] = useState([]),
    [products, setProducts] = useState([]),
    [childCategories, setChildCategories] = useState([]);
  const [filterRecId, setFilterRecId] = useState("");
  const [filterTransferFrom, setFilterTransferFrom] = useState(null);
  const [filterReceiveStore, setFilterReceiveStore] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(() => new Date());

  async function getAll(...args) {
    const page = args[8] || 1,
      limit = args[9] || 30;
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
    setPrintOpen(false);
    try {
      const result = await new EggReceiveService().getAll(
        ...query,
        page,
        limit,
      );
      if (request !== sequence.current) return;
      setEggReceives(result.mergedData || []);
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
            "Could not load egg receives.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }
  const reload = () => getAll(...applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(...applied, page, limit);
  async function getSupplements() {
    try {
      const secData = await new SectorService().getSecList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChildCateList();

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setSectors(secs);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll(...Array(7).fill(""), new Date(), 1, 30);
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
    setFilterRecId("");
    setFilterTransferFrom(null);
    setFilterReceiveStore(null);
    setFilterStatus("");
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setStart(null);
    const today = new Date();
    setEnd(today);
    getAll(...Array(7).fill(""), today, 1, pagination.rows);
  };
  const printFilters = applied.flatMap((value, index) =>
    value ? [{ label: printFilterLabels[index], value }] : [],
  );

  return (
    <div>
      <SearchFilterCard
        title="Search Egg Receive"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <Textinput
          label="Receive ID"
          id="egg-receive-filter-id"
          type="text"
          placeholder={"Receive ID"}
          value={filterRecId}
          onChange={(e) => setFilterRecId(e.target.value)}
        />
        <div className="z-20">
          <label className="form-label">Transfer From</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterTransferFrom}
            onChange={setFilterTransferFrom}
          />
        </div>
        <div className="z-20">
          <label className="form-label">Receive Store</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterReceiveStore}
            onChange={setFilterReceiveStore}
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
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterRecId,
                filterTransferFrom?.value,
                filterReceiveStore?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterStatus,
                start,
                end,
                1,
                pagination.rows,
              )
            }
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            disabled={getLoading}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.eggReceive.print]}>
          <Button
            text={printOpen ? "Close Print" : "Print"}
            icon="heroicons:printer"
            className={`btn-sm ${printOpen ? closePrintButtonClass : secondaryFilterButtonClass}`}
            disabled={getLoading}
            onClick={() => setPrintOpen((open) => !open)}
          />
        </Renderer>
        <Renderer permissions={[permissions.eggReceive.create]}>
          <Link to="/egg-receive-create">
            <Button
              text="Add Egg Receive"
              icon="heroicons:plus"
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
      {printOpen ? (
        <Renderer permissions={[permissions.eggReceive.print]}>
          <Suspense fallback={<WaveLoader label="Preparing receive print" />}>
            <TablePdfViewer
              onCancel={() => setPrintOpen(false)}
              title="Egg Receive"
              filename="egg-receive.pdf"
              data={[]}
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: receives,
                fetchPage: (page, limit) =>
                  new EggReceiveService().getAll(...applied, page, limit),
              }}
              columns={receivePrintColumns}
              recordTables={receivePrintDetails}
              showPartSummary={false}
              summarySections={
                printFilters.length
                  ? [
                      {
                        title: "Applied Filters",
                        inline: true,
                        fields: printFilters,
                      },
                    ]
                  : []
              }
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          title="Egg Receive"
          loading={getLoading}
          loadingLabel="Updating egg receives"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={receiveExport(receives)} />}
        >
          <ReceiveExpansion.Provider value={{ expandedIds, toggle }}>
            <GroupedRecordsTable
              data={receives}
              schema={receiveTableColumns}
              sortFields={receiveSortFields}
              totalKey="quantity"
              totalValue={receiveQuantity}
              formatMoney={money}
              totalLabel="Total Received Qty (this page)"
              actionCell={ReceiveActions}
              renderExpandedRow={(row) =>
                expandedIds.has(row.id) ? <EggReceiveData data={row} /> : null
              }
              statusCell={ReceiveStatus}
              onReload={reload}
              pagination={pagination}
              onPageChange={onPageChange}
              defaultAscending={false}
              rowsPerPageOptions={[30, 50, 100, 150, 200]}
              sortId="egg-receive-sort"
            />
          </ReceiveExpansion.Provider>
        </TableCard>
      )}
    </div>
  );
}
