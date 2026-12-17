import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import PrintOptions from "@/components/ui/PrintOptions";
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
import EggTransferService from "@/services/EggTransferService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import { Link } from "react-router-dom";
import Textinput from "@/components/ui/Textinput";
import { TransferActions, TransferStatus } from "./TransferActions";
import { money } from "@/pages/bank-ledger/ledgerHelpers";
import {
  transferColumns,
  transferSortFields,
  transferExport,
  transferQuantity,
} from "./transferColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function EggTransferIndex() {
  const dispatch = useDispatch();
  const sequence = useRef(0);
  const [transfers, setEggTransfers] = useState([]),
    [getLoading, setGetLoading] = useState(false),
    [error, setError] = useState("");
  const [applied, setApplied] = useState(Array(10).fill(""));
  const [pagination, setPagination] = useState({
    first: 0,
    page: 0,
    rows: 30,
    totalRecords: 0,
  });
  const [printOptionsOpen, setPrintOptionsOpen] = useState(false);
  const [printPlan, setPrintPlan] = useState(null),
    [printPart, setPrintPart] = useState(0);
  const printSequence = useRef(0);
  const [printRows, setPrintRows] = useState(null),
    [printLoading, setPrintLoading] = useState(false);
  const [sectors, setSectors] = useState([]),
    [products, setProducts] = useState([]),
    [childCategories, setChildCategories] = useState([]);
  const [filterTrId, setFilterTrId] = useState("");
  const [filterTransferHead, setFilterTransferHead] = useState("");
  const [filterFromStore, setFilterFromStore] = useState(null);
  const [filterToStore, setFilterToStore] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterTrType, setFilterTrType] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(() => new Date());

  async function getAll(...args) {
    const page = args[10] || 1,
      limit = args[11] || 30;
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
    printSequence.current++;
    setPrintPlan(null);
    setPrintLoading(false);
    setPrintRows(null);
    try {
      const result = await new EggTransferService().getAll(
        ...query,
        page,
        limit,
      );
      if (request !== sequence.current) return;
      setEggTransfers(result.mergedData || []);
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
            "Could not load egg transfers.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }
  const reload = () => getAll(...applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(...applied, page, limit);
  const [printProgress, setPrintProgress] = useState({ loaded: 0, total: 0 });
  const closePrint = () => {
    printSequence.current++;
    setPrintLoading(false);
    setPrintRows(null);
    setPrintPlan(null);
  };
  async function loadPrintPart(plan, part) {
    const request = ++printSequence.current;
    setPrintPlan(plan);
    setPrintPart(part);
    setPrintLoading(true);
    setPrintRows([]);
    setError("");
    const from = plan.from + part * plan.size,
      to = Math.min(plan.to, from + plan.size - 1);
    setPrintProgress({ loaded: 0, total: to - from + 1 });
    try {
      const records = [];
      for (
        let page = Math.floor((from - 1) / plan.pageSize) + 1;
        page <= Math.floor((to - 1) / plan.pageSize) + 1;
        page++
      ) {
        const response = await new EggTransferService().getAll(
          ...plan.query,
          page,
          plan.pageSize,
        );
        if (request !== printSequence.current) return;
        const batch = response.mergedData || [];
        const offset = (page - 1) * plan.pageSize;
        records.push(
          ...batch.slice(
            Math.max(0, from - 1 - offset),
            Math.min(batch.length, to - offset),
          ),
        );
        setPrintProgress({ loaded: records.length, total: to - from + 1 });
      }
      if (records.length !== to - from + 1)
        throw new Error(
          `Received ${records.length} of ${to - from + 1} records for this part. Please retry.`,
        );
      if (request === printSequence.current) setPrintRows(records);
    } catch (err) {
      if (request === printSequence.current) {
        setPrintRows(null);
        setError(err.message || "Could not load this PDF part.");
      }
    } finally {
      if (request === printSequence.current) setPrintLoading(false);
    }
  }
  const generatePrint = (options) => {
    setPrintOptionsOpen(false);
    if (options.mode === "current") {
      printSequence.current++;
      setPrintPlan(null);
      setPrintPart(0);
      setPrintLoading(false);
      setError("");
      setPrintRows([...transfers].sort((a, b) => Number(b.id) - Number(a.id)));
      return;
    }
    const plan = {
      ...options,
      from: options.mode === "all" ? 1 : options.from,
      to: options.mode === "all" ? pagination.totalRecords : options.to,
      query: [...applied],
      pageSize: pagination.rows,
    };
    loadPrintPart(plan, 0);
  };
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
    getAll(...Array(9).fill(""), new Date(), 1, 30);
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => {
      sequence.current++;
      printSequence.current++;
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
    setFilterTrId("");
    setFilterTransferHead("");
    setFilterFromStore(null);
    setFilterToStore(null);
    setFilterStatus("");
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterTrType("");
    setStart(null);
    const today = new Date();
    setEnd(today);
    getAll(...Array(9).fill(""), today, 1, pagination.rows);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Egg Transfer"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
      >
        <Textinput
          label="Transfer Id"
          type="text"
          placeholder={"Transfer Id"}
          value={filterTrId}
          onChange={(e) => setFilterTrId(e.target.value)}
        />
        <Select
          label="Transfer Head"
          value={filterTransferHead}
          onChange={(e) => setFilterTransferHead(e.target.value)}
          options={[
            { label: "Sales Point", value: "Sales Point From" },
            {
              label: "Farm",
              value: "Farm From",
            },
          ]}
        />
        <div className="z-20">
          <label className="form-label">Transfer From</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterFromStore}
            onChange={setFilterFromStore}
          />
        </div>
        <div className="z-20">
          <label className="form-label">Transfer To</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={sectors}
            value={filterToStore}
            onChange={setFilterToStore}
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
          label="Transfer Type"
          value={filterTrType}
          onChange={(e) => setFilterTrType(e.target.value)}
          options={[
            {
              label: "Sales Point Transfer",
              value: "Sales Point",
            },
            { label: "Farm Transfer", value: "Farm" },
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
            onClick={() =>
              getAll(
                filterTrId,
                filterTransferHead,
                filterFromStore?.value,
                filterToStore?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterTrType,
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
            disabled={printLoading}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.eggTransfer.print]}>
          <Button
            text="Print"
            icon="heroicons:printer"
            className={`btn-sm ${secondaryFilterButtonClass}`}
            disabled={getLoading || printLoading}
            isLoading={printLoading}
            onClick={() => setPrintOptionsOpen(true)}
          />
        </Renderer>
        <Renderer permissions={[permissions.eggTransfer.create]}>
          <Link to="/egg-trans-create">
            <Button
              text="Add Egg Transfer"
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
      {printOptionsOpen && (
        <PrintOptions
          total={pagination.totalRecords}
          onClose={() => setPrintOptionsOpen(false)}
          onGenerate={generatePrint}
        />
      )}
      {(printRows || printPlan) && (
        <div className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3 dark:border-teal-800 dark:bg-teal-950/30">
          <div className="flex flex-wrap items-center gap-3">
            {printPlan ? (
              <>
                <label className="text-sm font-semibold">
                  PDF Part
                  <select
                    aria-label="PDF Part"
                    value={printPart}
                    disabled={printLoading}
                    onChange={(event) =>
                      loadPrintPart(printPlan, Number(event.target.value))
                    }
                    className="ml-2 rounded border border-slate-300 bg-white px-2 py-1 dark:border-slate-600 dark:bg-slate-900"
                  >
                    {Array.from(
                      {
                        length: Math.ceil(
                          (printPlan.to - printPlan.from + 1) / printPlan.size,
                        ),
                      },
                      (_, part) => (
                        <option key={part} value={part}>
                          Part {part + 1} · records{" "}
                          {printPlan.from + part * printPlan.size}–
                          {Math.min(
                            printPlan.to,
                            printPlan.from + (part + 1) * printPlan.size - 1,
                          )}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={printLoading || printPart === 0}
                  onClick={() => loadPrintPart(printPlan, printPart - 1)}
                  className="btn btn-sm border border-slate-300 disabled:opacity-40 dark:border-slate-600"
                >
                  Previous part
                </button>
                <button
                  type="button"
                  disabled={
                    printLoading ||
                    printPlan.from + (printPart + 1) * printPlan.size >
                      printPlan.to
                  }
                  onClick={() => loadPrintPart(printPlan, printPart + 1)}
                  className="btn btn-sm border border-slate-300 disabled:opacity-40 dark:border-slate-600"
                >
                  Next part
                </button>
              </>
            ) : (
              <span className="text-sm font-semibold">
                Current page preview · {printRows?.length} records
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={closePrint}
            className="btn btn-sm bg-teal-700 text-white"
          >
            Close Preview
          </button>
        </div>
      )}
      {printLoading ? (
        <section className="my-4 rounded-xl border border-slate-200 p-6 dark:border-slate-700">
          <h3 className="mb-3 !text-sm font-semibold">
            Preparing Egg Transfer Preview
          </h3>
          <WaveLoader label="Loading transfer print records" />
          <p role="status" className="mt-3 text-sm">
            {printProgress.loaded} of {printProgress.total || "…"} records
            loaded
          </p>
        </section>
      ) : printRows ? (
        <Renderer permissions={[permissions.eggTransfer.print]}>
          <Suspense fallback={<WaveLoader label="Preparing transfer print" />}>
            <TablePdfViewer
              batchPrint={false}
              title={
                printPlan
                  ? `Egg Transfer · Part ${printPart + 1}`
                  : "Egg Transfer"
              }
              filename={
                printPlan
                  ? `egg-transfer-part-${printPart + 1}.pdf`
                  : "egg-transfer.pdf"
              }
              data={printRows}
              columns={[
                ...transferColumns.map((column) =>
                  column.key === "quantity"
                    ? { ...column, width: "8%" }
                    : column,
                ),
                {
                  key: "status",
                  label: "Status",
                  value: (row) => row.status,
                  width: "10%",
                  fixedWidthPercent: 10,
                  fontSize: 8,
                  headerFontSize: 8,
                  paddingHorizontal: 4,
                  paddingVertical: 4,
                },
              ]}
              summarySections={[
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: applied.map((value, index) => ({
                    label: [
                      "Transfer ID",
                      "Transfer Head",
                      "From Store ID",
                      "To Store ID",
                      "Child Category ID",
                      "Product ID",
                      "Transfer Type",
                      "Status",
                      "From Date",
                      "To Date",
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
          title="Egg Transfer"
          loading={getLoading}
          loadingLabel="Updating egg transfers"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={transferExport(transfers)} />}
        >
          <GroupedRecordsTable
            data={transfers}
            schema={transferColumns}
            sortFields={transferSortFields}
            totalKey="quantity"
            totalValue={transferQuantity}
            formatMoney={money}
            totalLabel="Total Quantity (this page)"
            actionCell={TransferActions}
            statusCell={TransferStatus}
            onReload={reload}
            pagination={pagination}
            onPageChange={onPageChange}
            defaultAscending={false}
            rowsPerPageOptions={[30, 50, 100, 150, 200]}
            sortId="egg-transfer-sort"
          />
        </TableCard>
      )}
    </div>
  );
}
