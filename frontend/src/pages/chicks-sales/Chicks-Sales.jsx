import React, { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "react-toastify";
import SalesBooking from "@//components/chicksSalesComponents/SalesBooking";
import CreateOrder from "@//components/chicksSalesComponents/CreateOrder";
import RoadDetails from "@//components/chicksSalesComponents/RoadDetails.jsx";
import BookingDetails from "@//components/chicksSalesComponents/BookingDetails.jsx";
import Category from "@//components/chicksSalesComponents/Category.jsx";
import StockDetails from "@//components/chicksSalesComponents/StockDetails.jsx";
import ProductSales from "@//components/chicksSalesComponents/ProductSales.jsx";
import SidePanelSalesInfo from "@/components/chicksSalesComponents/SidePanelSalesInfo.jsx";
import SidePanelAllStockInfo from "@/components/chicksSalesComponents/SidePanelAllStockInfo.jsx";
import Button from "@/components/ui/Button";
import { Link } from "react-router-dom";
import dayjs from "dayjs";

// Services
import DealerService from "@/services/DealerService.js";
import ChicksStockService from "@/services/ChicksStockService.js";
import EmployeeService from "@/services/EmployeeService.js";
import ChicksZoneService from "@/services/ChicksZoneService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import UnitService from "@/services/UnitService.js";
import ChicksPriceService from "@/services/ChicksPriceService.js";
import ChicksSalesService from "@/services/ChicksSaleService.js";
import RouteService from "@/services/RouteService";
// Redux...Auto Sidebar Collapsed
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";

// All validations imports
import {
  validateSalesBooking,
  validateCreateOrder,
  validateProductSales,
  validateSalesCheckout,
  validateDelivery,
} from "@/components/chicksSalesComponents/SalesValidationAndPayload.js";
import Loading from "@/components/Loading.jsx";

// Service instances
const dealerService = new DealerService();
const chicksStockService = new ChicksStockService();
const employeeService = new EmployeeService();
const chicksZoneService = new ChicksZoneService();
const sectorService = new SectorService();
const unitService = new UnitService();
const chicksPriceService = new ChicksPriceService();
const chicksSalesService = new ChicksSalesService();
const routeService = new RouteService();

export default function ChickSalesPage() {
  // Auto Sidebar Collapsed
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // All state declarations
  const [dealers, setDealers] = useState([]);
  const [chicksStocks, setChicksStocks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [chicksZones, setChicksZones] = useState([]);
  const [salesPoints, setSalesPoints] = useState([]);
  const [units, setUnits] = useState([]);
  const [cPrices, setCPrices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [user] = useState({}); // Assuming you have user data
  const [bookingPerson, setBookingPerson] = useState(null);
  const [routes, setRoutes] = useState([]);
  const [allEdit, setAllEdit] = useState(null);
  const [dealerBalance, setDealerBalance] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [remainingProducts, setRemainingProducts] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false); // Add this flag
  const [reloadData, setReloadData] = useState(false);

  // Add ref to track if data is being loaded
  const isLoadingRef = useRef(false);

  // currently selected data
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState([]);
  const [addProducts, setAddProducts] = useState([]);
  const [dealerConfirm, setDealerConfirm] = useState(false);
  const [selectedZone, setSelectedZone] = useState(null);
  const [zoneConfirm, setZoneConfirm] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] = useState(null);
  const [singleDelivery, setSingleDelivery] = useState(false);
  const [multipleDelivery, setMultipleDelivery] = useState(false);
  const [productSelect, setProductSelect] = useState([]);

  // -------------------------------------All form data--------------------------------------------
  const [bookingFormData, setBookingFormData] = useState({
    salesPoint: "",
    salesPerson: "",
    bookingId: "",
  });

  console.log("bookingFormData", bookingFormData);

  const [orderFormData, setOrderFormData] = useState({
    dealerId: "",
    salesType: "",
    paymentType: "",
    // invoiceDate: "",
    // dueDate: "",
    invoiceDate: dayjs().format("YYYY-MM-DD"),
    dueDate: dayjs().format("YYYY-MM-DD"),
    zoneId: "",
    isAuthorized: false,
    priceOwnerId: "",
    notes: "",
    hNotes: "",
  });

  const [checkoutData, setCheckoutData] = useState({
    total: "",
    vat: "",
    discountType: "percentage",
    discount: "",
    fixedDiscount: "",
    grossTotal: "",
    transportCost: "",
    otherCost: "",
  });

  const [deliveryData, setDeliveryData] = useState({
    contactName: "",
    contactNumber: "",
    contactEmail: "",
    routeId: "",
    contactAddress: "",
    remainingProducts: [],
  });

  const [subDeliveries, setSubDeliveries] = useState([]);

  //--------------------------------------All error Validations--------------------------------------------
  const [validationErrors, setValidationErrors] = useState({});
  const [OrderValidationErrors, setOrderValidationErrors] = useState({});
  const [addProductsValidationErrors, setAddProductsValidationErrors] =
    useState({});
  const [checkOutValidationErrors, setCheckOutValidationErrors] = useState({});
  const [deliveryValidationErrors, setDeliveryValidationErrors] = useState({});
  const [todayOrderConform, setTodayOrderConform] = useState(false);

  // --------------------------------------set remaining stock--------------------------------------------
  useEffect(() => {
    const deliveredMap = {};
    subDeliveries.forEach((delivery) => {
      delivery.products.forEach((product) => {
        const key = `${product.productId}-${product.batchNo}`;
        deliveredMap[key] = (deliveredMap[key] || 0) + product.quantity;
      });
    });

    const updatedStock = addProducts.map((product) => {
      const key = `${product.productId}-${product.batchNo}`;
      const deliveredQty = deliveredMap[key] || 0;
      const remainingQty = product.quantity - deliveredQty;

      return {
        productId: product.productId,
        productname: product.productname,
        batchNo: product.batchNo,
        remainingQty,
      };
    });

    setRemainingProducts(updatedStock);
  }, [subDeliveries, addProducts, allEdit]);

  // --------- Filter subDeliveries to remove products with delivered quantity > available quantity-------------------
  useEffect(() => {
    // Build a map of product quantities from addProducts
    const productQtyMap = {};
    addProducts.forEach((product) => {
      const key = `${product.productId}-${product.batchNo}`;
      productQtyMap[key] = product.quantity;
    });

    // Filter subDeliveries to remove products with delivered quantity > available quantity
    const filteredSubDeliveries = subDeliveries.map((delivery) => {
      const filteredProducts = delivery.products.filter((product) => {
        const key = `${product.productId}-${product.batchNo}`;
        return product.quantity <= (productQtyMap[key] || 0);
      });
      return { ...delivery, products: filteredProducts };
    });

    // Only update if changed to avoid infinite loop
    const isChanged =
      JSON.stringify(subDeliveries) !== JSON.stringify(filteredSubDeliveries);
    if (isChanged) {
      setSubDeliveries(filteredSubDeliveries);
    }
  }, [addProducts]);

  // ----------------------------------Fetch all required data--------------------------------------------
  const loadAllData = useCallback(
    async (force = false) => {
      // Prevent multiple calls unless force reload
      if ((!force && dataLoaded) || isLoadingRef.current) {
        return;
      }

      isLoadingRef.current = true;
      if (!force) setLoading(true); // only block UI on first load
      try {
        console.log("Loading data...");

        // Fetch all required data in parallel
        const [
          dealData,
          secData,
          uniData,
          empData,
          cZoneData,
          cpData,
          routeData,
          stocksData,
        ] = await Promise.all([
          dealerService.getFeedDealList(),
          sectorService.getSectorTypeFilterList(),
          unitService.getAll(),
          employeeService.withoutProductionFarm(),
          chicksZoneService.getAll(),
          chicksPriceService.getAll(),
          routeService.getRouteActiveList(),
          chicksStockService.getAll(),
        ]);

        console.log("Data loaded:", {
          dealers: dealData?.length,
          sectors: secData?.length,
          units: uniData?.length,
          employees: empData?.length,
          zones: cZoneData?.length,
          prices: cpData?.data?.length,
          routes: routeData?.length,
          stocks: stocksData?.length,
        });

        // Transform data
        const deals =
          dealData?.map((del) => ({
            label: `${del?.tradeName}(${del?.dealerCode})-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
            value: del?.id,
            originalData: del,
          })) || [];

        const secs =
          secData?.map((sec) => ({
            label: sectorLabel(sec),
            value: sec?.id,
            feedDepotCost: sec?.feedDepotCost || 0,
          })) || [];

        const unis =
          uniData?.map((uni) => ({
            label: uni?.name,
            value: uni?.id,
          })) || [];

        const filteredEmp = empData?.filter(
          (emp) => emp?.departmentName === "Sales & Marketing",
        );

        const emps =
          filteredEmp?.map((emp) => ({
            label: `${emp?.employeeName}`,
            value: emp?.id,
          })) || [];

        const cprs =
          cpData?.data?.map((cpi) => ({
            label: cpi?.note,
            value: cpi?.id,
            price: cpi?.price,
            ...cpi,
          })) || [];

        const czns =
          cZoneData?.map((czn) => ({
            label: czn?.zoneName,
            value: czn?.id,
          })) || [];

        // Safe route transformation
        let routes = [];
        if (Array.isArray(routeData)) {
          routes = routeData.map((route) => ({
            name:
              route?.name ||
              route?.routeName ||
              `Route ${route?.id || route?.routeId || ""}`,
            id: route?.id || route?.routeId || "",
          }));
        } else if (routeData?.data && Array.isArray(routeData.data)) {
          routes = routeData.data.map((route) => ({
            name:
              route?.name ||
              route?.routeName ||
              `Route ${route?.id || route?.routeId || ""}`,
            id: route?.id || route?.routeId || "",
          }));
        }

        // Set states
        setDealers(deals);
        setSalesPoints(secs);
        setUnits(unis);
        setEmployees(emps);
        setCPrices(cprs);
        setChicksZones(czns);
        setRoutes(routes);
        setChicksStocks(stocksData || []);
        setDataLoaded(true);

        // Set default booking person
        if (!bookingPerson && user?.employeeId) {
          const matchedEmployee = emps.find(
            (emp) => emp.value === user.employeeId,
          );
          if (matchedEmployee) {
            setBookingPerson(matchedEmployee.value);
          }
        }
      } catch (err) {
        console.error("Failed to load data:", err);
        toast.error("Failed to load required data. Please try again.");
        if (!force) setDataLoaded(false);
      } finally {
        if (!force) setLoading(false);
        isLoadingRef.current = false;
      }
    },
    [dataLoaded, bookingPerson, user?.employeeId],
  );

  // initial load
  useEffect(() => {
    if (!dataLoaded) {
      loadAllData();
    }
  }, [dataLoaded, loadAllData]);

  // refetch when reloadData is true
  useEffect(() => {
    if (reloadData || checkoutLoading) {
      loadAllData(true).finally(() => setReloadData(false));
    }
  }, [reloadData, loadAllData, checkoutLoading]);

  // --------------------------------------Auto Sidebar Collapsed--------------------------------------------
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  // --------------------------------------Loading--------------------------------------------
  if (loading) {
    return <Loading />;
  }

  // ----------------------------------Handle checkout form submit--------------------------------------------
  const handleCheckOutSubmit = async () => {
    // Run validations
    const bookingValidation = validateSalesBooking(bookingFormData);
    setValidationErrors(bookingValidation.errors);

    const orderValidation = validateCreateOrder(
      orderFormData,
      todayOrderConform,
    );
    setOrderValidationErrors(orderValidation.errors);

    const addProductsValidation = validateProductSales(addProducts);
    setAddProductsValidationErrors(addProductsValidation.errors);

    const checkOutValidation = validateSalesCheckout(checkoutData);
    setCheckOutValidationErrors(checkOutValidation.errors);

    const deliveryValidation = validateDelivery(deliveryData);
    setDeliveryValidationErrors(deliveryValidation.errors);

    // If any validation fails, show errors
    if (
      !bookingValidation.isValid ||
      !orderValidation.isValid ||
      !addProductsValidation.isValid ||
      !checkOutValidation.isValid ||
      !deliveryValidation.isValid
    ) {
      const allErrors = {
        ...bookingValidation.errors,
        ...orderValidation.errors,
        ...addProductsValidation.errors,
        ...checkOutValidation.errors,
        ...deliveryValidation.errors,
      };

      Object.entries(allErrors).forEach(([field, message]) => {
        toast.error(`${field}: ${message}`);
      });

      return;
    }

    try {
      setCheckoutLoading(true); // start loading

      const salesPersonValue = bookingFormData?.salesPerson;
      // `allEdit` holds either a real sale (from SidePanelSalesInfo) or the
      // selected booking (from SalesBooking, used only to prefill the form).
      // ChicksSaleResource always exposes `chicksId`, so that is the reliable
      // switch between updating an order and creating one from a booking.
      const editingSale = allEdit?.chicksId ? allEdit : null;
      const completePayload = {
        bookingId: selectedBookingDetails?.id,
        dealerId: orderFormData.dealerId,
        salesPoint: bookingFormData?.salesPoint,
        saleType: orderFormData.salesType,
        salesPerson:
          salesPersonValue === "" ||
          salesPersonValue === null ||
          salesPersonValue === undefined
            ? null
            : String(salesPersonValue),
        cZoneId: orderFormData.zoneId,
        subTotal: checkoutData.total,
        totalAmount: checkoutData.grossTotal,
        discount: checkoutData.discount,
        discountType: checkoutData.discountType,
        fDiscount: checkoutData.fixedDiscount,
        vat: checkoutData.vat,
        isAuthorized: orderFormData?.isAuthorized,
        pOverRideBy: orderFormData?.priceOwnerId,
        invoiceDate: orderFormData?.invoiceDate,
        dueDate: orderFormData?.dueDate,
        transportCost: checkoutData?.transportCost,
        othersCost: checkoutData.otherCost,
        paymentStatus: "pending",
        paymentType: orderFormData.paymentType,
        chicks_details: addProducts.map((product) => ({
          pid: product.productId,
          invoiceName: product.productName,
          batchNo: product.batchNo,
          trPrice: product.trPrice,
          salePrice: product.sPrice,
          settingId: product.zoneName,
          saleQty: product.quantity,
        })),
        subDeliveries: subDeliveries.length > 0 ? subDeliveries : "",
        isMultiDelivery: subDeliveries.length > 0,
        mainDelivery: {
          ...deliveryData,
          remainingProducts,
        },
        salesCategoryId: selectedBookingDetails?.categoryId || null,
        note: orderFormData?.notes,
        hNote: orderFormData?.hNotes,
        _method: editingSale ? "PUT" : "POST",
      };

      if (editingSale) {
        console.log("Complete Payload:", completePayload);
        const response = await chicksSalesService.update(
          editingSale.id,
          completePayload,
        );

        resetForm();
        toast.success(response?.message || "Order updated successfully!");
        console.log("Edit payload:", completePayload);
      } else {
        const response = await chicksSalesService.create(completePayload);

        console.log("Complete Payload:", completePayload);

        console.log("API Response:", response); // should show { message, chicksId }

        toast.success(response?.message || "Order created successfully!");
        console.log("Order ID:", response?.chicksId);

        resetForm();
      }

      console.log("Final payload:", completePayload);
    } catch (error) {
      console.error("Checkout failed:", error);

      const errMsg =
        error?.response?.data?.message || // backend error
        error?.message || // generic JS/axios error
        "Something went wrong"; // fallback

      toast.error(`Failed to create order: ${errMsg}`);
    } finally {
      setCheckoutLoading(false); // stop loading
    }
  };

  // ----------------------------------Reset form--------------------------------------------
  const resetForm = (e) => {
    if (e) e.preventDefault();

    // Reset all form states to their initial values
    setBookingFormData({
      salesPoint: "",
      salesPerson: "",
      bookingId: "",
    });

    const todayDate = new Date().toISOString().split("T")[0];
    setOrderFormData({
      dealerId: "",
      zoneId: "",
      salesType: "Wholesale",
      paymentType: "Bank Transfer",
      invoiceDate: todayDate,
      dueDate: todayDate,
      isAuthorized: false,
      priceOwnerId: "",
      notes: "",
      hNotes: "",
    });

    setCheckoutData({
      total: "",
      vat: "",
      discountType: "percentage",
      discount: "",
      fixedDiscount: "",
      grossTotal: "",
      transportCost: "",
      otherCost: "",
    });

    setDeliveryData({
      contactName: "",
      contactNumber: "",
      contactEmail: "",
      route: "",
      contactAddress: "",
      remainingProducts: [],
    });

    // Reset other states
    setAddProducts([]);
    setSubDeliveries([]);
    setSingleDelivery(false);
    setMultipleDelivery(false);
    setSelectedDealer(null);
    setSelectedZone(null);
    setSelectedUnit(null);
    setDealerConfirm(false);
    setZoneConfirm(false);
    setSelectedBookingDetails(null);
    setAllEdit(null);
    setDealerBalance(null);

    // Clear validation errors
    setValidationErrors({});
    setOrderValidationErrors({});
    setAddProductsValidationErrors({});
    setCheckOutValidationErrors({});
    setDeliveryValidationErrors({});
    setProductSelect([]);
  };

  console.log("selectedUnit", selectedUnit);

  return (
    <>
      <div className="flex justify-start">
        <Link to="/chicks-orders">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-slate-500 text-white"
          />
        </Link>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            <SalesBooking
              selectedUnit={selectedUnit}
              setSelectedUnit={setSelectedUnit}
              salesPoints={salesPoints}
              employees={employees}
              formData={bookingFormData}
              setFormData={setBookingFormData}
              validationErrors={validationErrors}
              setValidationErrors={setValidationErrors}
              setAddProducts={setAddProducts}
              selectedBookingDetails={selectedBookingDetails}
              setSelectedBookingDetails={setSelectedBookingDetails}
              allEdit={allEdit}
              setAllEdit={setAllEdit}
              reloadData={reloadData}
              setReloadData={setReloadData}
            />

            <CreateOrder
              dealerConfirm={dealerConfirm}
              setDealerConfirm={setDealerConfirm}
              setSelectedDealer={setSelectedDealer}
              selectedDealer={selectedDealer}
              dealers={dealers}
              zones={chicksZones}
              employees={employees}
              formData={orderFormData}
              setFormData={setOrderFormData}
              validationErrors={OrderValidationErrors}
              setValidationErrors={setOrderValidationErrors}
              setSelectedZone={setSelectedZone}
              setZoneConfirm={setZoneConfirm}
              setAddProducts={setAddProducts}
              selectedBookingDetails={selectedBookingDetails}
              setSelectedBookingDetails={setSelectedBookingDetails}
              allEdit={allEdit}
              dealerBalance={dealerBalance}
              setDealerBalance={setDealerBalance}
              todayOrderConform={todayOrderConform}
              setTodayOrderConform={setTodayOrderConform}
              selectedUnit={selectedUnit}
            />
          </div>

          <div className="col-span-1 space-y-4">
            <RoadDetails checkoutLoading={checkoutLoading} routes={routes} />
            <BookingDetails selectedBookingDetails={selectedBookingDetails} />
          </div>
        </div>

        {/* Stock info details */}
        <Category
          selectedUnit={selectedUnit}
          checkoutLoading={checkoutLoading}
          setProductSelect={setProductSelect}
          bookingFormData={bookingFormData}
          allEdit={allEdit}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="col-span-1">
            <StockDetails
              addProducts={addProducts}
              setAddProducts={setAddProducts}
              setDealerConfirm={setDealerConfirm}
              selectedDealer={selectedDealer}
              selectedUnit={selectedUnit}
              chicksStocks={chicksStocks}
              dealerConfirm={dealerConfirm}
              selectedZone={selectedZone}
              zoneConfirm={zoneConfirm}
              setZoneConfirm={setZoneConfirm}
              allEdit={allEdit}
              productSelect={productSelect}
              bookingFormData={bookingFormData}
            />
          </div>

          <div className="col-span-2">
            <ProductSales
              addProducts={addProducts}
              setAddProducts={setAddProducts}
              chicksStocks={chicksStocks}
              selectedDealer={selectedDealer}
              dealers={dealers}
              handleCheckOutSubmit={handleCheckOutSubmit}
              validationErrors={addProductsValidationErrors}
              setValidationErrors={setAddProductsValidationErrors}
              checkOutValidationErrors={checkOutValidationErrors}
              setCheckOutValidationErrors={setCheckOutValidationErrors}
              deliveryValidationErrors={deliveryValidationErrors}
              setDeliveryValidationErrors={setDeliveryValidationErrors}
              checkoutData={checkoutData}
              setCheckoutData={setCheckoutData}
              selectedZone={selectedZone}
              routes={routes}
              deliveryData={deliveryData}
              setDeliveryData={setDeliveryData}
              orderFormData={orderFormData}
              subDeliveries={subDeliveries}
              setSubDeliveries={setSubDeliveries}
              singleDelivery={singleDelivery}
              setSingleDelivery={setSingleDelivery}
              multipleDelivery={multipleDelivery}
              setMultipleDelivery={setMultipleDelivery}
              allEdit={allEdit}
              resetForm={resetForm}
              checkoutLoading={checkoutLoading}
              remainingProducts={remainingProducts}
              setProductSelect={setProductSelect}
            />
          </div>
        </div>

        {/* Side panel sales info */}
        <SidePanelSalesInfo
          setSelectedBookingDetails={setSelectedBookingDetails}
          allEdit={allEdit}
          setAllEdit={setAllEdit}
          checkoutLoading={checkoutLoading}
          resetForm={resetForm}
          setAddProducts={setAddProducts}
          setSubDeliveries={setSubDeliveries}
          setSelectedUnit={setSelectedUnit}
        />

        {/* Side panel all stock info */}
        <SidePanelAllStockInfo checkoutLoading={checkoutLoading} />
      </div>
    </>
  );
}
