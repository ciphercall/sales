import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import { HiOutlineNewspaper } from "react-icons/hi";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import Tooltip from "@/components/ui/Tooltip";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Loading from "@/components/Loading";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
// New data table
// import DataTable from "react-data-table-component";
import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";
//  for CSV
import ExportCSV from "@/components/ui/data-table-component/ExportCSV";

import FeedDeliveryData from "@/components/encaps/feed-deliveries/feed-delivery/FeedDeliveryData";
import FeedDeliveryDetailsTable from "@/components/encaps/feed-deliveries/feed-delivery/FeedDeliveryDetailsTable";

// Services
import DealerService from "@/services/DealerService";
import EmployeeService from "@/services/EmployeeService";

// specific components
//import DeleteFeedDeliveryDialog from '@/components/encaps/feed-deliveries/DeleteFeedDeliveryDialog';
//import UpdateFeedDeliveryStatus from '@/components/encaps/feed-deliveries/UpdateFeedDeliveryStatus';
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import { DataTable as PrimeDataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { FaEdit, FaEye } from "react-icons/fa";
// import "primereact/resources/themes/lara-light-indigo/theme.css";
// import "primereact/resources/themes/lara-dark-indigo/theme.css";
import { InputText } from "primereact/inputtext";
import { Dropdown } from "primereact/dropdown";
import useWidth from "@/hooks/useWidth";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import FeedOrderService from "@/services/FeedOrderService";
import FeedDeliveryService from "./../../services/FeedDeliveryService";

const FeedDeliveryIndex = () => {
  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);
  const navigate = useNavigate();

  const { width } = useWidth();

  const switchTheme = (theme) => {
    // Remove any existing theme
    const existingThemeLink = document.getElementById("theme-link");
    if (existingThemeLink) {
      existingThemeLink.remove();
    }

    // Create new link element for the theme
    const link = document.createElement("link");
    link.id = "theme-link";
    link.rel = "stylesheet";
    link.href = theme;
    document.head.appendChild(link); // Append new theme link to the document head
  };

  useEffect(() => {
    if (darkMode) {
      switchTheme(
        "https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-dark-indigo/theme.css",
      );
    } else {
      switchTheme(
        "https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-light-indigo/theme.css",
      );
    }
  }, [darkMode]);

  // feed delivery list
  const [fdeliveries, setFeedDeliveries] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // console.log("darkmode", darkMode);

  console.log("fdeliveries", fdeliveries);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [feedOrders, setFeedOrders] = useState([]);
  const [dealers, setDealers] = useState([]);

  //salesperson
  const [employees, setEmployees] = useState([]);

  const [details, setDetails] = useState(null); // State to store sales order details

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");

  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new FeedDeliveryService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    filterFeedOrder,
    filterDealer,
    filterChildCategory,
    filterProduct,
    filterStatus,
    start,
    end,
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");
      const data = await new FeedOrderService().getAll(
        filterFeedOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
      );
      setFeedDeliveries(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data

  async function getSupplements() {
    try {
      const fSorData = await new FeedOrderService().getFeedOrderList();
      const dealData = await new DealerService().getFeedDealList();
      const empData = await new EmployeeService().getSalesEmpList();

      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();

      const fsors = fSorData?.map((fsor) => ({
        label: `(${fsor?.feedId}) (${fsor?.dealer?.dealerCode}) ${fsor?.dealer?.tradeName}-${fsor?.dealer?.phone}-${fsor?.dealer?.zoneName} `,
        value: fsor?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const emps = empData?.map((emp) => ({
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

      setFeedOrders(fsors);
      setDealers(deals);
      setEmployees(emps);
      setProducts(pros);
      setChildCategories(chis);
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
      fdeliveries?.map((feo) => ({
        ...feo,

        feed: {
          name: `(${feo?.feed?.saleId}) (${feo?.feed?.dealerCode}) ${feo?.feed?.tradeName} ${feo?.feed?.phone} ${feo?.feed?.zoneName}`,
        },
        dealer: {
          name: `${feo?.dealer?.tradeName} (${feo?.dealer?.dealerCode})`,
        },
        employeeName: feo?.employeeName || "N/A",
        action: feo?.id,
        status: {
          id: feo?.id,
          status: feo?.status,
        },
        deliveryPersonDetails: `${
          feo?.deliveryPersonDetails?.tradeName || "Null"
        }, ${feo?.deliveryPersonDetails?.contactPerson || "Null"}, ${
          feo?.deliveryPersonDetails?.mobile || "Null"
        }`,
      })),
    [fdeliveries],
  );
  // Form state
  const [feedId, setFeedId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [deliveryPointDetails, setDeliveryPointDetails] = useState("");
  const [deliveryPersonDetails, setDeliveryPersonDetails] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [transportType, setTransportType] = useState("");
  const [roadInfo, setRoadInfo] = useState("");
  const [driverName, setDriverName] = useState("");
  const [mobile, setMobile] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [note, setNote] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Filtering state
  const [filterFeedOrder, setFilterFeedOrder] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // console.log("data", data);

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("feedId", feedId);
      payload.append("dealerId", dealerId);
      payload.append("salesPerson", salesPerson);
      payload.append("deliveryPersonDetails", deliveryPersonDetails);
      payload.append("deliveryPointDetails", deliveryPointDetails);
      payload.append("deliveryDate", deliveryDate);
      payload.append("transportType", transportType);
      payload.append("roadInfo", roadInfo);
      payload.append("driverName", driverName);
      payload.append("mobile", mobile);
      payload.append("vehicleNo", vehicleNo);
      payload.append("note", note);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new FeedDeliveryService().create(payload);

      const msg = "Feed Delivery added successfully!";
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setFeedId("");
      setDealerId("");
      setSalesPerson("");
      setDeliveryPointDetails("");
      setDeliveryPersonDetails("");
      setDeliveryDate("");
      setTransportType("");
      setRoadInfo("");
      setDriverName("");
      setMobile("");
      setVehicleNo("");
      setNote("");
      setAppBy("");
      setStatus("");
    } catch (err) {
      console.log(err);
      setError(
        err?.message || err?.response?.data?.message || "Something went wrong!",
      );
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  const rowExpansionTemplate = (data) => {
    return <FeedDeliveryDetailsTable rowData={data} />;
  };

  //Filter Childcategory to Product
  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId),
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  useEffect(() => {
    if (filterChildCategory) {
      setFilterProductId(null);
    }
  }, [filterChildCategory]);

  return (
    <div>
      <SearchFilterCard
        title="Search Feed DElivery"
        className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4"
      >
        <div className="z-10">
          <label className="form-label">Feed Order</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            options={feedOrders}
            value={filterFeedOrder}
            onChange={setFilterFeedOrder}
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
        <div></div>
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterFeedOrder?.value,
                filterDealer?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterStatus,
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
        <Renderer permissions={[permissions.feedDelivery.print]}>
          <Link
            to={new QSURL("/_print/feed-delivery-print")
              .append("filterFeedOrder", filterFeedOrder?.value)
              .append("filterDealer", filterDealer?.value)
              .append("filterChildCategory", filterChildCategory?.value)
              .append("filterProduct", filterProduct?.value)
              .append("filterStatus", filterStatus)
              .append("start", start ? dayjs(start).format("YYYY-MM-DD") : "")
              .append("end", end ? dayjs(end).format("YYYY-MM-DD") : "")
              .get()}
          >
            <Button
              text={"Print Feed Delivery"}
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
        <>
          <Card>
            <ExportCSV data={fdeliveries} />

            <div className="mt-4">
              <PrimeDataTable
                value={data}
                showGridlines
                stripedRows
                // resizableColumns
                tableStyle={{ minWidth: "50rem" }}
                paginator
                rows={25}
                className={`custom-table text-sm`}
                rowsPerPageOptions={[25, 50, 75, 100]}
                scrollable // Enable scrollable for non-frozen columns
                dataKey="id"
              >
                {/* <Column frozen expander style={{ width: "2em" }} /> */}
                {/* Frozen Columns */}
                <Column
                  header="FD"
                  footer="FD"
                  body={rowExpansionTemplate}
                  frozen={width > 768}
                />
                <Column
                  field="id"
                  header="ID"
                  sortable
                  className="min-w-16 border border-gray-300"
                  frozen={width > 768} // Mark the column as frozen
                  footer="ID"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="feed.name"
                  header="Feed Order"
                  sortable
                  className="min-w-40 border border-gray-300"
                  frozen={width > 768}
                  footer="Feed Order"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="dealer.name"
                  header="Dealer"
                  sortable
                  className="mx-auto min-w-40 border border-gray-300 text-center"
                  footer="Dealer"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="employeeName"
                  header="Sales Person"
                  sortable
                  className="min-w-40 border border-gray-300"
                  footer="Sales Person"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="deliveryDate"
                  header="Delivery Date"
                  sortable
                  className="min-w-40 border border-gray-300"
                  body={(rowData) =>
                    dayjs(rowData?.deliveryDate).format("MMMM D, YYYY")
                  }
                  footer="Delivery Date"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="deliveryPointDetails"
                  header="Delivery Point"
                  sortable
                  className="min-w-40 border border-gray-300"
                  footer="Delivery Point"
                  footerClassName="border-0 text-center"
                />
                <Column
                  field="deliveryPersonDetails"
                  header="Delivery Person Info"
                  sortable
                  className="min-w-40 border border-gray-300"
                  footer="Delivery Person Info"
                  footerClassName="border-0 text-center"
                />
                <Column
                  header="Type & Info"
                  sortable
                  className="min-w-40 border border-gray-300"
                  body={(rowData) => (
                    <div>
                      <span>Transport: {rowData?.transportType || "N/A"}</span>
                      <br />
                      <span>Road: {rowData?.roadInfo || "N/A"}</span>
                      <br />
                      <span>Vehicle: {rowData?.vehicleNo || "N/A"}</span>
                    </div>
                  )}
                  footer="Type & Info"
                  footerClassName="border-0 text-center"
                />
                <Column
                  header="Driver Info"
                  sortable
                  className="min-w-40 border border-gray-300"
                  body={(rowData) => (
                    <div>
                      <span>Name: {rowData?.driverName || "N/A"}</span>
                      <br />
                      <span>Mobile: {rowData?.mobile || "N/A"}</span>
                    </div>
                  )}
                  footer="Driver Info"
                  footerClassName="border-0 text-center"
                />

                <Column
                  field="note"
                  header="Note"
                  sortable
                  className="min-w-40 border border-gray-300"
                  footer="Note"
                  footerClassName="border-0 text-center"
                />

                <Column
                  header="Auth By"
                  className="min-w-40 border border-gray-300"
                  body={(rowData) => (
                    <div>
                      <span className="text-green-700 dark:text-green-400">
                        A: {rowData?.appBy}
                      </span>
                    </div>
                  )}
                  footer="Auth By"
                  footerClassName="border-0 text-center"
                />
                <Column
                  header="Status"
                  className="min-w-32 border border-gray-300"
                  body={(rowData) => (
                    <span
                      className={`font-bold capitalize ${
                        rowData?.status?.status === "approved"
                          ? "text-green-600"
                          : rowData?.status?.status === "pending"
                            ? "text-orange-500"
                            : "text-red-600"
                      }`}
                    >
                      {rowData?.status?.status}
                    </span>
                  )}
                  footer="Status"
                  footerClassName="border-0 text-center"
                />

                <Column
                  // field="feedOrder"
                  header="Action"
                  className="min-w-40"
                  footer="Action"
                  footerClassName="border-0 text-center"
                  body={(row) => (
                    <div className="flex justify-center space-x-2 rtl:space-x-reverse">
                      <Renderer permissions={[permissions.feedDelivery.update]}>
                        <Link to={`/update-feed-delivery/${row?.action}`}>
                          <Tooltip
                            content="Update"
                            placement="top"
                            arrow
                            animation="shift-away"
                            theme="warning"
                          >
                            <button
                              type="button"
                              className={`action-btn bg-warning-600 p-0.5`}
                            >
                              <FaEdit size={14} color="white" />
                            </button>
                          </Tooltip>
                        </Link>
                      </Renderer>
                    </div>
                  )}
                />
              </PrimeDataTable>
            </div>
          </Card>
        </>
      )}
    </div>
  );
};
export default FeedDeliveryIndex;
