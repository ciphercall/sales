import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import Modal from "@/components/ui/Modal";
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";

// Services

import { Link, useNavigate, useParams } from "react-router-dom";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import DealerService from "@/services/DealerService";
import UnitService from "@/services/UnitService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import EmployeeService from "@/services/EmployeeService";
import ChildCategoryService from "@/services/ChildCategoryService";
import SubCategoryService from "@/services/SubCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import SalesOrderService from "@/services/SalesOrderService";
import FeedCommissionService from "@/services/FeedCommissionService";
import Loading from "../../components/Loading";

import ChicksPriceService from "@/services/ChicksPriceService";
import ChicksZoneService from "@/services/ChicksZoneService";
import ChicksBookingService from "@/services/ChicksBookingService";
import RouteService from "@/services/RouteService";
import SidePanelAllStockInfo from "@/components/chicksSalesComponents/SidePanelAllStockInfo.jsx";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import ChicksStockService from "@/services/ChicksStockService";
import { useSelector } from "react-redux";
import GradeBar from "@/components/chicksBookingsComponents/GradeBar";
import { getErrorMessage } from "@/lib/errorEnvelope";

const ChicksBookingUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;

  // Helper functions for modal
  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);
  const pickList = (maybe) =>
    Array.isArray(maybe) ? maybe : (maybe?.data ?? []);

  const [gradeAInfo, setGradeAInfo] = useState({
    productname: "",
    total: 0,
    stock: 0,
  });
  const [gradeBInfo, setGradeBInfo] = useState({
    productname: "",
    total: 0,
    stock: 0,
  });

  const fmt = (n) => Number(n || 0).toLocaleString();
  const totalBQty = (stock, bqty) =>
    Math.max(0, (Number(stock) || 0) - (Number(bqty) || 0));
  const user = useSelector((state) => state.auth.user);

  // Supplementary states
  const [dealers, setDealers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookingpoints, setBookingPoints] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [cPrices, setCPrices] = useState([]);
  const [zones, setZones] = useState([]);
  const [cPriceDetails, setCPriceDetails] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // booking persons
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);

  //feedBookingDetails
  const [products, setProducts] = useState([]);
  const [units, setUnits] = useState([]);

  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [details, setDetails] = useState(null);

  // Form States
  const [dealerId, setDealerId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [bookingPointId, setBookingPointId] = useState("");
  const [bookingPerson, setBookingPerson] = useState("");
  const [bookingType, setBookingType] = useState("");
  const [commissionId, setCommissionId] = useState("");
  const [chicksPriceId, setChicksPriceId] = useState("");
  const [cZoneId, setCZoneId] = useState("");
  const [isBookingMoney, setIsBookingMoney] = useState(false);
  const [isMultiDelivery, setIsMultiDelivery] = useState(false);
  const [discount, setDiscount] = useState("");
  const [discountType, setDiscountType] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [allBookingInfo, setAllBookingInfo] = useState([]);

  const [deliveryDetails, setDeliveryDetails] = useState([
    { name: "", phone: "", roadNo: "", address: "", productDetails: "" },
  ]);
  const [routes, setRoutes] = useState([]);

  // Select2 states
  const [bookingpoint, setBookingPoint] = useState(null);
  const [receiverBalance, setReceiverBalance] = useState(0);
  const [feedBalance, setFeedBalance] = useState(0);
  const [chicksBalance, setChicksBalance] = useState(0);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [bookingList, setBookingList] = useState([
    {
      pId: "",
      cdPriceId: "",
      unitId: "",
      bQty: "",
      salePrice: "",
      mrp: "",
      note: "",
      // settingId: [],
      // flockId: [],
    },
  ]);

  console.log("booking list", bookingList);

  useEffect(() => {
    let localTotal = bookingList.reduce(
      (acc, curr) =>
        acc + parseFloat(curr?.bQty || 0) * parseFloat(curr?.salePrice || 0),
      0,
    );

    if (!isNaN(localTotal)) {
      // Apply discount logic
      let discountedAmount = localTotal;

      if (discountType === "Discount" && !isNaN(discount)) {
        discountedAmount =
          localTotal - localTotal * (parseFloat(discount) / 100);
      } else if (discountType === "Flat Discount" && !isNaN(discount)) {
        discountedAmount = localTotal - parseFloat(discount);
      }

      // Subtract advance amount if applicable
      let finalAmount = discountedAmount;
      if (isBookingMoney && !isNaN(parseFloat(advanceAmount))) {
        finalAmount -= parseFloat(advanceAmount);
      }

      setTotalAmount(Math.round(finalAmount)); // Round the final amount
    }
  }, [bookingList, discount, discountType, advanceAmount, isBookingMoney]);

  useEffect(() => {
    const fetchChicksStocks = async () => {
      try {
        if (!bookingpoint?.value) return;

        const stockData = await new ProductService().getAvailableChicksStocks(
          bookingpoint.value,
        );

        const productOptions = stockData?.map((item) => ({
          label: `${item.shortname} `,
          value: item.productId,
        }));

        // Handle previously selected product logic if needed
        const selectedProductIds = bookingList
          .map((item) => item.pId)
          .filter(Boolean);

        const selectedProductsNotInOptions = selectedProductIds.filter(
          (id) => !productOptions.some((opt) => opt.value === id),
        );

        if (selectedProductsNotInOptions.length > 0) {
          const productService = new ProductService();
          const additionalProducts = await Promise.all(
            selectedProductsNotInOptions.map(async (id) => {
              const product = await productService.getProductDetailsById(id);
              return {
                label: `${product.shortname}`,
                value: product.id,
              };
            }),
          );
          productOptions.push(...additionalProducts);
        }

        setProducts(productOptions);
      } catch (error) {
        console.error("Error fetching available chicks stocks:", error);
      }
    };

    fetchChicksStocks();
  }, [bookingpoint?.value, bookingList]);

  async function getSupplements() {
    try {
      const secData = await new SectorService().getSectorTypeFilterList();
      //const empData = await new EmployeeService().getSalesEmpList();
      const empData = await new EmployeeService().withoutProductionFarm();
      const cpRes = await new ChicksPriceService().getCDetails(); // no id -> list
      //const cpList = pickList(cpRes);
      const cpList = Array.isArray(cpRes) ? cpRes : (cpRes?.data ?? []);
      const dealData = await new DealerService().getFeedDealList();
      const cZoneData = await new ChicksZoneService().getAll();
      const uniData = await new UnitService().getAll();
      const rtRes = await new RouteService().getAll();

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
        feedDepotCost: sec?.feedDepotCost || 0,
      }));

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const cprs = cpList.map((cpi) => ({
        value: String(cpi.id),
        label: cpi?.dealer?.tradeName ?? (cpi?.outDealerName || "—"),
        full: cpi,
        meta: {
          dealerText: cpi?.dealer?.tradeName ?? (cpi?.outDealerName || "—"),
          dateStr: dayjs(cpi.date).format("YYYY-MM-DD"),
          isOutDealer: !cpi?.dealer?.tradeName,
          dealerId: cpi?.dealerId ? String(cpi.dealerId) : null, // <-- string
          searchText:
            `${cpi.id} ${dayjs(cpi.date).format("YYYY-MM-DD")} ${cpi?.dealer?.tradeName ?? cpi?.outDealerName}`.toLowerCase(),
        },
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName}(${del?.dealerCode})-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
        value: del?.id,
      }));

      const czns = cZoneData?.map((czn) => ({
        label: czn?.zoneName,
        value: czn?.id,
      }));

      const unis = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const routeOptions = pickList(rtRes).map((rd) => ({
        label: rd?.name,
        value: rd?.id,
      }));

      setBookingPoints(secs);
      setEmployees(emps);
      setCPrices(cprs);
      setDealers(deals);
      setZones(czns);
      setUnits(unis);
      setRoutes(routeOptions);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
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

  const handleDeliveryChange = (index, field, value) => {
    const updatedDetails = [...deliveryDetails];
    updatedDetails[index][field] = value;
    setDeliveryDetails(updatedDetails);
  };

  const addDeliveryRow = () => {
    setDeliveryDetails([
      ...deliveryDetails,
      { name: "", phone: "", roadNo: "", address: "", productDetails: "" },
    ]);
  };

  const removeDeliveryRow = (index) => {
    const updatedDetails = deliveryDetails.filter((_, i) => i !== index);
    setDeliveryDetails(updatedDetails);
  };

  //chicks price
  const handleChicksPriceChange = async (e) => {
    const id = e.target.value;
    setChicksPriceId(id || "");
    if (!id) {
      setCPriceDetails(null);
      return;
    }
    try {
      const details = await new ChicksPriceService().getCDetails(id);
      setCPriceDetails(details);
      openModal();
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load ChicksPrice details",
      );
    }
  };

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    // Validate that all required fields are filled
    const hasEmptyFields = bookingList.some((item) => {
      if (!item.bQty || parseFloat(item.bQty) <= 0) {
        toast.error("Please set Booking Quantity (B Qty) for all items!");
        return true;
      }
      return false;
    });

    if (hasEmptyFields) {
      return;
    }

    // Validate invoiceDate >= bookingDate
    if (dayjs(invoiceDate).isBefore(dayjs(bookingDate))) {
      toast.error("Invoice Date cannot be earlier than Booking Date!");
      return;
    }

    // Validate order details before proceeding
    const invalidOrder = bookingList.some((item) => {
      const bQty = parseFloat(item.bQty || 0);
      const salePrice = parseFloat(item.salePrice || 0);
      const mrp = parseFloat(item.mrp || 0);

      // Check if bookingPrice is less than tradePrice
      if (item.priceError) {
        toast.error("Booking price cannot be less than trade price!");
        return true;
      }

      return false;
    });

    if (invalidOrder) {
      return;
    }

    setLoading(true);
    try {
      if (!bookingpoint) {
        throw new Error("Please select sector!");
      }
      const payload = {
        //dealerId,
        dealerId: dealerId ? Number(dealerId) : null,
        bookingPointId: bookingpoint?.value,
        bookingPerson: employee?.value,
        chicksPriceId,
        cZoneId,
        bookingType,
        isBookingMoney,
        isMultiDelivery,
        deliveryDetails: isMultiDelivery ? deliveryDetails : [],
        discount,
        discountType,
        advanceAmount,
        totalAmount,
        bookingDate: dayjs(bookingDate).format("YYYY-MM-DD"),
        invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
        note,
        status,
        chicks_bookings: bookingList
          ?.filter((item) => item?.bQty && item.salePrice)
          ?.map((item) => ({
            pId: item?.pId || "",
            cdPriceId: item?.cdPriceId || "",
            unitId: item?.unitId || "",
            bQty: item?.bQty || 0,
            mrp: item?.mrp || 0,
            salePrice: item?.salePrice || 0,
            note: item?.note || "",
          })),
        _method: "PUT",
      };

      console.log(payload);

      // Conditionally add advanceAmount if isBookingMoney is true
      if (isBookingMoney && advanceAmount) {
        payload.advanceAmount = advanceAmount;
      }

      // try {
      await new ChicksBookingService().update(id, payload);

      const msg = "Chicks Booking Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/chicks-bookings");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false); // Stop loading regardless of success or failure
    }
  }

  async function getOne(id) {
    setReadLoading(true);

    try {
      // Fetch the main booking data
      const data = await new ChicksBookingService().getOne(id);
      if (!data) {
        setError("Booking not found.");
        setLoading(false);
        return;
      }
      setDetails(data);

      // --- Set basic details first, including those needed for stock fetching ---
      setDealerId(data?.dealer?.id);
      setCategoryId(data?.category?.id);
      setSubCategoryId(data?.subCategory?.id);
      const fetchedChildCategoryId = data?.childCategory?.id; // Store temporarily
      setChildCategoryId(fetchedChildCategoryId);

      // Ensure bookingpoints is populated before finding the matched sector
      // This assumes getSupplements has run and populated bookingpoints
      const matchedSector = bookingpoints.find(
        (sec) => String(sec.value) === String(data?.bookingPoint?.id),
      );
      setBookingPoint(matchedSector || null);
      const bookingPointValue = matchedSector?.value; // Store temporarily for fetching stock

      // Set other non-list form states
      setCommissionId(data?.commission?.id);
      setChicksPriceId(data?.cPrice?.id);
      setCZoneId(data?.cZone?.id);
      setCommissionId(data?.commission?.id);
      setBookingType(data?.bookingType);
      setIsBookingMoney(data.isBookingMoney?.toLowerCase() === "true");
      setIsMultiDelivery(data.isMultiDelivery?.toLowerCase() === "true");
      // ✅ Add this block:
      if (
        data.isMultiDelivery?.toLowerCase() === "true" &&
        Array.isArray(data.deliveryDetails)
      ) {
        const parsedDeliveryDetails = data.deliveryDetails.map((item) => ({
          name: item.name || "",
          phone: item.phone || "",
          roadNo: item.roadNo || "",
          address: item.address || "",
          productDetails: item.productDetails || "",
        }));
        setDeliveryDetails(parsedDeliveryDetails);
      } else {
        // fallback in case it's false or empty
        setDeliveryDetails([
          { name: "", phone: "", roadNo: "", address: "", productDetails: "" },
        ]);
      }
      setDiscount(data?.discount);
      setDiscountType(data?.discountType);
      setAdvanceAmount(data?.advanceAmount);
      setBookingDate(data?.bookingDate);
      setInvoiceDate(data?.invoiceDate);
      setNote(data?.note || "");
      setStatus(data?.status);

      // --- Fetch CURRENT Stock and Price for existing items ---
      if (data?.chicks_bookings?.length > 0 && bookingPointValue) {
        setSupLoading(true);
        const productService = new ProductService();
        const salesOrderService = new SalesOrderService();

        const detailFetchPromises = data.chicks_bookings.map(
          async (booking) => {
            const productId = booking?.product?.id;

            if (!productId) {
              console.warn("Booking item missing product ID:", booking);
              return {
                ...booking,
                pId: null,
                mrp: booking.mrp || 0,
                basePrice: booking.basePrice || 0,
                salePrice: booking.salePrice || 0,
                unitId: booking.unit?.id || "",
                unitName: booking.unit?.name || "",
                qtyError: false,
                priceError: false,
                priceErrorShown: false,
              };
            }

            try {
              const productDetails =
                await productService.getProductDetailsById(productId);
              const priceData =
                await salesOrderService.getProductChicksDailyPrice(
                  productId,
                  bookingPointValue,
                );

              return {
                ...booking,
                pId: productId,
                basePrice: booking.basePrice ?? priceData?.basePrice ?? 0,
                salePrice: booking.salePrice ?? priceData?.basePrice ?? 0,
                mrp: booking.mrp ?? priceData?.mrp ?? 0,
                unitId: productDetails?.unit?.id ?? booking.unit?.id,
                unitName: productDetails?.unit?.name ?? booking.unit?.name,
                bQty: booking.bQty ?? 0,
                note: booking.note ?? "",
                qtyError: false,
                priceError: false,
                priceErrorShown: false,
              };
            } catch (err) {
              console.error(
                `Failed to fetch current details for product ${productId}:`,
                err,
              );
              return {
                ...booking,
                productId: productId,
                basePrice: booking.basePrice || 0,
                salePrice: booking.salePrice || 0,
                mrp: booking.mrp || 0,
                unitId: booking.unit?.id || "",
                unitName: booking.unit?.name || "",
                qtyError: false,
                priceError: false,
                priceErrorShown: false,
              };
            }
          },
        );

        const updatedBookingListWithCurrentData =
          await Promise.all(detailFetchPromises);

        console.log(
          "Final updatedBookingList with current price",
          updatedBookingListWithCurrentData,
        );
        setBookingList(updatedBookingListWithCurrentData);
        setSupLoading(false);
      } else {
        setBookingList(data?.chicks_bookings || []);
      }
      setEmployee(
        employees?.find((emp) => emp?.value === data?.employee?.id) || null,
      );
    } catch (err) {
      console.error("Error fetching booking details:", err);
      setError("Failed to load booking details. Please try again."); // Provide user feedback
      // Optionally set loading state off here if you have one for getOne
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  function isDisabled(details, totalAmount) {
    if (details) {
      return totalAmount;
    }
    return false;
  }

  const addNewField = () => {
    setBookingList([
      ...bookingList,
      {
        pId: "",
        cdPriceId: "",
        unitId: "",
        bQty: "",
        salePrice: "",
        mrp: "",
        note: "",
        // settingId: [],
        // flockId: [],
      },
    ]);
  };

  const removeField = (index) => {
    const newList = bookingList.filter((item, i) => i !== index);
    setBookingList(newList);
  };

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;

    const newList = [...bookingList];
    newList[index] = { ...newList[index], [name]: value };

    // ✅ Validation: Prevent selecting product without Zone
    if (name === "pId" && (!cZoneId || cZoneId === "")) {
      toast.error("Please select Zone first!");
      return;
    }

    // ✅ Fetch current price if product is selected
    if (name === "pId" && value) {
      const isAlreadySelected = bookingList.findIndex(
        (item) => item.pId == value,
      );

      if (isAlreadySelected !== -1 && isAlreadySelected !== index) {
        return toast.error("Select different product!");
      }

      try {
        const salesOrderService = new SalesOrderService();

        const priceData = await salesOrderService.getProductChicksDailyPrice(
          value,
          cZoneId,
        );

        newList[index].basePrice = priceData?.basePrice || 0;
        newList[index].mrp = priceData?.mrp || 0;
      } catch (error) {
        console.error("Error fetching price data:", error);
      }
    }

    setBookingList(newList);
  };

  useEffect(() => {
    // Call getOne only when essential dropdown data is potentially ready
    if (id && bookingpoints.length > 0 && employees.length > 0) {
      getOne(id);
    }
  }, [id, employees, bookingpoints]);

  // Handle Dealer Change
  // useEffect(() => {
  //   if (dealerId) {
  //     const fetchDealerBalance = async () => {
  //       try {
  //         const balanceData = await new DealerService().getDealerBalance(
  //           dealerId,
  //         );
  //         console.log("balanceData", balanceData);
  //         setReceiverBalance(balanceData?.balance);
  //       } catch (error) {
  //         console.error("Failed to fetch dealer balance:", error);
  //         setReceiverBalance(0);
  //       }
  //     };
  //     fetchDealerBalance();
  //   } else {
  //     setReceiverBalance(0);
  //   }
  // }, [dealerId]);

  useEffect(() => {
    if (dealerId) {
      const fetchDealerBalance = async () => {
        try {
          const balanceData =
            await new DealerService().getDealerFeedChicksBalance(
              Number(dealerId),
            );
          setFeedBalance(balanceData?.current_balance ?? 0);
          setChicksBalance(balanceData?.chicksCurrentBalance ?? 0);
        } catch (error) {
          console.error("Failed to fetch dealer balance:", error);
          setFeedBalance(0);
          setChicksBalance(0);
        }
      };
      fetchDealerBalance();
    } else {
      setFeedBalance(0);
      setChicksBalance(0);
    }
  }, [dealerId]);

  //Grade
  useEffect(() => {
    const loadGradeBars = async () => {
      try {
        const summary =
          await new ChicksBookingService().getChicksBookingSummary();
        const all = summary?.allData || [];

        setAllBookingInfo(all);

        const pickByGrade = (regex) => {
          const row = all.find((r) => regex.test(r.productname || ""));
          const pid = row?.productid ?? row?.productId ?? null;
          const totalQty = all
            .filter((r) => Number(r.productid ?? r.productId) === Number(pid))
            .reduce((t, r) => t + Number(r.bQty || 0), 0);
          return {
            productId: pid ? Number(pid) : null,
            productname: row?.productname || "—",
            totalQty,
          };
        };

        const aInfo = pickByGrade(/a[\s-]*grade/i); // A-Grade
        const bInfo = pickByGrade(/b[\s-]*grade/i); // B-Grade

        const stockRows = await new ChicksStockService().getAll();

        const rowsForSector = bookingpoint?.value
          ? (stockRows || []).filter(
              (r) => Number(r.sectorId) === Number(bookingpoint.value),
            )
          : stockRows || [];

        const pickQty = (r) =>
          Number(
            r.closingBalance ??
              r.productClosingBalance ??
              r.breedClosingBalance ??
              r.finalQty ??
              0,
          );

        const sumStockByPid = (pid) =>
          (rowsForSector || [])
            .filter((r) => Number(r.productId) === Number(pid))
            .reduce((t, r) => t + (isNaN(pickQty(r)) ? 0 : pickQty(r)), 0);

        const aStock = sumStockByPid(aInfo.productId);
        const bStock = sumStockByPid(bInfo.productId);

        setGradeAInfo({
          productname: aInfo.productname,
          productId: aInfo.productId,
          total: aInfo.totalQty,
          stock: aStock,
        });
        setGradeBInfo({
          productname: bInfo.productname,
          productId: bInfo.productId,
          total: bInfo.totalQty,
          stock: bStock,
        });
      } catch (e) {
        console.error(e);
        setGradeAInfo({ productname: "—", total: 0, stock: 0 });
        setGradeBInfo({ productname: "—", total: 0, stock: 0 });
      }
    };

    loadGradeBars();
  }, [bookingpoint?.value]);
  //Grade
  //chicks price
  const fetchCPriceById = async (id) => {
    try {
      const details = await new ChicksPriceService().getCDetails(id);
      return details;
    } catch (e) {
      toast.error("Failed to load ChicksPrice details");
      return null;
    }
  };
  //chicks price

  if (readLoading) return <Loading />;

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/chicks-bookings">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>

        <h4 className="my-2">Update chicks Bookings </h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
                  <div className="md:col-span-3">
                    <label className="form-label">Booking Point</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Booking point"
                      options={bookingpoints}
                      value={bookingpoint}
                      onChange={(selected) => {
                        setBookingPoint(selected);
                        setBookingPointId(selected?.value);
                      }}
                      isDisabled={supLoading}
                    />
                  </div>

                  <div className="md:col-span-4">
                    <label className="form-label">Sales Person</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Sales Person"
                      options={employees}
                      value={employee}
                      onChange={setEmployee}
                      isDisabled={supLoading}
                    />
                  </div>

                  <div className="md:col-span-5">
                    <label className="form-label">Chicks Price</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Chicks Price"
                      options={cPrices}
                      value={
                        cPrices.find(
                          (p) => String(p.value) === String(chicksPriceId),
                        ) || null
                      }
                      onChange={async (option) => {
                        const id = option?.value ? String(option.value) : "";
                        setChicksPriceId(id);

                        if (!id) {
                          setCPriceDetails(null);
                          setDealerId("");
                          return;
                        }

                        let details = option?.full;
                        if (!details?.price_details)
                          details = await fetchCPriceById(id);
                        setCPriceDetails(details || null);

                        const pickedDealerId =
                          option?.meta?.dealerId ??
                          (details?.dealerId ? String(details.dealerId) : null);

                        setDealerId(pickedDealerId || "");
                      }}
                      formatOptionLabel={(opt, { context }) => {
                        const isOut = !!opt.meta?.isOutDealer;
                        return (
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              width: "100%",
                            }}
                          >
                            <span
                              style={{
                                fontWeight: isOut ? 700 : 600,
                                fontSize: context === "menu" ? 13 : 12,
                                whiteSpace: "nowrap",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                color: isOut ? "#f59e0b" : undefined,
                              }}
                            >
                              {opt.meta?.dealerText}
                            </span>
                            <span
                              style={{
                                fontSize: context === "menu" ? 12 : 11,
                                color: "#94a3b8",
                                whiteSpace: "nowrap",
                              }}
                            >
                              ({opt.meta?.dateStr})
                            </span>
                          </div>
                        );
                      }}
                      isClearable
                      isSearchable
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <Select
                    label="Booking Type"
                    placeholder="Booking Type"
                    options={[
                      { label: "Sale", value: "Sale" },
                      { label: "Sample", value: "Sample" },
                    ]}
                    value={bookingType}
                    onChange={(e) => setBookingType(e.target.value)}
                  />

                  <Textinput
                    label="Booking Date"
                    placeholder="Booking Date"
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                  />

                  <Textinput
                    label="Invoice Date"
                    placeholder="Invoice Date"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                  />
                  <Select
                    label="Zone"
                    placeholder="Select Zone"
                    options={zones}
                    value={cZoneId}
                    onChange={(e) => setCZoneId(e.target.value)}
                  />
                  {/* <Checkbox
                    label='Is Multiple Delivery'
                    checked={isMultiDelivery}
                    onChange={(e) => setIsMultiDelivery(e.target.checked)}
                  /> */}
                  <div className="flex items-center space-x-2">
                    <input
                      id="isMultiDelivery"
                      type="checkbox"
                      className="form-checkbox h-4 w-4 text-primary-500 accent-primary-500"
                      checked={isMultiDelivery}
                      onChange={(e) => setIsMultiDelivery(e.target.checked)}
                    />
                    <label
                      htmlFor="isMultiDelivery"
                      className="text-sm font-medium text-white"
                    >
                      Is Multiple Delivery
                    </label>
                  </div>
                </div>
                {isMultiDelivery && (
                  <div className="mt-4 rounded border border-primary-500 p-4">
                    <h5 className="mb-2 text-lg font-semibold">
                      Delivery Details
                    </h5>

                    {deliveryDetails.map((item, index) => (
                      <div
                        key={index}
                        className="relative grid grid-cols-6 items-end gap-4 border-b border-gray-300 py-2"
                      >
                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            Name
                          </label>
                          <Textinput
                            value={item.name}
                            onChange={(e) =>
                              handleDeliveryChange(
                                index,
                                "name",
                                e.target.value,
                              )
                            }
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            Phone
                          </label>
                          <Textinput
                            value={item.phone}
                            onChange={(e) =>
                              handleDeliveryChange(
                                index,
                                "phone",
                                e.target.value,
                              )
                            }
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            Road Name
                          </label>
                          <div className="flex h-[38px] items-center">
                            {/* <Select
                              options={[
                                { label: "Road 1", value: "1" },
                                { label: "Road 2", value: "2" },
                                { label: "Road 3", value: "3" },
                              ]}
                              value={item.roadNo}
                              onChange={(e) =>
                                handleDeliveryChange(
                                  index,
                                  "roadNo",
                                  e.target.value,
                                )
                              }
                              className="w-full"
                            /> */}
                            <Select
                              options={routes}
                              value={item.roadNo}
                              onChange={(e) =>
                                handleDeliveryChange(
                                  index,
                                  "roadNo",
                                  e.target.value,
                                )
                              }
                              className="my-2 w-full"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            Address
                          </label>
                          <Textinput
                            value={item.address}
                            onChange={(e) =>
                              handleDeliveryChange(
                                index,
                                "address",
                                e.target.value,
                              )
                            }
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-sm font-medium">
                            P Details
                          </label>
                          <Textinput
                            value={item.productDetails}
                            onChange={(e) =>
                              handleDeliveryChange(
                                index,
                                "productDetails",
                                e.target.value,
                              )
                            }
                          />
                        </div>

                        {/* Button Group */}
                        <div className="flex items-center justify-end gap-1">
                          {index === deliveryDetails.length - 1 && (
                            <Button
                              icon="heroicons-outline:plus"
                              className="btn-xs h-8 w-8 bg-primary-500 p-0"
                              onClick={addDeliveryRow}
                            />
                          )}
                          <Button
                            icon="heroicons-outline:trash"
                            className="btn-xs h-8 w-8 bg-red-500 p-0"
                            onClick={() => removeDeliveryRow(index)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
                <div className="flex items-end gap-2">
                  {/* Dealer Dropdown - 80% width */}
                  <div className="w-[80%]">
                    <label className="form-label">Dealer</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Dealer"
                      options={dealers}
                      value={
                        dealers.find(
                          (d) => String(d.value) === String(dealerId),
                        ) || null
                      }
                      onChange={(sel) =>
                        setDealerId(sel ? String(sel.value) : "")
                      }
                      isClearable
                      disabled={supLoading}
                    />
                  </div>

                  {/* Dealer Balance - 20% width */}
                  {/* <div className="w-[20%]">
                    <label className="form-label" style={{ color: "red" }}>
                      Balance
                    </label>
                    <Textinput
                      placeholder="Dealer Balance"
                      type="text"
                      readonly
                      value={`৳ ${
                        receiverBalance != null ? receiverBalance : "0.00"
                      }`}
                      className={`font-bold ${
                        receiverBalance != null && receiverBalance < 0
                          ? "!text-red-500"
                          : "!text-green-500"
                      } border-none bg-transparent p-0`}
                    />
                  </div> */}
                  {/* chicks with feed b */}
                  {/* <div className="w-[160px]"> */}
                  <div className="w-[20%]">
                    <p className="mb-1 text-sm font-medium">Balance</p>

                    <p
                      className={`text-xs font-semibold ${
                        //chicksBalance < 0 ? "text-orange-500" : "text-blue-500"
                        chicksBalance < 0 ? "text-red-500" : "text-green-500"
                      }`}
                    >
                      C: ৳ {chicksBalance}
                    </p>

                    <p
                      className={`text-xs font-semibold ${
                        //feedBalance < 0 ? "text-red-500" : "text-green-500"
                        feedBalance < 0 ? "text-orange-500" : "text-blue-500"
                      }`}
                    >
                      F: ৳ {feedBalance}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Checkbox
                    label="Is Booking Money"
                    type="checkbox"
                    value={isBookingMoney}
                    onChange={() => setIsBookingMoney(!isBookingMoney)}
                    activeClass="outline-1 outline-primary-500 bg-primary-500"
                  />
                  <Textarea
                    label="Note"
                    placeholder="Note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
                {cPriceDetails && (
                  <div className="mt-3 rounded border border-slate-300 bg-slate-50 p-3 text-xs dark:bg-slate-800">
                    <div className="flex justify-between">
                      <div>
                        <p className="font-semibold">
                          {cPriceDetails.dealerId
                            ? cPriceDetails.dealer?.tradeName || "—"
                            : cPriceDetails.outDealerName || "—"}
                        </p>
                        {cPriceDetails.phone && (
                          <p className="text-xs text-slate-500">
                            📞 {cPriceDetails.phone}
                          </p>
                        )}
                      </div>
                      <div>
                        {/* <p className="text-xs">Date</p> */}
                        <p className="font-semibold">
                          {dayjs(cPriceDetails.date).format("YYYY-MM-DD")}
                        </p>
                      </div>
                      <span
                        className={`h-fit rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${
                          String(cPriceDetails?.status).toLowerCase() ===
                          "approved"
                            ? "bg-emerald-500/10 text-emerald-600 ring-emerald-500/30"
                            : "bg-amber-500/10 text-amber-600 ring-amber-500/30"
                        }`}
                      >
                        {String(cPriceDetails?.status || "").toUpperCase()}
                      </span>
                    </div>

                    <div className="mt-2 overflow-x-auto">
                      <table className="min-w-full text-[11px]">
                        <thead>
                          <tr className="bg-slate-200 dark:bg-slate-700">
                            <th className="px-2 py-1 text-left">#</th>
                            <th className="px-2 py-1 text-left">Product</th>
                            <th className="px-2 py-1 text-right">D Price</th>
                            <th className="px-2 py-1 text-right">C Price</th>
                            <th className="px-2 py-1 text-right">Qty</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(cPriceDetails?.price_details || []).map(
                            (row, idx) => (
                              <tr
                                key={row.id}
                                className="border-t border-slate-300"
                              >
                                <td className="px-2 py-1">{idx + 1}</td>
                                <td className="px-2 py-1">
                                  {row?.product?.shortName || "—"}
                                </td>
                                <td className="px-2 py-1 text-right">
                                  {row?.dPrice ?? "—"}
                                </td>
                                <td className="px-2 py-1 text-right">
                                  {row?.cPrice ?? "—"}
                                </td>
                                <td className="px-2 py-1 text-right">
                                  {row?.qty ?? "—"}
                                </td>
                              </tr>
                            ),
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          {/* Grade */}
          <Renderer permissions={[permissions.chicksBooking.grade]}>
            {/* === Grade Section Header === */}
            <h6 className="mb-1 text-base font-semibold text-slate-700 dark:text-slate-200">
              {bookingpoint?.label
                ? `${bookingpoint.label} Stock`
                : "All Hatchery Stock"}
            </h6>
            {/* === Grade Sections === */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <GradeBar
                title={gradeAInfo.productname}
                stock={fmt(gradeAInfo.stock)}
                booked={fmt(gradeAInfo.total)}
                available={fmt(totalBQty(gradeAInfo.stock, gradeAInfo.total))}
              />
              <GradeBar
                title={gradeBInfo.productname}
                stock={fmt(gradeBInfo.stock)}
                booked={fmt(gradeBInfo.total)}
                available={fmt(totalBQty(gradeBInfo.stock, gradeBInfo.total))}
              />
            </div>
          </Renderer>
          {/* Add Items Section */}
          <h5 className="my-2">Add Items</h5>
          <div>
            <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-10">
              <div className="col-span-2">Product</div>
              <div className="">D Price</div>
              <div className="">MRP</div>
              <div className="">Sale Price</div>
              <div className="">B Qty</div>
              <div className="">Tl Price</div>
              <div className="">Note</div>
            </div>
            {bookingList.map((item, i) => (
              <div
                className="md:grid-cols-08 grid grid-cols-2 items-start gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-4 lg:grid-cols-10"
                key={i}
              >
                <div className="col-span-2">
                  {/* <Select2
                    className='react-select'
                    classNamePrefix='select'
                    options={products}
                    name='pId'
                    value={products.find((p) => p.value === item.pId) || null}
                    onChange={(selectedOption) => {
                      console.log('Selected option:', selectedOption);
                      const event = {
                        target: {
                          name: 'pId',
                          value: selectedOption ? selectedOption.value : '',
                        },
                      };
                      handleFieldChange(event, i);
                    }}
                    isClearable
                    disabled={supLoading}
                    filterOption={(option, inputValue) => {
                      if (item.pId && option.value === item.pId) return true;
                      return option.label
                        .toLowerCase()
                        .includes(inputValue.toLowerCase());
                    }}
                  /> */}
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={products.filter(
                      (p) =>
                        // Include current value OR not selected in any other row
                        p.value === item.pId ||
                        !bookingList.some(
                          (b, idx) => b.pId === p.value && idx !== i,
                        ),
                    )}
                    name="pId"
                    value={products.find((p) => p.value === item.pId) || null}
                    onChange={(selectedOption) => {
                      const event = {
                        target: {
                          name: "pId",
                          value: selectedOption ? selectedOption.value : "",
                        },
                      };
                      handleFieldChange(event, i);
                    }}
                    isClearable
                    disabled={supLoading}
                  />
                </div>
                <div className="text-center text-sm">
                  <p>{item.basePrice}</p>
                </div>
                <div className="col-span-1">
                  <Textinput
                    placeholder="MRP"
                    type="number"
                    name="mrp"
                    value={item?.mrp}
                    register={() => {}}
                    readOnly
                  />
                </div>
                <div className="col-span-1">
                  <Textinput
                    placeholder="S Price"
                    type="number"
                    name="salePrice"
                    register={() => {}}
                    value={item.salePrice}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                  />
                  {item.priceError && (
                    <p className="text-xs text-red-500">Insert a base price.</p>
                  )}
                </div>

                <div className="col-span-1">
                  <Textinput
                    placeholder="B Qty"
                    type="number"
                    name="bQty"
                    register={() => {}}
                    value={item.bQty}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                    className={item.qtyError ? "border-red-500" : ""}
                  />
                </div>

                <div className="col-span-1">
                  <Textinput
                    placeholder="Tl Price"
                    name="totalPrice"
                    register={() => {}}
                    value={item?.salePrice * item?.bQty || ""}
                    dataIndex={i}
                    readOnly
                  />
                </div>
                <div>
                  <Textinput
                    placeholder="Note"
                    type="text"
                    name="note"
                    register={() => {}}
                    value={item.note}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                  />
                </div>

                <div className="pt-1">
                  <Button
                    onClick={() => removeField(i)}
                    className="btn-xs btn-center rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                    icon="heroicons-outline:trash"
                  />
                </div>
              </div>
            ))}
            <Button
              className="btn-sm btn-success-500 mt-2 bg-success-500"
              text="Add Item"
              onClick={() => addNewField()}
            />
          </div>
          <div className="flex justify-end gap-4">
            <div className="">
              <Select
                label="Discount Type"
                placeholder=" Discount type"
                options={[
                  {
                    label: "Discount",
                    value: "Discount",
                  },
                  {
                    label: "Flat Discount",
                    value: "Flat Discount",
                  },
                ]}
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
              />
              <Textinput
                label="Discount"
                placeholder="Discount"
                type="number"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
              />
              {isBookingMoney && (
                <>
                  <Textinput
                    label="Advance Amount"
                    placeholder="Advance Amount"
                    type="text"
                    value={advanceAmount}
                    onChange={(e) => setAdvanceAmount(e.target.value)}
                  />
                </>
              )}
              <Textinput
                label="Total Amount"
                placeholder="Total Amount"
                type="text"
                className="text-2xl font-bold"
                value={totalAmount}
                readonly
              />
            </div>
          </div>
          {success ? (
            <Alert label={success} className="alert-success my-2" />
          ) : null}
          {error ? <Alert label={error} className="alert-danger my-2" /> : null}

          <div className="flex justify-end">
            <Button
              className="btn-primary my-2"
              type="submit"
              isLoading={loading}
            >
              Update
            </Button>
          </div>
        </div>
      </form>

      <Renderer permissions={[permissions.chicksBooking.sidePanel]}>
        {/* ---------Side Panel for all Stock------------ */}
        <SidePanelAllStockInfo checkoutLoading={checkoutLoading} />
      </Renderer>
    </div>
  );
};

export default ChicksBookingUpdate;
