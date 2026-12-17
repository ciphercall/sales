import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Checkbox from "@/components/ui/Checkbox";
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import Select2 from "react-select";
import EffectModal from "@/components/ui/EffectModal";
import { Link } from "react-router-dom";
// New data table
import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";
// for custom styles
import customStyles from "@/components/ui/data-table-component/CustomStyles";

// Services

// specific components
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import DiscountLedgerService from "@/services/DiscountLedgerService";
import SalesOrderService from "@/services/SalesOrderService";
import DealerService from "@/services/DealerService";
import CategoryService from "@/services/CategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

const DiscountLedgerIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: "ID",
      selector: (row) => row?.id,
      sortable: true,
      width: "4.5rem",
    },
    {
      name: "Sales",
      selector: (row) => row?.sale,
      sortable: true,
    },
    {
      name: "Sale Category",
      selector: (row) => row?.saleCategory,
      sortable: true,
      wrap: true,
      width: "9rem",
    },
    {
      name: "Dealer",
      selector: (row) => row?.dealer,
      sortable: true,
    },

    {
      name: "Sale Details",
      selector: (row) => row?.saleDetails,
      sortable: true,
      wrap: true,
      width: "9.5rem",
    },

    {
      name: "Total Price",
      selector: (row) => row?.totalPrice,
      sortable: true,
      wrap: true,
      width: "8.5rem",
    },
    {
      name: "Discount Price",
      selector: (row) => row?.discountPrice,
      sortable: true,
      wrap: true,
    },
    {
      name: "Date",
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format("MMMM D, YYYY"),
      wrap: true,
    },
    {
      name: "App By",
      cell: (row) => (
        <div>
          <span className="text-green-700 dark:text-green-400">
            {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: "9rem",
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // discount ledger list
  const [ledgers, setDiscountLedgers] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [salesorders, setSalesOrders] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);

  async function getAll(
    filterSale,
    filterSaleCategory,
    filterDealer,
    filterTotalPrice,
    start,
    end,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");

      const data = await new DiscountLedgerService().getAll(
        filterSale,
        filterSaleCategory,
        filterDealer,
        filterTotalPrice,
        start,
        end,
      );
      setDiscountLedgers(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const saleData = await new SalesOrderService().getAll();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getDealList();

      const sales = saleData?.map((sale) => ({
        label: sale?.saleId,
        value: sale?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: del?.dealerCode,
        value: del?.id,
      }));

      setSalesOrders(sales);
      setSalesCategories(cates);
      setDealers(deals);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      ledgers?.map((led) => ({
        ...led,
        sale: led?.sale?.saleId,
        saleCategory: led?.saleCategory?.name,
        dealer: led?.dealer?.dealerCode,
        action: led?.id,
        saleDetails: `${led?.saleDetails?.saleId}, ${led?.saleDetails?.productId}, ${led?.saleDetails?.qty},${led?.saleDetails?.unitPrice},${led?.saleDetails?.totalPrice}, ${led?.saleDetails?.discount}`,
      })),
    [ledgers],
  );

  // Filtering state
  const [filterSale, setFilterSale] = useState(null);
  const [filterSaleCategory, setFilterSaleCategory] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterTotalPrice, setFilterTotalPrice] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  return (
    <div>
      <SearchFilterCard
        title="Search Discount Ledger"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-3"
      >
        <div className="z-10">
          <label className="form-label">Sales</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salesorders}
            value={filterSale}
            onChange={setFilterSale}
          />
        </div>
        <div className="z-10">
          <label className="form-label">Sale Category</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={salescategories}
            value={filterSaleCategory}
            onChange={setFilterSaleCategory}
          />
        </div>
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
        <Textinput
          label="Total Price"
          type="text"
          placeholder={"Total price"}
          value={filterTotalPrice}
          onChange={(e) => setFilterTotalPrice(e.target.value)}
        />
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
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterSale?.value,
                filterSaleCategory?.value,
                filterDealer?.value,
                filterTotalPrice,
                start,
                end,
              )
            }
          >
            Search
          </Button>
        </div>
      </SearchFilterCard>
      <div className="my-2 flex justify-end gap-4">
        <Renderer permissions={[permissions.discountLedger.print]}>
          <Link
            to={new QSURL("/_print/discount-ledger-print")
              .append("filterSale", filterSale?.value)
              .append("filterSaleCategory", filterSaleCategory?.value)
              .append("filterDealer", filterDealer?.value)
              .append("filterTotalPrice", filterTotalPrice)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print"}
              icon={"heroicons:printer"}
              className={`btn-sm ${secondaryFilterButtonClass}`}
              textColor="text-black"
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={ledgers} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? "solarized" : "default"}
            title="Manage Discount Ledgers"
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight="800px"
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
          />
        </Card>
      )}
    </div>
  );
};
export default DiscountLedgerIndex;
