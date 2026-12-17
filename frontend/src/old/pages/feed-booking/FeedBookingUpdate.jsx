import React, { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Button from "@/old/components/ui/Button.jsx";
import dayjs from "dayjs";
import Modal from "@/old/components/ui/Modal.jsx";
import DealerCommissionDetails from "./CommissionDetails";
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/old/components/ui/Alert.jsx";
import Checkbox from "@/old/components/ui/Checkbox.jsx";

// Services

import { Link, useNavigate, useParams } from "react-router-dom";
import ProductService from "@/services/ProductService.js";
import CategoryService from "@/services/CategoryService.js";
import DealerService from "@/services/DealerService.js";
import UnitService from "@/services/UnitService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import EmployeeService from "@/services/EmployeeService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import SubCategoryService from "@/services/SubCategoryService.js";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import SalesOrderService from "@/services/SalesOrderService.js";
import FeedCommissionService from "@/services/FeedCommissionService.js";
import FeedBookingService from "@/services/FeedBookingService.js";
import Loading from "@/old/components/Loading.jsx";
import { getErrorMessage } from "@/lib/errorEnvelope";

const FeedBookingUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [commissionData, setCommissionData] = useState([]);

  // Helper functions for modal
  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  // Supplementary states
  const [dealers, setDealers] = useState([]);
  //const [dealer, setDealer] = useState(null);
  const [salescategories, setSalesCategories] = useState([]);
  const [bookingpoints, setBookingPoints] = useState([]);
  const [commissions, setCommissions] = useState([]);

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
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [bookingPointId, setBookingPointId] = useState("");
  const [bookingPerson, setBookingPerson] = useState("");
  const [bookingType, setBookingType] = useState("");
  const [commissionId, setCommissionId] = useState("");

  const [isBookingMoney, setIsBookingMoney] = useState(false);
  const [discount, setDiscount] = useState("");
  const [discountType, setDiscountType] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Select2 states
  const [bookingPoint, setBookingPoint] = useState(null);
  const [receiverBalance, setReceiverBalance] = useState(0);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [bookingList, setBookingList] = useState([
    {
      productId: "",
      stock: "",
      unitId: "",
      bookingQty: "",
      tradePrice: "",
      bookingPrice: "",
      noteDetails: "",
    },
  ]);

  console.log("booking list", bookingList);

  useEffect(() => {
    let localTotal = bookingList.reduce(
      (acc, curr) =>
        acc +
        parseFloat(curr?.bagQty || 0) * parseFloat(curr?.bookingPrice || 0),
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

  // useEffect(() => {
  //   setProducts([]); // Clear products when childCategoryId changes

  //   if (childCategoryId) {
  //     try {
  //       const getProductData = async () => {
  //         const productWithStock =
  //           await new ProductService().getFeedProductsWithStock(
  //             parseInt(childCategoryId),
  //             bookingPoint?.value // Use optional chaining here
  //           );

  //         const productOptions =
  //           productWithStock?.data?.map((item) => ({
  //             label: `${item.productName} (${item.closingBalance})`,
  //             value: item?.id,
  //             stock: item.closingBalance,
  //           })) || []; // Handle potential null or undefined cases

  //         setProducts(productOptions);
  //       };
  //       getProductData();
  //     } catch (error) {
  //       console.error("Error fetching products:", error);
  //       // Consider adding an error handling mechanism here, such as displaying an error message
  //     }
  //   }
  // }, [childCategoryId, bookingPoint]);

  useEffect(() => {
    //setProducts([]); // Clear products when childCategoryId changes

    if (childCategoryId && bookingPoint) {
      try {
        const getProductData = async () => {
          const productWithStock =
            await new ProductService().getFeedProductsWithStock(
              parseInt(childCategoryId),
              bookingPoint?.value,
            );

          const productOptions =
            productWithStock?.data?.map((item) => ({
              // label: `${item.productName} (${item.closingBalance})`,
              label: `${item.shortName} (${item.closingBalance})`,
              value: item?.id,
              stock: item.closingBalance,
            })) || [];

          // Get currently selected product IDs from bookingList
          const selectedProductIds = bookingList
            .map((item) => item.productId)
            .filter(Boolean);

          // If there are selected products not in current options, fetch them
          if (selectedProductIds.length > 0) {
            const selectedProductsNotInOptions = selectedProductIds.filter(
              (id) => !productOptions.some((opt) => opt.value === id),
            );

            if (selectedProductsNotInOptions.length > 0) {
              const productService = new ProductService();
              const additionalProducts = await Promise.all(
                selectedProductsNotInOptions.map(async (id) => {
                  const product =
                    await productService.getProductDetailsById(id);
                  return {
                    label: `${product.shortName} (${product.closingBalance})`,
                    value: product.id,
                    stock: product.closingBalance,
                  };
                }),
              );
              productOptions.push(...additionalProducts);
            }
          }

          setProducts(productOptions);
        };
        getProductData();
      } catch (error) {
        console.error("Error fetching products:", error);
      }
    }
  }, [childCategoryId, bookingPoint, bookingList]); // Add bookingList to dependencies

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getFeedDealList();
      //const secData = await new SectorService().getSalesPointList();
      //const secData = await new SectorService().getSectorFilterList();
      const secData = await new SectorService().getSalesPointFilterList();
      const uniData = await new UnitService().getAll();
      const empData = await new EmployeeService().getSalesEmpList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      const cmData = await new FeedCommissionService().getCommissionList();

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `(${del?.dealerCode}) ${del?.tradeName}-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
        value: del?.id,
      }));

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        label: sectorLabel(sec),
        value: sec?.id,
        feedDepotCost: sec?.feedDepotCost || 0,
      }));

      const unis = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );

      const emps = filteredEmp?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const subs = subData?.map((sub) => ({
        label: sub?.subCategoryName,
        value: sub?.id,
        cateId: sub?.category?.id,
      }));

      const chils = chiData?.map((chi) => ({
        label: chi?.childCategoryName,
        value: chi?.id,
        subCateId: chi?.subCategory?.id,
      }));

      const comis = cmData?.map((cmi) => ({
        // label: cmi?.commissionNo,
        label: `(${cmi?.commissionNo}) (${cmi?.dealer?.dealerCode}) ${cmi?.dealer?.tradeName} `,
        value: cmi?.id,
      }));

      setProducts(optProducts);
      setSalesCategories(cates);
      setDealers(deals);
      setBookingPoints(secs);
      setUnits(unis);
      setEmployees(emps);
      setSubCategories(subs);
      setChildCategories(chils);
      setCommissions(comis);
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

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    // Validate that all required fields are filled
    const hasEmptyFields = bookingList.some((item) => {
      if (!item.bookingQty || parseFloat(item.bookingQty) <= 0) {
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
      const stock = parseFloat(item.stock || 0);
      const bookingQty = parseFloat(item.bookingQty || 0);
      const bookingPrice = parseFloat(item.bookingPrice || 0);
      const tradePrice = parseFloat(item.tradePrice || 0);

      // Check if qty exceeds stock
      if (bookingQty > stock) {
        toast.error("Quantity exceeds available stock!");
        return true; // Exit early if validation fails
      }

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
      if (!bookingPoint) {
        throw new Error("Please select sector!");
      }
      const payload = {
        //dealerId: dealer?.value,
        dealerId,
        saleCategoryId,
        subCategoryId,
        childCategoryId,
        // bookingPointId,
        bookingPointId: bookingPoint?.value,
        bookingPerson: employee?.value,
        commissionId,
        bookingType,
        isBookingMoney,
        discount,
        discountType,
        advanceAmount,
        totalAmount,
        bookingDate: dayjs(bookingDate).format("YYYY-MM-DD"),
        invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
        note,
        status,
        feed_bookings: bookingList
          ?.filter((item) => item?.bookingQty && item.bookingPrice)
          ?.map((item) => ({
            categoryId: item?.categoryId || "",
            productId: item?.productId || "",
            unitId: item?.unitId || "",
            bookingQty: item?.bookingQty || 0,
            bookingPrice: item?.bookingPrice || 0,
            noteDetails: item?.noteDetails || "",
          })),
        _method: "PUT",
      };

      console.log(payload);

      // Conditionally add advanceAmount if isBookingMoney is true
      if (isBookingMoney && advanceAmount) {
        payload.advanceAmount = advanceAmount;
      }

      // try {
      await new FeedBookingService().update(id, payload);

      const msg = "Feed Booking Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-feed-sales/feed-bookings");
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
      const data = await new FeedBookingService().getOne(id);
      if (!data) {
        setError("Booking not found.");
        setLoading(false); // Assuming you have a loading state for getOne
        return;
      }
      setDetails(data);

      // --- Set basic details first, including those needed for stock fetching ---
      setDealerId(data?.dealer?.id);
      setSaleCategoryId(data?.saleCategory?.id);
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
      setBookingType(data?.bookingType);
      setIsBookingMoney(data.isBookingMoney?.toLowerCase() === "true");
      setDiscount(data?.discount);
      setDiscountType(data?.discountType);
      setAdvanceAmount(data?.advanceAmount);
      // Note: Total amount will be recalculated by its useEffect based on the final bookingList
      setBookingDate(data?.bookingDate);
      setInvoiceDate(data?.invoiceDate);
      setNote(data?.note || "");
      setStatus(data?.status);

      // --- Fetch CURRENT Stock and Price for existing items ---
      if (
        data?.feed_bookings?.length > 0 &&
        bookingPointValue &&
        fetchedChildCategoryId
      ) {
        setSupLoading(true); // Indicate that supplementary data (stock) is loading
        const productService = new ProductService();
        const salesOrderService = new SalesOrderService();

        // Create promises to fetch current details for each product in the booking
        const detailFetchPromises = data.feed_bookings.map(async (booking) => {
          const productId = booking?.product?.id;
          if (!productId) {
            // Handle cases where product ID might be missing in old data
            console.warn("Booking item missing product ID:", booking);
            return {
              ...booking, // Keep original data
              productId: null,
              stock: 0,
              tradePrice: booking.tradePrice || 0,
              unitId: booking.unit?.id || "",
              unitName: booking.unit?.name || "",
              sizeOrWeight: booking.product?.sizeOrWeight || 1,
              noOfBag: 0,
              qtyError: false,
              priceError: false,
              priceErrorShown: false, // Reset errors
            };
          }

          try {
            // Fetch current product details (includes unit, sizeOrWeight)
            const productDetails =
              await productService.getProductDetailsById(productId);

            // Fetch current trade price
            const currentTradePrice =
              await salesOrderService.getProductDailyPrice(productId);

            // Fetch current stock AT THE SPECIFIC BOOKING POINT
            const productStockList =
              await productService.getFeedProductsWithStock(
                parseInt(fetchedChildCategoryId),
                bookingPointValue,
              );
            const specificProductStockInfo = productStockList?.data?.find(
              (p) => p.id === productId,
            );
            const currentStock = specificProductStockInfo?.closingBalance ?? 0; // Use booking point stock

            const sizeOrWeight = parseInt(productDetails?.sizeOrWeight) || 1;
            const stockInKg = currentStock;
            const noOfBagsInStock = sizeOrWeight
              ? Math.floor(stockInKg / sizeOrWeight)
              : 0;
            const bagQty =
              booking?.bookingQty && sizeOrWeight
                ? booking.bookingQty / sizeOrWeight
                : 0;

            // Return a combined object with original booking data + updated details
            return {
              ...booking, // Keep original data like bookingQty, bookingPrice, noteDetails etc.
              productId: productId,
              stock: stockInKg, // Use CURRENT fetched stock
              tradePrice: currentTradePrice ?? booking.tradePrice, // Prefer CURRENT trade price
              unitId: productDetails?.unit?.id ?? booking.unit?.id,
              unitName: productDetails?.unit?.name ?? booking.unit?.name,
              sizeOrWeight: sizeOrWeight,
              bagQty: bagQty, // Recalculate bagQty based on current size/weight
              noOfBag: noOfBagsInStock, // Stock in terms of bags
              // Reset validation flags for initial load
              qtyError: false,
              priceError: false,
              priceErrorShown: false,
            };
          } catch (err) {
            console.error(
              `Failed to fetch current details for product ${productId}:`,
              err,
            );
            // Fallback: return original booking data with 0 stock if fetch fails
            return {
              ...booking,
              productId: productId,
              stock: 0, // Indicate failure to fetch stock
              tradePrice: booking.tradePrice || 0,
              unitId: booking.unit?.id || "",
              unitName: booking.unit?.name || "",
              sizeOrWeight: booking.product?.sizeOrWeight || 1,
              noOfBag: 0,
              bagQty:
                booking?.bookingQty && (booking.product?.sizeOrWeight || 1)
                  ? booking.bookingQty / (booking.product.sizeOrWeight || 1)
                  : 0,
              qtyError: false,
              priceError: false,
              priceErrorShown: false, // Reset errors
            };
          }
        });

        // Wait for all detail fetches to complete
        const updatedBookingListWithCurrentData =
          await Promise.all(detailFetchPromises);

        console.log(
          "Final updatedBookingList with current stock/price",
          updatedBookingListWithCurrentData,
        );
        setBookingList(updatedBookingListWithCurrentData);
        setSupLoading(false); // Done loading supplementary stock data
      } else {
        // Handle case where there are no bookings or required info (bookingPoint/childCategory) is missing
        setBookingList(data?.feed_bookings || []); // Set with original data if stock fetch isn't possible
      }

      // Set employee state - relies on the 'employees' state being populated,
      // which is handled by the existing useEffect dependency: useEffect(() => { getOne(id); }, [employees]);
      // Make sure 'employees' state is populated before this runs effectively.
      if (employees.length > 0 && data?.bookingPerson) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(data.bookingPerson),
        );
        setEmployee(matchedEmployee || null);
      }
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
        productId: "",
        unitId: "",
        bookingQty: "",
        bookingPrice: "",
        noteDetails: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = bookingList.filter((item, i) => i !== index);
    setBookingList(newList);
  };

  // const handleFieldChange = async (e, index) => {
  //   const { name, value } = e.target;

  //   const newList = [...bookingList];
  //   newList[index] = { ...newList[index], [name]: value };

  //   // if (name === "productId" && value) {
  //   //   try {
  //   //     const salesOrderService = new SalesOrderService();
  //   //     const productService = new ProductService();

  //   //     const currentPrice = await salesOrderService.getProductDailyPrice(
  //   //       value
  //   //     );
  //   //     newList[index].tradePrice = currentPrice || 0;

  //   //     const { unitId, unitName } = await productService.getProductById(value);

  //   //     const productDefaultStock = products.find(
  //   //       (item) => item.value === value
  //   //     ).stock;

  //   //     newList[index].unitId = unitId;
  //   //     newList[index].unitName = unitName;
  //   //     newList[index].stock = productDefaultStock;
  //   //   } catch (error) {
  //   //     console.error("Failed to fetch unit data", error);

  //   //     newList[index].tradePrice = 0;
  //   //     newList[index].unitId = "";
  //   //     newList[index].unitName = "";
  //   //   }
  //   // }
  //   if (name === 'productId' && value) {
  //     try {
  //       const salesOrderService = new SalesOrderService();
  //       const productService = new ProductService();

  //       const currentPrice = await salesOrderService.getProductDailyPrice(
  //         value
  //       );
  //       newList[index].tradePrice = currentPrice || 0;
  //       newList[index].bookingPrice = currentPrice || 0;

  //       const data = await productService.getProductDetailsById(value);

  //       const productDefaultStock =
  //         products.find((item) => item.value === value)?.stock || 0; // Add fallback for stock

  //       newList[index].unitId = data.unit.id;
  //       newList[index].unitName = data.unit.name;
  //       newList[index].stock = productDefaultStock;
  //       newList[index].noOfBag = parseInt(
  //         productDefaultStock / data.sizeOrWeight
  //       );
  //       newList[index].sizeOrWeight = parseInt(data.sizeOrWeight);
  //       // newList[index].bookingQty = parseInt(
  //       //   newList[index].bookingQty / newList[index].sizeOrWeight
  //       // );
  //     } catch (error) {
  //       console.error('Failed to fetch product data', error);
  //       newList[index].tradePrice = 0;
  //       newList[index].unitId = '';
  //       newList[index].unitName = '';
  //     }
  //   }

  //   if (name === 'bookingQty') {
  //     const stock = parseFloat(newList[index]?.stock || 0);
  //     const bookingQty = parseFloat(value);

  //     if (bookingQty > stock) {
  //       newList[index].qtyError = true;
  //     } else {
  //       newList[index].qtyError = false;
  //     }
  //   }

  //   if (name === 'bookingPrice') {
  //     const bookingPrice = parseFloat(value || 0);
  //     const tradePrice = parseFloat(newList[index]?.tradePrice || 0);

  //     if (bookingPrice < tradePrice) {
  //       if (!newList[index].priceErrorShown) {
  //         // Show the error toast only once
  //         toast.error('Insert a base price!');
  //         newList[index].priceErrorShown = true;
  //       }
  //       newList[index].priceError = true;
  //     } else {
  //       newList[index].priceError = false;
  //       newList[index].priceErrorShown = false;
  //     }
  //   }
  //   setBookingList(newList);
  //   console.log('Updated bookingList:', newList);
  // };

  // const handleFieldChange = async (e, index) => {
  //   const { name, value } = e.target;

  //   const newList = [...bookingList];
  //   newList[index] = { ...newList[index], [name]: value };

  //   if (name === 'productId' && value) {
  //     const isAlreadySelected = bookingList.findIndex(
  //       (item) => item.productId == value
  //     );
  //     // console.log("isAlreadySelected", isAlreadySelected);

  //     if (isAlreadySelected != index && isAlreadySelected !== -1) {
  //       return toast.error('Select different product!');
  //     }

  //     try {
  //       const salesOrderService = new SalesOrderService();
  //       const productService = new ProductService();

  //       const isProductCommission = commissionData.find(
  //         (commission) => commission.productId == Number(value)
  //       );

  //       const currentPrice = await salesOrderService.getProductDailyPrice(
  //         value
  //       );
  //       newList[index].tradePrice = currentPrice || 0;
  //       newList[index].bookingPrice = currentPrice || 0;

  //       const data = await productService.getProductDetailsById(value);

  //       if (isProductCommission) {
  //         newList[index].tradePrice = isProductCommission.currentProductAmount;
  //         newList[index].bookingPrice =
  //           isProductCommission.currentProductAmount;
  //       }

  //       const productDefaultStock =
  //         products.find((item) => item.value === value)?.stock || 0;

  //       newList[index].unitId = data.unit.id;
  //       newList[index].unitName = data.unit.name;
  //       newList[index].stock = productDefaultStock;
  //       newList[index].noOfBag = parseInt(
  //         productDefaultStock / data.sizeOrWeight
  //       );
  //       newList[index].sizeOrWeight = parseInt(data.sizeOrWeight);
  //     } catch (error) {
  //       console.error('Failed to fetch product data', error);
  //       newList[index].tradePrice = 0;
  //       newList[index].unitId = '';
  //       newList[index].unitName = '';
  //     }
  //   }

  //   if (name === 'bagQty') {
  //     const bagQty = parseFloat(value) || 0;
  //     const sizeOrWeight = parseFloat(newList[index]?.sizeOrWeight || 1);
  //     newList[index].bagQty = bagQty;
  //     newList[index].bookingQty = bagQty * sizeOrWeight;
  //   }

  //   if (name === 'bookingQty') {
  //     const stock = parseFloat(newList[index]?.stock || 0);
  //     const bookingQty = parseFloat(value);

  //     if (bookingQty > stock) {
  //       newList[index].qtyError = true;
  //     } else {
  //       newList[index].qtyError = false;
  //     }
  //   }

  //   if (name === 'bookingPrice') {
  //     const bookingPrice = parseFloat(value || 0);
  //     const tradePrice = parseFloat(newList[index]?.tradePrice || 0);

  //     if (bookingPrice < tradePrice) {
  //       if (!newList[index].priceErrorShown) {
  //         toast.error('Insert a base price!');
  //         newList[index].priceErrorShown = true;
  //       }
  //       newList[index].priceError = true;
  //     } else {
  //       newList[index].priceError = false;
  //       newList[index].priceErrorShown = false;
  //     }
  //   }

  //   setBookingList(newList);
  //   console.log('Updated bookingList:', newList);
  // };

  // with depotCost
  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;

    const newList = [...bookingList];
    newList[index] = { ...newList[index], [name]: value };

    if (name === "productId" && value) {
      const isAlreadySelected = bookingList.findIndex(
        (item) => item.productId == value,
      );

      if (isAlreadySelected != index && isAlreadySelected !== -1) {
        return toast.error("Select different product!");
      }

      try {
        const salesOrderService = new SalesOrderService();
        const productService = new ProductService();

        const isProductCommission = commissionData.find(
          (commission) => commission.productId == Number(value),
        );

        //  current price and depot cost
        const currentPrice =
          await salesOrderService.getProductDailyPrice(value);

        newList[index].currentPrice = currentPrice || 0; // <-- Add this
        const depotCost = bookingPoint?.feedDepotCost || 0;

        const data = await productService.getProductDetailsById(value);

        const productDefaultStock =
          products.find((item) => item.value === value)?.stock || 0;

        newList[index].unitId = data.unit.id;
        newList[index].unitName = data.unit.name;
        newList[index].stock = productDefaultStock;
        newList[index].noOfBag = parseInt(
          productDefaultStock / data.sizeOrWeight,
        );
        newList[index].sizeOrWeight = parseFloat(data.sizeOrWeight || 1);
        newList[index].basePrice = data.basePrice || 0; // <-- Add this

        //  including depotCost
        const sizeOfBag = parseFloat(data.sizeOrWeight || 1);
        const totalDepotCost = sizeOfBag * depotCost;

        if (isProductCommission) {
          const commissionPrice = parseFloat(
            isProductCommission.currentProductAmount || 0,
          );
          newList[index].tradePrice =
            parseFloat(commissionPrice || 0) + totalDepotCost;
          newList[index].bookingPrice =
            parseFloat(commissionPrice || 0) + totalDepotCost;
          // console.error('ttttttttttttttttttttttt', commissionPrice);
        } else {
          newList[index].tradePrice =
            parseFloat(basePrice || 0) + totalDepotCost;
          newList[index].bookingPrice =
            parseFloat(basePrice || 0) + totalDepotCost;
        }
      } catch (error) {
        console.error("Failed to fetch product data", error);
        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "bagQty") {
      const bagQty = parseFloat(value) || 0;
      const sizeOrWeight = parseFloat(newList[index]?.sizeOrWeight || 1);
      newList[index].bagQty = bagQty;
      newList[index].bookingQty = bagQty * sizeOrWeight;
    }

    if (name === "bookingQty") {
      const stock = parseFloat(newList[index]?.stock || 0);
      const bookingQty = parseFloat(value);

      if (bookingQty > stock) {
        newList[index].qtyError = true;
      } else {
        newList[index].qtyError = false;
      }
    }

    if (name === "bookingPrice") {
      const bookingPrice = parseFloat(value || 0);
      const tradePrice = parseFloat(newList[index]?.tradePrice || 0);

      if (bookingPrice < tradePrice) {
        if (!newList[index].priceErrorShown) {
          toast.error("Insert a base price!");
          newList[index].priceErrorShown = true;
        }
        newList[index].priceError = true;
      } else {
        newList[index].priceError = false;
        newList[index].priceErrorShown = false;
      }
    }

    setBookingList(newList);
    console.log("Updated bookingList:", newList);
  };

  console.log("subcategories", subcategories);

  console.log("childcategories", childcategories);

  // useEffect(() => {
  //   setSubCategoryId('');
  //   setChildCategoryId('');
  // }, [saleCategoryId]);

  // useEffect(() => {
  //   setChildCategoryId('');
  // }, [subCategoryId]);

  useEffect(() => {
    // Call getOne only when essential dropdown data is potentially ready
    if (id && bookingpoints.length > 0 && employees.length > 0) {
      getOne(id);
    }
  }, [id, employees, bookingpoints]);

  // Handle Dealer Change
  useEffect(() => {
    if (dealerId) {
      const fetchDealerBalance = async () => {
        try {
          const balanceData = await new DealerService().getDealerBalance(
            dealerId,
          );
          console.log("balanceData", balanceData);
          setReceiverBalance(balanceData?.balance);
        } catch (error) {
          console.error("Failed to fetch dealer balance:", error);
          setReceiverBalance(0);
        }
      };
      fetchDealerBalance();
    } else {
      setReceiverBalance(0);
    }
  }, [dealerId]);

  useEffect(() => {
    const fetchCommission = async () => {
      if (!dealerId) {
        // Prevent fetching if dealerId is not set
        setCommissionData([]);
        console.log("Dealer ID not set, clearing commission data."); // Log clearing
        return;
      }
      try {
        console.log(`Workspaceing commission for dealerId: ${dealerId}`); // Existing log
        // Fetch commission data using the service based on the selected dealerId
        const fetchedData =
          await new FeedCommissionService().getDealerCommissionsAmount(
            dealerId,
          );

        // *** ADD THIS DETAILED CONSOLE LOG ***
        console.log("--- Raw Dealer Commission Data Received ---");
        console.log(JSON.stringify(fetchedData, null, 2)); // Log the raw data clearly formatted
        // *** END CONSOLE LOG ***

        // Update the state with the fetched data
        setCommissionData(fetchedData || []); // Ensure it's an array even if null/undefined
        console.log("Commission data state updated."); // Log update confirmation
      } catch (err) {
        console.error("Failed to fetch dealer commissions:", err);
        toast.error("Could not load dealer commission details.");
        setCommissionData([]); // Reset on error
      }
    };

    fetchCommission();

    // This effect runs whenever dealerId changes
  }, [dealerId]);
  if (readLoading) return <Loading />;

  // *** END: Add useEffect for Fetching Commission Data ***
  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/old-feed-sales/feed-bookings">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>

        <h4 className="my-2">Update Feed Bookings </h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                <div className="grid grid-cols-2 gap-2">
                  <div className="">
                    <label className="form-label">Booking Point</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Booking point"
                      options={bookingpoints}
                      value={bookingPoint}
                      onChange={setBookingPoint}
                      isDisabled={true}
                    />
                  </div>
                  <div className="">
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
                  {/* <Select
                    label='Commission'
                    placeholder='Select Commission'
                    options={commissions}
                    value={commissionId}
                    onChange={(e) => setCommissionId(e.target.value)}
                  /> */}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Select
                    label="Sale Category"
                    placeholder="Sale Categories"
                    options={salescategories}
                    value={saleCategoryId}
                    onChange={(e) => setSaleCategoryId(e.target.value)}
                    disabled
                  />
                  <Select
                    label="SubCategory"
                    placeholder="SubCategory"
                    options={subcategories?.filter(
                      (sub) => sub?.cateId === parseInt(saleCategoryId),
                    )}
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                  />
                  <Select
                    label="ChildCategory"
                    placeholder="ChildCategory"
                    options={childcategories?.filter(
                      (chi) => chi?.subCateId === parseInt(subCategoryId),
                    )}
                    value={childCategoryId}
                    onChange={(e) => setChildCategoryId(e.target.value)}
                  />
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
                </div>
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
                      value={dealers.find((d) => d.value === dealerId)}
                      onChange={(selectedOption) => {
                        setDealerId(selectedOption ? selectedOption.value : "");
                      }}
                      isClearable
                      disabled={supLoading}
                    />
                  </div>

                  {/* Dealer Balance - 20% width */}
                  <div className="w-[20%]">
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
                  <Button
                    className="btn-sm btn-success-500 w-max bg-success-500" // Style as needed
                    text="View Dealer Commission"
                    onClick={openModal} // Call openModal on click
                    disabled={!dealerId} // Disable if no dealer is selected
                    type="button" // Important: Prevent form submission
                  />
                </div>
              </div>
            </div>
          </div>
          <h5 className="my-2">Add Items</h5>
          <div>
            <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-9 lg:grid-cols-11">
              <div className="col-span-2">Product</div>
              <div className="">Stock</div>
              {/* <div className=''>Unit</div> */}
              <div className="">MRP</div>
              <div className="">Base-Price</div>

              <div className="">B Qty</div>

              <div className="">Tr Price</div>
              <div className="">B Price</div>
              <div className="">Tl Price</div>
              <div className="">Note</div>
            </div>
            {bookingList.map((item, i) => (
              <div
                className="grid grid-cols-2 gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-4 md:grid-cols-9 lg:grid-cols-11"
                key={i}
              >
                <div className="col-span-2">
                  {/* <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={products}
                    name="productId"
                    value={
                      products.find((p) => p.value === item.productId) || null
                    }
                    onChange={(selectedOption) => {
                      const event = {
                        target: {
                          name: "productId",
                          value: selectedOption ? selectedOption.value : "",
                        },
                      };
                      handleFieldChange(event, i);
                    }}
                    isClearable
                    isDisabled={!childCategoryId}
                  /> */}
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={products}
                    name="productId"
                    value={
                      products.find((p) => p.value === item.productId) || null
                    }
                    onChange={(selectedOption) => {
                      const event = {
                        target: {
                          name: "productId",
                          value: selectedOption ? selectedOption.value : "",
                        },
                      };
                      handleFieldChange(event, i);
                    }}
                    isClearable
                    isDisabled={!childCategoryId}
                    filterOption={(option, inputValue) => {
                      // Always show the selected option
                      if (item.productId && option.value === item.productId) {
                        return true;
                      }
                      // Normal filtering for other options
                      return option.label
                        .toLowerCase()
                        .includes(inputValue.toLowerCase());
                    }}
                  />
                  {!childCategoryId && (
                    <span style={{ color: "red" }}>
                      Select a Sub & ChildCategory!
                    </span>
                  )}
                </div>
                {/* <div className="">
                  <Textinput
                    placeholder="Stock"
                    name="stock"
                    register={() => {}}
                    value={item?.stock}
                    dataIndex={i}
                    readOnly
                  />
                </div> */}
                <div className="text-center text-sm">
                  <p>{item?.stock} kg</p>
                  <p>({item.noOfBag} bags)</p>
                  {/* <Textinput
                    placeholder="Stock"
                    name="stock"
                    register={() => {}}
                    value={item?.stock}
                    dataIndex={i}
                    readOnly
                  />
                  <Textinput
                    placeholder="Bag"
                    name="bag"
                    register={() => {}}
                    value={item?.noOfBag}
                    dataIndex={i}
                    readOnly
                  /> */}
                </div>

                <div className="text-center text-sm">
                  <p>{item.basePrice}</p>
                </div>
                <div className="text-center text-sm">
                  <p>{item.currentPrice}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Textinput
                    placeholder="Bag Qty"
                    type="number"
                    name="bagQty"
                    value={item.bagQty || ""}
                    register={() => {}}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                  />
                  <p className="w-full text-xs">({item.bookingQty || 0} kg)</p>
                  {/* <span className='text-gray-600'>
                    = {item.bookingQty || 0} kg
                  </span> */}
                </div>

                <div>
                  <Textinput
                    placeholder="Tr Price"
                    type="number"
                    name="tradePrice"
                    register={() => {}}
                    value={item?.tradePrice}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                    readonly
                  />
                </div>
                <div>
                  <Textinput
                    placeholder="B Price"
                    type="number"
                    name="bookingPrice" // The state field being updated on change remains bookingPrice
                    register={() => {}}
                    value={item?.bookingPrice}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)} // onChange still updates item.bookingPrice
                    // readOnly={
                    //   // Make read-only if commission data for this product exists and has a 'currentProductAmount'
                    //   commissionData.some(
                    //     (c) =>
                    //       c.productId === item.productId &&
                    //       c.currentProductAmount != null
                    //   )
                    // }
                    // Optional: Styling for readOnly state
                    className={
                      commissionData.some(
                        (c) =>
                          c.productId === item.productId &&
                          c.currentProductAmount != null,
                      )
                        ? "cursor-not-allowed bg-slate-100 dark:bg-slate-600" // Adjust styling as needed
                        : ""
                    }
                  />
                  {/* Only show the 'less than trade price' error if NOT showing the commission price */}
                  {item.priceError &&
                    !commissionData.some(
                      (c) =>
                        c.productId === item.productId &&
                        c.currentProductAmount != null,
                    ) && (
                      <p style={{ color: "red", fontSize: "11px" }}>
                        Booking price cannot be less than trade price.
                      </p>
                    )}
                </div>
                {/* <div>
                  <Textinput
                    placeholder='B Qty'
                    type='number'
                    name='bookingQty'
                    register={() => {}}
                    value={item.bookingQty}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                    className={item.qtyError ? 'border-red-500' : ''}
                  />
                  {item.qtyError && (
                    <span className='text-red-500 text-sm'>exceed stock!</span>
                  )}
                </div> */}
                {/* <div className='flex gap-2 items-center'> */}

                <div>
                  <Textinput
                    placeholder="Tl Price"
                    name="totalPrice"
                    register={() => {}}
                    //value={item?.bookingPrice * item.bookingQty}
                    value={item?.bookingPrice * item.bagQty}
                    dataIndex={i}
                  />
                </div>
                <div>
                  <Textinput
                    placeholder="Note"
                    type="text"
                    name="noteDetails"
                    register={() => {}}
                    value={item.noteDetails}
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
      {isModalOpen && ( // Render the modal only if isModalOpen is true
        <Modal
          centered={true}
          activeModal={true}
          disableBackdrop={false}
          onClose={closeModal} // Function to call when modal should close
          title="Commission Details" // Title for the modal header
          className="" // Optional additional styling classes
        >
          {/* Content of the modal */}
          <DealerCommissionDetails data={commissionData} />
        </Modal>
      )}
    </div>
  );
};

export default FeedBookingUpdate;
