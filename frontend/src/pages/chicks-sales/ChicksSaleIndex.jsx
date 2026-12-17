import SearchFilterCard from "@/components/filters/SearchFilterCard";
import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
// General imports
import React, { useState, useMemo, useEffect } from "react";
import { HiOutlineNewspaper } from "react-icons/hi";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";

import { useSelector } from "react-redux";
// For custom dark theme
import initTheme from "@/components/ui/data-table-component/CustomTheme";

import ChicksOrderDetailsTable from "@/components/encaps/chicks-orders/chicks-order/ChicksOrderDetailsTable";
import { FiRotateCw } from "react-icons/fi";

// Services
import DealerService from "@/services/DealerService";
import SectorService from "@/services/SectorService";
import { sectorLabel, toSectorCode } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import DealerClosingBalanceService from "@/services/DealerClosingBalanceService";

// payment statements
const paymentStatements = new DealerClosingBalanceService();

// specific components
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import dayjs from "dayjs";
import QSURL from "@/services/QSURL";
import useWidth from "@/hooks/useWidth";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import ChicksSaleService from "@/services/ChicksSaleService";
import ChicksBookingService from "@/services/ChicksBookingService";
import RouteService from "@/services/RouteService";
import ChicksSalesDataTable from "@/pages/chicks-sales/ChicksSalesDataTable.jsx";

// cells
import {
  AddButton,
  CloseButton,
  PrintButton,
} from "@/components/ui/UiButton.jsx";
import ChicksOrderPrint from "@/pages/chicks-sales/ChicksOrderPrint.jsx";
import { PDFViewer } from "@react-pdf/renderer";
import TailwindPagination from "@/components/others/TailwindPagination.jsx";

//filter dropdown issue
const selectMenuProps = {
  menuPortalTarget: typeof document !== "undefined" ? document.body : null,
  menuPosition: "fixed",
  styles: {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({ ...base, zIndex: 9999 }),
  },
};
const ChicksSaleIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 100, // Number of rows per page
    page: 0, // Page number (0-based)
    totalRecords: 0, // Total number of records
  });

  console.log(pagination);

  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);
  const navigate = useNavigate();

  const { width } = useWidth();

  const handleNavigateOrderInvoice = (row) => {
    if (row?.status?.status !== "approved") {
      toast.error("Order must be approved before generating an invoice!");
      return;
    }

    localStorage.setItem("chicksOrder", JSON.stringify(row));
    navigate(`/chicks-order-invoice?id=${row?.id}`);
  };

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

  // Chicks order list
  const [chickssales, setChicksSales] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  const [details, setDetails] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);

  //filtering
  const [chicksbookings, setChicksBookings] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  //salesperson
  const [employees, setEmployees] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [routs, setRouts] = useState([]);
  const [routeId, setRouteId] = useState("");
  const [selectedRoutes, setSelectedRoutes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  // Async function to fetch sales order details
  async function getOne(id) {
    try {
      const data = await new ChicksSaleService().getOne(id);
      setDetails(data); // Store fetched data in state
    } catch (err) {
      console.log(err); // Handle any errors
    }
  }

  async function getAll(
    chicksId,
    filterDealer,
    filterBooking,
    filterSalesPoint,
    filterSalesPerson,
    filterChildCategory,
    filterProduct,
    filterRouteIds,
    filterStatus,
    start,
    end,
    page = 1,
    limit = 100,
    batchGroup = filterBatchGroup?.value || "",
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format("YYYY-MM-DD") : "";
      end = dayjs(end).format("YYYY-MM-DD");

      // 1️⃣ Fetch main chicks sales data
      const response = await new ChicksSaleService().getAll(
        chicksId,
        filterDealer,
        filterBooking,
        filterSalesPoint,
        filterSalesPerson,
        filterChildCategory,
        filterProduct,
        filterRouteIds,
        filterStatus,
        start,
        end,
        page,
        limit,
        batchGroup,
      );

      const mergedSales = response?.mergedData || [];

      // 2️⃣ Extract unique dealer IDs
      const dealerIds = [
        ...new Set(mergedSales.map((item) => item?.dealer?.id).filter(Boolean)),
      ];

      // 3️⃣ Fetch dealer payment statements (bulk)
      let paymentData = {};
      try {
        if (dealerIds.length > 0) {
          paymentData =
            await paymentStatements.getDealerPaymentStatementsBulk(dealerIds);
        }
      } catch (err) {
        console.error("Failed to fetch dealer payment statements:", err);
      }

      // 4️⃣ Merge dealer payment statements with sales
      const enrichedSales = mergedSales.map((sale) => ({
        ...sale,
        paymentStatements: paymentData?.[sale?.dealer?.id] || [],
      }));

      // 5️⃣ Update state with merged data
      setChicksSales(enrichedSales);
      setPagination((prev) => ({
        ...prev,
        totalRecords: response?.total || 0,
        first: (page - 1) * limit,
        rows: limit,
        page: page - 1,
      }));
    } catch (err) {
      console.error("Error fetching chicks sales:", err);
    } finally {
      setGetLoading(false);
    }
  }

  const onPageChange = (event) => {
    // Calculate page number for backend (1-based)
    const backendPage = Math.floor(event.first / event.rows) + 1;

    setPagination({
      ...event,
      first: event.first,
      rows: event.rows,
      page: backendPage - 1, // Store 0-based page for UI
    });
    const routeIdArray = (selectedRoutes || []).map((r) => r.value);
    // Fetch data for the new page (using 1-based page number)
    getAll(
      chicksId,
      filterDealer?.value,
      filterBooking?.value,
      filterSalesPoint?.value,
      filterSalesPerson?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      routeIdArray,
      filterStatus,
      start,
      end,
      backendPage, // Pass 1-based page to API
      event.rows,
    );
  };
  // Helper data

  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const cBookData = await new ChicksBookingService().getChicksBookList();
      const secData = await new SectorService().getSectorTypeFilterList();
      const empData = await new EmployeeService().withoutProductionFarm();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      const proData = await new ProductService().getChildCateProApproveList();
      const rdData = await new RouteService().getRouteActiveList();

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const fbooks = cBookData?.map((fbok) => ({
        label: `(${fbok?.cBookingId}) (${fbok?.dealer?.dealerCode}) ${fbok?.dealer?.tradeName}-${fbok?.dealer?.zoneName} `,
        value: fbok?.id,
        secId: fbok?.bookingPoint?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      //
      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.id,
        //value: emp?.employeeId,
      }));

      // const emps = empData?.map((emp) => ({
      //   label: `${emp?.employeeName}`,
      //   value: emp?.id,
      //   //value: emp?.employeeId,
      // }));

      const chis = chiData?.map((chi) => ({
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const rds = rdData?.map((rou) => ({
        label: rou?.name,
        value: rou?.id,
      }));

      setDealers(deals);
      setChicksBookings(fbooks);
      setSectors(secs);
      setEmployees(emps);
      setChildCategories(chis);
      setProducts(pros);
      setRouts(rds);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    const routeIdArray = (selectedRoutes || []).map((r) => r.value);
    getAll(
      chicksId,
      filterDealer?.value,
      filterBooking?.value,
      filterSalesPoint?.value,
      filterSalesPerson?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      routeIdArray,
      filterStatus,
      start,
      end,
      1, // Start with page 1 (1-based)
      100,
    );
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
      chickssales?.map((cho) => ({
        ...cho,
        booking: {
          name: `${cho?.booking?.cBookingId || "-"} `,
        },
        saleCategory: cho?.saleCategory?.name,
        dealer: {
          name: `${cho?.dealer?.tradeName} (${cho?.dealer?.dealerCode})`,
          phone: `${cho?.dealer?.phone}`,
        },
        sector: sectorLabel(cho?.sector),

        sectorCode: toSectorCode(cho?.sector),
        description: cho?.sector?.description,
        employee: {
          name: `${cho?.employee?.employeeName || "-"}`,
        },
        commission: cho?.commission?.commissionNo,
        cZone: cho?.cZone?.zoneName,
        action: cho?.id,
        status: {
          id: cho?.id,
          status: cho?.status,
        },
        routeNames:
          Array.isArray(cho?.routes) && cho.routes.length
            ? cho.routes
                .map((r) => r?.name)
                .filter(Boolean)
                .join(", ")
            : "-",
        othersCost: {
          display: `${cho?.othersCost?.othersName || ""} ${
            cho?.othersCost?.othersMoney || ""
          }`,
          original: cho?.othersCost || { othersName: "", othersMoney: 0 },
        },
      })),
    [chickssales],
  );

  // total saleQty & sale count
  const saleSummary = useMemo(() => {
    let totalSaleQty = 0;

    (chickssales || []).forEach((row) => {
      (row?.chicks_details || []).forEach((d) => {
        totalSaleQty += Number(d?.saleQty || 0);
      });
    });

    return {
      totalSaleQty,
      saleCount: (chickssales || []).length,
    };
  }, [chickssales]);

  // Filtering state
  const [chicksId, setChicksId] = useState("");
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterBooking, setFilterBooking] = useState(null);
  const [filterSalesPoint, setFilterSalesPoint] = useState(null);
  const [filterSalesPerson, setFilterSalesPerson] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("");
  const [batchGroups, setBatchGroups] = useState([]);
  const [filterBatchGroup, setFilterBatchGroup] = useState(null);
  const [batchGroupsLoading, setBatchGroupsLoading] = useState(true);
  useEffect(() => {
    let active = true;
    new ChicksSaleService()
      .getChicksBatchGroupList()
      .then((data) => {
        if (!active) return;
        setBatchGroups(
          (Array.isArray(data) ? data : [])
            .map((item) => {
              const value =
                typeof item === "object" && item !== null
                  ? (item.batchGroup ??
                    item.batch_group ??
                    item.value ??
                    item.id)
                  : item;
              const label =
                typeof item === "object" && item !== null
                  ? (item.batchGroup ??
                    item.batch_group ??
                    item.label ??
                    item.name ??
                    value)
                  : item;
              return { value, label: String(label ?? "") };
            })
            .filter((item) => item.value != null && item.value !== ""),
        );
      })
      .catch(() => {
        if (active)
          toast.error(
            "Could not load batch groups. Please refresh and try again.",
          );
      })
      .finally(() => {
        if (active) setBatchGroupsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [print, setPrint] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const chicksInvoiceBodyTemplate = (order) => {
    return (
      <div className="flex items-center justify-center gap-2">
        <Renderer permissions={[permissions.chicksSale.invoiceChallanChicks]}>
          <button
            onClick={() => handleNavigateOrderInvoice(order)}
            className="btn-sm rounded bg-success-600 px-1 py-1 text-white"
          >
            <HiOutlineNewspaper size={16} />
          </button>
        </Renderer>

        <ChicksOrderDetailsTable rowData={order} />
      </div>
    );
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

  const handleResetFilters = () => {
    // Clear all filter states
    setChicksId("");
    setFilterDealer(null);
    setFilterBooking(null);
    setFilterSalesPoint(null);
    setFilterSalesPerson(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setSelectedRoutes([]);
    setFilterStatus("");
    setFilterBatchGroup(null);
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });
  };

  console.log("chickssales", chickssales);

  return (
    <>
      <div>
        <SearchFilterCard
          title="Search Chicks Order"
          className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-6"
        >
          <Textinput
            label="Chicks Id"
            type="text"
            placeholder={"Chicks Id"}
            value={chicksId}
            onChange={(e) => setChicksId(e.target.value)}
          />
          <div className="z-20">
            <label className="form-label">Dealer</label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={dealers}
              value={filterDealer}
              onChange={setFilterDealer}
              {...selectMenuProps}
            />
          </div>
          <div className="">
            <label className="form-label">Booking</label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={chicksbookings}
              value={filterBooking}
              onChange={setFilterBooking}
              {...selectMenuProps}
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
              {...selectMenuProps}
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
              {...selectMenuProps}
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
              {...selectMenuProps}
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
              {...selectMenuProps}
            />
          </div>
          <div className="z-10">
            <label className="form-label">Routes</label>
            <ReactSelect
              className="react-select"
              classNamePrefix="select"
              options={routs} // [{label, value}]
              value={selectedRoutes} // multi selected
              isMulti
              onChange={setSelectedRoutes}
              placeholder="Select routes"
              {...selectMenuProps}
            />
          </div>

          <div className="z-10">
            <label className="form-label" htmlFor="chicks-batch-group">
              Batch Group
            </label>
            <ReactSelect
              inputId="chicks-batch-group"
              className="react-select"
              classNamePrefix="select"
              options={batchGroups}
              value={filterBatchGroup}
              onChange={setFilterBatchGroup}
              isClearable
              isLoading={batchGroupsLoading}
              placeholder="All batch groups"
              {...selectMenuProps}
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
              placeholder="YYYY-MM-DD"
              options={{
                dateFormat: "Y-m-d",
              }}
              className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
              onChange={(date) => setStart(date)}
            />
          </div>
          <div className="">
            <label className="form-label">End date</label>
            <Flatpickr
              value={end}
              placeholder="YYYY-MM-DD"
              options={{
                dateFormat: "Y-m-d",
              }}
              className="flatpickr-input w-full rounded border border-gray-600 bg-transparent px-2 py-1.5 hover:border-gray-400"
              onChange={(date) => setEnd(date)}
            />
          </div>
          <div className="flex items-center justify-start gap-2 self-end py-2">
            <label htmlFor="chicks-not-less-than" className="form-label !mb-0 !w-auto shrink-0 whitespace-nowrap">Not less than</label>
            <div className="flex items-center">
              <label className="relative inline-flex cursor-pointer items-center">
                <input id="chicks-not-less-than" type="checkbox" className="peer sr-only" />
                {/* Switch track */}
                <div className="h-6 w-11 rounded-full bg-gray-300 transition-colors duration-300 peer-checked:bg-blue-600 dark:bg-gray-600 dark:peer-checked:bg-blue-500"></div>
                {/* Switch thumb */}
                <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-300 peer-checked:translate-x-5 dark:bg-gray-200"></div>
              </label>
            </div>
          </div>
          <div className="col-span-full flex flex-wrap items-end justify-between gap-4 border-t border-emerald-500/20 pt-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  className={`btn-sm ${searchButtonClass}`}
                  isLoading={getLoading}
                  disabled={getLoading}
                  onClick={() => {
                    // Reset to first page when searching
                    setPagination((prev) => ({
                      ...prev,
                      first: 0,
                      page: 0,
                    }));
                    const routeIdArray = (selectedRoutes || []).map(
                      (r) => r.value,
                    ); // [1,2,...]
                    getAll(
                      chicksId,
                      filterDealer?.value,
                      filterBooking?.value,
                      filterSalesPoint?.value,
                      filterSalesPerson?.value,
                      filterChildCategory?.value,
                      filterProduct?.value,
                      routeIdArray,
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
            </div>
            {/*  buttons  */}
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <Renderer permissions={[permissions.chicksSale.print]}>
                <Link
                  to={(selectedRoutes || [])
                    .reduce(
                      (q, r) => q.append("routeIds[]", r.value),
                      new QSURL("/_print/chicks-sale-print")
                        .append("chicksId", chicksId)
                        .append("filterDealer", filterDealer?.value)
                        .append("filterBooking", filterBooking?.value)
                        .append("filterSalesPoint", filterSalesPoint?.value)
                        .append("filterSalesPerson", filterSalesPerson?.value)
                        .append(
                          "filterChildCategory",
                          filterChildCategory?.value,
                        )
                        .append("filterProduct", filterProduct?.value)
                        .append("batchGroup", filterBatchGroup?.value)
                        .append("filterStatus", filterStatus)
                        .append(
                          "start",
                          start ? dayjs(start).format("YYYY-MM-DD") : "",
                        )
                        .append(
                          "end",
                          end ? dayjs(end).format("YYYY-MM-DD") : "",
                        ),
                    )
                    .get()}
                >
                  <Button
                    text={"Print Chicks Order"}
                    icon={"heroicons:printer"}
                    className={`btn-sm ${secondaryFilterButtonClass}`}
                    textColor="text-black"
                  />
                </Link>
              </Renderer>

              {print ? (
                <CloseButton
                  onClick={() => setPrint(!print)}
                  title="Close Print"
                />
              ) : (
                <PrintButton
                  onClick={() => setPrint(!print)}
                  title="Print Chicks Order"
                />
              )}

              <Renderer permissions={[permissions.chicksSale.create]}>
                <AddButton
                  to="/chicks-sale-create"
                  title="Add Chicks Order"
                  btnClassName="btn-sm bg-primary-500"
                  titleClassName="text-white"
                  iconClassName="text-white"
                />
              </Renderer>
            </div>
          </div>
        </SearchFilterCard>
      </div>

      {!print ? (
        <>
          <ChicksSalesDataTable
            saleSummary={saleSummary}
            selectedItems={selectedItems}
            setSelectedItems={setSelectedItems}
            initialData={chickssales}
            isLoading={getLoading}
            setIsLoading={setGetLoading}
            loadDeliveries={getAll}
            tableHeadTop={[
              { label: "Status", span: 1 },
              { label: "Sector & Date", span: 1 },
              { label: "Distributor", span: 1 },
              { label: "Amount", span: 1 },
              { label: "P.Sta", span: 0.5 },
              { label: "Cost", span: 1 },
              { label: "s.Person", span: 1 },
              { label: "Road", span: 1 },
              { label: "Note", span: 1 },
              { label: "Auth By", span: 1 },
            ]}
            status={["Approved", "Declined", "cancelled"]}
          />

          {/* Pagination */}
          <TailwindPagination
            pagination={pagination}
            loadDeliveries={(newPage, newRows) => {
              const routeIdArray = (selectedRoutes || []).map((r) => r.value);

              // Fetch data from API
              getAll(
                chicksId,
                filterDealer?.value,
                filterBooking?.value,
                filterSalesPoint?.value,
                filterSalesPerson?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                routeIdArray,
                filterStatus,
                start,
                end,
                newPage, // backend expects 1-based
                newRows,
              );

              // Update pagination state
              setPagination((prev) => ({
                ...prev,
                rows: Number(newRows),
                page: newPage - 1, // store 0-based in state
                first: (newPage - 1) * newRows,
              }));
            }}
          />
        </>
      ) : (
        <PDFViewer
          fileName="Challan-Group.pdf"
          width="100%"
          height="800px"
          showToolbar={true}
          style={{ width: "100%", height: "800px", backgroundColor: "#2e2e2e" }} // dim grey workspace
        >
          <ChicksOrderPrint data={chickssales || []} />
        </PDFViewer>
      )}
    </>
  );
};
export default ChicksSaleIndex;
