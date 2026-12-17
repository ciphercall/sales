import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  createFilterButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import Button from "@/components/ui/Button";
import Renderer from "@/components/ui/authorization/Renderer";
import AuthorizationService from "@/services/AuthorizationService";
import permissions from "@/constant/permissions";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import WaveLoader from "@/components/ui/WaveLoader";
import FarmEggProductionService from "@/services/FarmEggProductionService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import ProductService from "@/services/ProductService";
import FlockService from "@/services/FlockService";
import ChildCategoryService from "@/services/ChildCategoryService";
import { FiRotateCw } from "react-icons/fi";
import {
  ProductionActionCell,
  ProductionStatusCell,
} from "./ProductionControls";
import {
  productionColumns,
  productionSortFields,
  productionExport,
  money,
} from "./productionColumns";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function FarmEggProductionIndex() {
  const dispatch = useDispatch();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [farmeggproductions, setFarmEggProductions] = useState([]);
  const [getLoading, setGetLoading] = useState(false),
    [error, setError] = useState("");
  const [pagination, setPagination] = useState({
    first: 0,
    page: 0,
    rows: 30,
    totalRecords: 0,
  });
  const [applied, setApplied] = useState(Array(9).fill(""));
  const sequence = useRef(0),
    bulkBusy = useRef(false);
  const [printRows, setPrintRows] = useState(null),
    [printLoading, setPrintLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]),
    [status, setStatus] = useState(""),
    [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]),
    [sectors, setSectors] = useState([]),
    [flocks, setFlocks] = useState([]),
    [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  //Filtering state
  const [filterEggProduction, setFilterEggProduction] = useState("");
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterFlock, setFilterFlockId] = useState(null);
  const [filterFlockTotal, setFilterFlockTotal] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  async function getAll(...args) {
    const page = args[9] || 1,
      limit = args[10] || 30;
    const query = Array.from({ length: 9 }, (_, index) => args[index] ?? "");
    query[7] = query[7] ? dayjs(query[7]).format("YYYY-MM-DD") : "";
    query[8] = query[8] ? dayjs(query[8]).format("YYYY-MM-DD") : "";
    if (query[7] && query[8] && query[7] > query[8]) {
      toast.error("Start date must be before end date.");
      return;
    }
    const request = ++sequence.current;
    setGetLoading(true);
    setError("");
    setPrintRows(null);
    try {
      const result = await new FarmEggProductionService().getAll(
        ...query,
        page,
        limit,
      );
      if (request !== sequence.current) return;
      setFarmEggProductions(result.mergedData || []);
      setApplied(query);
      setSelectedIds([]);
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
            "Could not load farm productions.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }
  const reload = () => getAll(...applied, pagination.page + 1, pagination.rows);
  const onPageChange = (page, limit) => getAll(...applied, page, limit);
  const [printProgress, setPrintProgress] = useState({ loaded: 0, total: 0 });
  function openPrint() {
    setPrintRows(printRows ? null : []);
  }

  async function getSupplements() {
    try {
      const proData = await new ProductService().getChildCateProApproveList();
      const secData = await new SectorService().getFarmList();
      const FlockData = await new FlockService().getAll();
      const chiData = await new ChildCategoryService().getChildCateList();

      const flocs = FlockData?.map((flo) => ({
        label: flo?.flockName,
        value: flo?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setProducts(pros);
      setSectors(secs);
      setFlocks(flocs);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getAll(...Array(8).fill(""), dayjs(), 1, 30);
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
    setFilterEggProduction("");
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterSectorId(null);
    setFilterFlockId(null);
    setFilterFlockTotal("");
    setFilterStatus("");
    setStart(null);
    setEnd(dayjs());
    getAll(...Array(8).fill(""), dayjs(), 1, pagination.rows);
  };
  async function handleMultiStatusUpdate() {
    if (bulkBusy.current || !selectedIds.length || !status) return;
    bulkBusy.current = true;
    setLoading(true);
    try {
      const answer = await Swal.fire({
        title: "Update production statuses?",
        text: `${selectedIds.length} selected records will be marked ${status}. Are you sure?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Yes, update status",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#0f766e",
      });
      if (!answer.isConfirmed) return;
      const result = await new FarmEggProductionService().updateMultiStatus({
        ids: selectedIds,
        status,
      });
      if (result?.success === false)
        throw new Error(result.message || "Could not update statuses.");
      await Swal.fire({ title: "Statuses updated", icon: "success" });
      setSelectedIds([]);
      setStatus("");
      await reload();
    } catch (err) {
      await Swal.fire({
        title: "Status update failed",
        text: err?.response?.data?.message || err.message,
        icon: "error",
      });
    } finally {
      bulkBusy.current = false;
      setLoading(false);
    }
  }
  const canBulk = new AuthorizationService().canShow(
    permissions.farmEggProduction.status,
  );
  const pageGroups = Object.values(
    farmeggproductions.reduce((groups, row) => {
      const key = String(row.sector?.id ?? row.sector?.name ?? "unknown");
      if (!groups[key])
        groups[key] = {
          key,
          sector: sectorLabel(row.sector),
          products: {},
          total: 0,
        };
      const productKey = String(
        row.product?.id ?? row.product?.productName ?? "unknown",
      );
      if (!groups[key].products[productKey])
        groups[key].products[productKey] = {
          name: row.product?.productName || "Unknown Product",
          qty: 0,
        };
      const qty = Number(row.qty || 0);
      groups[key].products[productKey].qty += qty;
      groups[key].total += qty;
      return groups;
    }, {}),
  );
  return (
    <div>
      <SearchFilterCard
        title="Search Farm Egg Production"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5"
      >
        <Textinput
          label="Production Id"
          type="text"
          placeholder={"Production Id"}
          value={filterEggProduction}
          onChange={(e) => setFilterEggProduction(e.target.value)}
        />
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
          <label className="form-label">Flock</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={flocks}
            value={filterFlock}
            onChange={setFilterFlockId}
          />
        </div>

        <Textinput
          label="Flock Total"
          type="text"
          placeholder={"Flock Total"}
          value={filterFlockTotal}
          onChange={(e) => setFilterFlockTotal(e.target.value)}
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
        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            disabled={printLoading || loading}
            onClick={() => {
              getAll(
                filterEggProduction,
                filterChildCategory?.value,
                filterProduct?.value,
                filterSector?.value,
                filterFlock?.value,
                filterFlockTotal,
                filterStatus,
                start,
                end,
                1,
                pagination.rows,
              );
            }}
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className={`btn-sm ${secondaryFilterButtonClass}`}
            disabled={printLoading || loading}
            onClick={handleResetFilters}
          >
            <FiRotateCw className="text-base" />
            Reset
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.farmEggProduction.print]}>
          <Button
            text={printRows ? "Close Print" : "Print"}
            icon="heroicons:printer"
            className={`btn-sm ${printRows ? closePrintButtonClass : secondaryFilterButtonClass}`}
            disabled={getLoading || printLoading}
            isLoading={printLoading}
            onClick={() => (printRows ? setPrintRows(null) : openPrint())}
          />
        </Renderer>
        <Renderer permissions={[permissions.farmEggProduction.create]}>
          <Link to="/farm-production-create">
            <Button
              text={"Add Farm Egg Production"}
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
      {pageGroups.length > 0 && (
        <section className="my-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={summaryOpen}
              aria-controls="production-summary-content"
              onClick={() => setSummaryOpen((value) => !value)}
              className="inline-flex items-center gap-2 text-sm font-semibold"
            >
              <span
                aria-hidden="true"
                className="text-lg text-amber-600 dark:text-amber-400"
              >
                {summaryOpen ? "▾" : "▸"}
              </span>
              Production Summary
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {pageGroups.length} sectors
              </span>
            </button>
            <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              This page · Total Qty:{" "}
              {money(pageGroups.reduce((sum, group) => sum + group.total, 0))}
            </span>
          </div>
          <div
            id="production-summary-content"
            hidden={!summaryOpen}
            className={
              summaryOpen
                ? "grid gap-3 lg:grid-cols-2 xl:grid-cols-3"
                : "hidden"
            }
          >
            {pageGroups.map((group, index) => (
              <article
                key={group.key}
                className={`min-w-0 overflow-hidden rounded-lg border ${["border-teal-200 bg-teal-50/50 dark:border-teal-500/25 dark:bg-teal-500/5", "border-blue-200 bg-blue-50/50 dark:border-blue-500/25 dark:bg-blue-500/5", "border-violet-200 bg-violet-50/50 dark:border-violet-500/25 dark:bg-violet-500/5"][index % 3]}`}
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 px-3 py-2.5 dark:border-slate-700/70">
                  <h4 className="!text-sm font-semibold">{group.sector}</h4>
                  <span className="shrink-0 rounded-md bg-white/70 px-2 py-0.5 text-xs font-semibold tabular-nums dark:bg-slate-800">
                    {money(group.total)}
                  </span>
                </div>
                <dl className="divide-y divide-slate-200/60 px-3 dark:divide-slate-700/60">
                  {Object.entries(group.products).map(([key, product]) => (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-4 py-2"
                    >
                      <dt className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                        {product.name}
                      </dt>
                      <dd className="shrink-0 text-sm font-semibold tabular-nums">
                        {money(product.qty)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </section>
      )}
      {printLoading ? (
        <section
          className="my-4 rounded-xl border border-slate-200 p-6 dark:border-slate-700"
          aria-label="Production print preview"
        >
          <h3 className="mb-3 !text-base font-semibold">
            Preparing Farm Egg Production Preview
          </h3>
          <WaveLoader label="Loading production print records" />
          <p role="status" className="mt-3 text-sm">
            {printProgress.total
              ? `${printProgress.loaded.toLocaleString()} of ${printProgress.total.toLocaleString()} records loaded…`
              : "Loading production records…"}
          </p>
        </section>
      ) : printRows ? (
        <Renderer permissions={[permissions.farmEggProduction.print]}>
          <Suspense
            fallback={<WaveLoader label="Preparing production print" />}
          >
            <TablePdfViewer
              onCancel={() => setPrintRows(null)}
              dataSource={{
                total: pagination.totalRecords,
                pageSize: pagination.rows,
                currentData: farmeggproductions,
                fetchPage: (page, limit) =>
                  new FarmEggProductionService().getAll(
                    ...applied,
                    page,
                    limit,
                  ),
              }}
              title="Farm Egg Production"
              filename="farm-egg-production.pdf"
              data={printRows}
              columns={[
                ...productionColumns,
                {
                  key: "status",
                  label: "Status",
                  value: (row) => row.status,
                  width: "10%",
                },
              ]}
              summarySections={[
                {
                  title: "Applied Filters",
                  inline: true,
                  fields: applied.map((value, index) => ({
                    label: [
                      "Production ID",
                      "Child Category ID",
                      "Product ID",
                      "Sector ID",
                      "Flock ID",
                      "Flock Total",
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
          title="Manage Farm Egg Production"
          loading={getLoading}
          loadingLabel="Updating farm productions"
          compactHeaderActions
          onReload={reload}
          headerActions={
            <ExportCSV data={productionExport(farmeggproductions)} />
          }
        >
          {canBulk && selectedIds.length > 0 && (
            <div className="flex flex-wrap items-end gap-3 px-3 pb-3">
              <p className="text-sm">{selectedIds.length} selected</p>
              <Select
                label="Multi Select Status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                options={[
                  { label: "Pending", value: "pending" },
                  { label: "Approved", value: "approved" },
                  { label: "Declined", value: "declined" },
                ]}
              />
              <Button
                text={loading ? "Updating…" : "Update Status"}
                className="btn-sm bg-teal-700 text-white"
                disabled={loading || !status || getLoading}
                onClick={handleMultiStatusUpdate}
              />
            </div>
          )}
          <GroupedRecordsTable
            data={farmeggproductions}
            schema={productionColumns}
            sortFields={productionSortFields}
            totalKey="qty"
            totalValue={(row) => Number(row.qty || 0)}
            formatMoney={money}
            totalLabel="Total Quantity (this page)"
            readStatus={(row) => row.status}
            statusCell={ProductionStatusCell}
            actionCell={ProductionActionCell}
            onReload={reload}
            pagination={pagination}
            onPageChange={onPageChange}
            selectedIds={selectedIds}
            onSelectionChange={canBulk ? setSelectedIds : undefined}
            rowsPerPageOptions={[10, 30, 50, 100]}
            defaultAscending={false}
            sortId="farm-productions-sort"
          />
        </TableCard>
      )}
    </div>
  );
}
