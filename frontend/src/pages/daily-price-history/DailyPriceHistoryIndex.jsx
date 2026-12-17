import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  closePrintButtonClass,
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import WaveLoader from "@/components/ui/WaveLoader";
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from "react";
import Button from "@/components/ui/Button";
import ReactSelect from "@/components/ui/LayeredSelect";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { FiRotateCw } from "react-icons/fi";
import dayjs from "dayjs";
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import DailyPriceHistoryService from "@/services/DailyPriceHistoryService";
import { TableCard } from "@/components/table";
import GroupedRecordsTable from "@/components/table/GroupedRecordsTable";
import { dateValue } from "@/pages/daily-price/priceColumns";
import { historyColumns, historySortFields } from "./historyColumns";
import HistoryView from "./HistoryView";
const TablePdfViewer = lazy(() => import("@/components/ui/TablePdfViewer"));
export default function DailyPriceHistoryIndex() {
  const [dailypricehistories, setDailyPriceHistories] = useState([]);
  const [getLoading, setGetLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs().format("YYYY-MM-DD"));
  const [applied, setApplied] = useState([
    "",
    "",
    "",
    dayjs().format("YYYY-MM-DD"),
  ]);
  const [printPreview, setPrintPreview] = useState(false);
  const sequence = useRef(0);
  const filteredProducts = useMemo(
    () =>
      filterChildCategory
        ? products.filter(
            (product) =>
              String(product.childCateId) === String(filterChildCategory.value),
          )
        : products,
    [products, filterChildCategory],
  );
  async function getAll(child = "", product = "", from = "", to = "") {
    const request = ++sequence.current;
    setGetLoading(true);
    const args = [child, product, dateValue(from), dateValue(to)];
    try {
      const rows = await new DailyPriceHistoryService().getAll(...args);
      if (request !== sequence.current) return;
      setDailyPriceHistories(rows);
      setApplied(args);
      setPrintPreview(false);
    } catch (error) {
      if (request === sequence.current)
        toast.error(
          error?.response?.data?.message ||
            "Could not load daily price history.",
        );
    } finally {
      if (request === sequence.current) setGetLoading(false);
    }
  }
  async function getSupplements() {
    try {
      const [pros, children] = await Promise.all([
        new ProductService().getChildCateProApproveList(),
        new ChildCategoryService().getChildActiveList(),
      ]);
      setProducts(
        (pros || []).map((product) => ({
          label: product.productName,
          value: product.id,
          childCateId: product.childCategoryId,
        })),
      );
      setChildCategories(
        (children || []).map((child) => ({
          label: `${child.childCategoryName}-(${child.subCategoryName})`,
          value: child.id,
        })),
      );
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not load filter options.",
      );
    }
  }
  useEffect(() => {
    getAll(...applied);
    getSupplements();
    return () => {
      sequence.current++;
    };
  }, []);
  const reload = () => getAll(...applied);
  const handleResetFilters = () => {
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setStart(null);
    const today = dayjs().format("YYYY-MM-DD");
    setEnd(today);
    getAll("", "", "", today);
  };
  return (
    <div>
      <SearchFilterCard
        title="Search Daily Price History"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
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
        <div className="">
          <label className="form-label">Start date</label>
          <Flatpickr
            value={start}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className="">
          <label className="form-label">End date</label>
          <Flatpickr
            value={end}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>

        <div className="mt-2 flex flex-wrap items-end gap-2">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterChildCategory?.value,
                filterProduct?.value,
                start,
                end,
              )
            }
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
        <div className="mt-2 flex items-end justify-end gap-3 md:col-span-3">
          <Renderer permissions={[permissions.dailyPriceHistory.print]}>
            <Button
              text={printPreview ? "Close Print" : "Print Price History"}
              icon="heroicons:printer"
              className={`btn-sm ${printPreview ? closePrintButtonClass : secondaryFilterButtonClass}`}
              disabled={getLoading}
              onClick={() => setPrintPreview((value) => !value)}
            />
          </Renderer>
        </div>
      </SearchFilterCard>

      {printPreview ? (
        <Renderer permissions={[permissions.dailyPriceHistory.print]}>
          <Suspense
            fallback={
              <div className="flex justify-center p-4">
                <WaveLoader label="Loading print preview" />
              </div>
            }
          >
            <TablePdfViewer
              title="Daily Price History"
              filename="daily-price-history.pdf"
              data={dailypricehistories}
              columns={historyColumns}
              summarySections={[
                {
                  title: "Report",
                  inline: true,
                  fields: [
                    { label: "Records", value: dailypricehistories.length },
                    {
                      label: "Child Category",
                      value:
                        childCategories.find(
                          (item) => String(item.value) === String(applied[0]),
                        )?.label || "All",
                    },
                    {
                      label: "Product",
                      value:
                        products.find(
                          (item) => String(item.value) === String(applied[1]),
                        )?.label || "All",
                    },
                    { label: "Start Date", value: applied[2] || "All" },
                    { label: "End Date", value: applied[3] || "All" },
                  ],
                },
              ]}
            />
          </Suspense>
        </Renderer>
      ) : (
        <TableCard
          loading={getLoading}
          title="Daily Price History"
          compactHeaderActions
          onReload={reload}
          headerActions={<ExportCSV data={dailypricehistories} />}
        >
          <GroupedRecordsTable
            key={JSON.stringify(applied)}
            data={dailypricehistories}
            schema={historyColumns}
            sortFields={historySortFields}
            showStatus={false}
            actionCell={HistoryView}
            renderFooter={() => null}
            emptyMessage="No daily price history found."
            sortId="price-history-sort"
          />
        </TableCard>
      )}
    </div>
  );
}
