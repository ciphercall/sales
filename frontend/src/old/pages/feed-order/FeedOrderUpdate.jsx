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
import { Link, useNavigate, useParams } from "react-router-dom";
// Services
import DealerService from "@/services/DealerService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import CategoryService from "@/services/CategoryService.js";
import ProductService from "@/services/ProductService.js";
import UnitService from "@/services/UnitService.js";
import EmployeeService from "@/services/EmployeeService.js";
import DailyPriceService from "@/services/DailyPriceService.js";

import { convertAmountIntoWords } from "@/old/helpers/convertAmountIntoWords.js";
import Card from "@/old/components/ui/Card.jsx";
import { ChevronLeftIcon, ChevronDownIcon } from "@heroicons/react/24/solid";

// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import SubCategoryService from "@/services/SubCategoryService.js";
import FeedBookingService from "@/services/FeedBookingService.js";
import FeedOrderService from "@/services/FeedOrderService.js";
import FeedCommissionService from "@/services/FeedCommissionService.js";
import LabourInfoService from "@/services/LabourInfoService.js";
import permissions from "@/old/constant/permissions.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import Loading from "@/old/components/Loading.jsx";

import { calculateTotalAmount } from "@/old/util/calculateFeedCommissionPrice.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const FeedOrderUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [commissionData, setCommissionData] = useState([]);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  // Supplementary states
  const [feedBookings, setFeedBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sectorData, setSectorData] = useState([]);
  const [products, setProducts] = useState([]);

  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");
  const [labInfos, setLabInfos] = useState([]);

  //salesPerson
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [employeeCheck, setEmployeeCheck] = useState(null);
  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [details, setDetails] = useState(null);
  // Form States
  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [saleType, setSaleType] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [commissionId, setCommissionId] = useState("");
  const [transportType, setTransportType] = useState("");
  const [loadBy, setLoadBy] = useState("");
  const [isLabourBill, setIsLabourBill] = useState(false);
  const [transportBy, setTransportBy] = useState("");
  const [outTransportInfo, setOutTransportInfo] = useState("");
  const [dueAmount, setDueAmount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("Discount");
  const [fDiscount, setFDiscount] = useState(0);
  const [vat, setVat] = useState(0);
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState(0);
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState(false);
  const [transportCost, setTransportCost] = useState(0);
  const [othersCost, setOthersCost] = useState(0);
  const [depotCost, setDepotCost] = useState(0);
  const [billingAddress, setBillingAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");
  //outTransportInfo json data
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [driverPlace, setDriverPlace] = useState("");

  //othersCost
  const [othersName, setOthersName] = useState("");
  const [othersMoney, setOthersMoney] = useState("");
  const [showOthersName, setShowOthersName] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //
  const [sameAsAddress, setSameAsAddress] = useState(false);
  const [receiverBalance, setReceiverBalance] = useState(0);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [subTotal, setSubTotal] = useState(0);
  // Select2 states
  const [sector, setSector] = useState(null);

  const [orderList, setOrderList] = useState([
    {
      productId: "",
      stock: "",
      unitId: "",
      tradePrice: "",
      salePrice: "",
      qty: "",
      unitBatchNo: "",
    },
  ]);

  //with advanceAmount
  // useEffect(() => {
  //   // Calculate subtotal
  //   let localSubTotal = orderList.reduce(
  //     (acc, curr) => acc + parseFloat(curr?.qty) * parseFloat(curr?.salePrice),
  //     0
  //   );

  //   let subTotalAmount = isNaN(localSubTotal) ? 0 : localSubTotal;

  //   if (discountType === 'Discount' && !isNaN(discount)) {
  //     subTotalAmount -=
  //       subTotalAmount * (parseFloat(discount ? discount : 0) / 100);
  //   } else if (discountType === 'Flat Discount' && !isNaN(discount)) {
  //     subTotalAmount -= parseFloat(discount ? discount : 0);
  //   }

  //   // Subtract fixed discount
  //   subTotalAmount -= Number(fDiscount ? fDiscount : 0);

  //   // Calculate VAT
  //   const vatAmount = subTotalAmount * (Number(vat ? vat : 0) / 100) || 0;
  //   subTotalAmount += vatAmount;

  //   // Add other costs
  //   subTotalAmount += Number(depotCost);
  //   subTotalAmount += Number(transportCost);
  //   subTotalAmount += Number(othersMoney);

  //   // Update subTotal state
  //   setSubTotal(Math.round(subTotalAmount));

  //   // Calculate total amount by subtracting advanceAmount from subTotal
  //   const total = Math.round(subTotalAmount - Number(advanceAmount || 0));
  //   setTotalAmount(total);
  // }, [
  //   orderList,
  //   discount,
  //   discountType,
  //   fDiscount,
  //   vat,
  //   depotCost,
  //   transportCost,
  //   othersMoney,
  //   advanceAmount,
  // ]);

  //with subTotal and total different
  useEffect(() => {
    // Step 1: Calculate only product subtotal
    let localSubTotal = orderList.reduce(
      (acc, curr) =>
        acc + parseFloat(curr?.bagQty || 0) * parseFloat(curr?.salePrice || 0),
      0,
    );

    // Set subTotal as only product total
    setSubTotal(Math.round(localSubTotal));

    // Step 2: Start totalAmount calculation from localSubTotal
    let subTotalAmount = isNaN(localSubTotal) ? 0 : localSubTotal;

    // Apply Discount
    if (discountType === "Discount" && !isNaN(discount)) {
      subTotalAmount -=
        subTotalAmount * (parseFloat(discount ? discount : 0) / 100);
    } else if (discountType === "Flat Discount" && !isNaN(discount)) {
      subTotalAmount -= parseFloat(discount ? discount : 0);
    }

    // Subtract fixed discount
    subTotalAmount -= Number(fDiscount ? fDiscount : 0);

    // Add VAT
    const vatAmount = subTotalAmount * (Number(vat ? vat : 0) / 100) || 0;
    subTotalAmount += vatAmount;

    // Add extra costs
    // subTotalAmount += Number(depotCost || 0);
    subTotalAmount += Number(transportCost || 0);
    subTotalAmount += Number(othersMoney || 0);

    // Subtract advance booking
    const total = Math.round(subTotalAmount - Number(advanceAmount || 0));
    setTotalAmount(total);
  }, [
    orderList,
    discount,
    discountType,
    fDiscount,
    vat,
    depotCost,
    transportCost,
    othersMoney,
    advanceAmount,
  ]);

  console.log("sector", sector);

  useEffect(() => {
    setProducts([]); // Clear products when childCategoryId changes

    if (childCategoryId) {
      try {
        const getProductData = async () => {
          const productWithStock =
            await new ProductService().getFeedProductsWithStock(
              parseInt(childCategoryId),
              sector?.value, // Use optional chaining here
            );

          const productOptions =
            productWithStock?.data?.map((item) => ({
              // label: `${item.productName} (${item.closingBalance})`,
              label: `${item.shortName} (${item.closingBalance})`,
              value: item?.id,
              stock: item.closingBalance,
            })) || []; // Handle potential null or undefined cases

          //
          // Get currently selected product IDs from bookingList
          const selectedProductIds = orderList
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
        // Consider adding an error handling mechanism here, such as displaying an error message
      }
    }
  }, [childCategoryId, sector, orderList]);

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getFeedDealList();
      //const secData = await new SectorService().getSalesPointList();
      //const secData = await new SectorService().getSectorFilterList();
      const secData = await new SectorService().getSalesPointFilterList();
      const empData = await new EmployeeService().getSalesEmpList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      //const fBookData = await new FeedBookingService().getAll();
      const fBookData = await new FeedBookingService().getFeedBookList();
      const cmData = await new FeedCommissionService().getCommissionList();
      //const labData = await new LabourInfoService().getLabInfoList();

      setSectorData(secData);
      console.log("secData", secData);

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const fbooks = fBookData?.map((fbok) => ({
        label: `(${fbok?.bookingId}) (${fbok?.dealer?.dealerCode}) ${fbok?.dealer?.tradeName}-${fbok?.dealer?.zoneName} `,
        value: fbok?.id,
        secId: fbok?.bookingPoint?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
        address: del?.address,
      }));

      const secs = secData?.map((sec) => ({
        // label: sectorLabel(sec),
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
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
        label: `(${cmi?.commissionNo}) (${cmi?.dealer?.dealerCode}) ${cmi?.dealer?.tradeName} `,
        //label: cmi?.commissionNo,
        value: cmi?.id,
      }));
      // const lbs = labData?.map((lab) => ({
      //   // label: lab?.labourName,
      //   label: ` ${lab?.labourName}-${lab?.name}`,
      //   value: lab?.id,
      // }));
      setProducts(optProducts);
      setFeedBookings(fbooks);
      setSalesCategories(cates);
      setDealers(deals);
      setSectors(secs);
      setSectorData(secData);
      setEmployees(emps);
      setSubCategories(subs);
      setChildCategories(chils);
      setCommissions(comis);
      //setLabInfos(lbs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [
    setProducts,
    setFeedBookings,
    setDealers,
    setSectors,
    setEmployees,
    setSalesCategories,
    setSubCategories,
    setChildCategories,
    setCommissions,
  ]);
  //loadBy selected
  useEffect(() => {
    const fetchLabInfos = async () => {
      try {
        const labData = await new LabourInfoService().getLabInfoList();

        // Filter labInfos based on salesPointId (depotId)
        const filteredLabInfos = labData?.filter((lab) => {
          return String(lab?.depotId) === String(salesPointId);
        });

        const lbs = filteredLabInfos?.map((lab) => ({
          label: ` ${lab?.labourName}-${lab?.name}`,
          value: lab?.id,
        }));

        setLabInfos(lbs);

        if (filteredLabInfos && filteredLabInfos.length > 0) {
          setLoadBy(filteredLabInfos[0].id);
        } else {
          setLoadBy("");
        }
      } catch (error) {
        console.error("Error fetching labour info:", error);
      }
    };

    if (salesPointId) {
      fetchLabInfos();
    } else {
      setLabInfos([]);
      setLoadBy(""); // Clear loadBy when salesPointId is cleared
    }
  }, [salesPointId]);
  //loadBy to checkbox
  useEffect(() => {
    if (loadBy) {
      // If a labourName is selected, auto-check the checkbox
      setIsLabourBill(true);
    }
  }, [loadBy]);

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    // Validate order details before proceeding
    const invalidOrder = orderList.some((item) => {
      const stock = parseFloat(item.stock || 0);
      const qty = parseFloat(item.qty || 0);
      const salePrice = parseFloat(item.salePrice || 0);
      const tradePrice = parseFloat(item.tradePrice || 0);

      // Check if qty exceeds stock
      if (qty > stock) {
        toast.error("Quantity exceeds available stock!");
        return true;
      }

      // Check if salePrice is less than tradePrice without override
      if (salePrice < tradePrice && (!pOverRideBy || !employeeCheck)) {
        toast.error("Sale Price cannot be less than Trade Price!");
        return true;
      }

      return false;
    });

    if (invalidOrder) {
      return; // Stop execution if any validation fails
    }

    // Validate dates: dueDate should not be earlier than invoiceDate
    const formattedInvoiceDate = dayjs(invoiceDate);
    const formattedDueDate = dayjs(dueDate);

    if (formattedDueDate.isBefore(formattedInvoiceDate)) {
      toast.error("Due Date cannot be earlier than Invoice Date!");
      return; // Stop execution if validation fails
    }

    // transportBy company validation by transportCost
    if (
      transportBy === "Company" &&
      (!transportCost || transportCost === "0")
    ) {
      toast.error("TransportCost is required when TransportBy is Company!");
      return;
    }

    setLoading(true);
    try {
      if (!sector) {
        throw new Error("Please select sector!");
      }

      const outTransportInfo = {};
      if (driverName && driverPhone && driverPlace) {
        outTransportInfo.driverName = driverName;
        outTransportInfo.driverPhone = driverPhone;
        outTransportInfo.driverPlace = driverPlace;
      }

      const overrideByValue = pOverRideBy
        ? `${employeeCheck ? `${employeeCheck.label}` : ""}`
        : "No";

      const othersCost = {};
      if (othersName && othersMoney) {
        othersCost.othersName = othersName;
        othersCost.othersMoney = othersMoney;
      }

      const payload = {
        companyId: 2,
        bookingId,
        saleCategoryId,
        subCategoryId,
        childCategoryId,
        dealerId,
        salesPointId: sector?.value,
        saleType,
        salesPerson: employee?.value,
        commissionId,
        transportType,
        loadBy,
        isLabourBill,
        transportBy,
        outTransportInfo,
        subTotal,
        dueAmount,
        totalAmount,
        discount,
        discountType,
        fDiscount,
        vat,
        invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
        dueDate: dayjs(dueDate).format("YYYY-MM-DD"),
        pOverRideBy: overrideByValue,
        transportCost,
        othersCost,
        depotCost,
        billingAddress,
        deliveryAddress,
        note,
        status,
        feed_details: orderList
          ?.filter((item) => item?.qty && item.salePrice)
          ?.map((item) => ({
            productId: item?.productId || "",
            unitId: item?.unitId || "",
            tradePrice: item?.tradePrice || 0,
            salePrice: item?.salePrice || 0,
            qty: item?.qty || 0,
            unitBatchNo: item?.unitBatchNo || "",
          })),
        _method: "PUT",
      };

      console.log(payload);

      // Call the update service
      await new FeedOrderService().update(id, payload);

      const msg = "Feed Order Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-feed-sales/feed-orders");
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false);
    }
  }

  async function getOne(id) {
    setReadLoading(true);

    try {
      const data = await new FeedOrderService().getOne(id);

      setDetails(data);

      setBookingId(data?.booking?.id);
      setSaleCategoryId(data?.saleCategory?.id);
      setSubCategoryId(data?.subCategory?.id);
      setChildCategoryId(data?.childCategory?.id);

      setDealerId(data?.dealer?.id);

      const matchedSector = sectors.find(
        (sec) => String(sec.value) === String(data?.sector?.id),
      );
      setSector(matchedSector || null);
      setSalesPointId(data?.sector?.id);

      setSaleType(data?.saleType);

      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(data?.salesPerson),
        );
        setEmployee(matchedEmployee || null);
      }
      setCommissionId(data?.commission?.id);
      setTransportType(data?.transportType);
      setIsLabourBill(data.isLabourBill?.toLowerCase() === "true");
      setLoadBy(data?.labInfo?.id);
      setTransportBy(data?.transportBy);
      setOutTransportInfo(data?.outTransportInfo);
      setSubTotal(data?.subTotal);
      setDueAmount(data?.dueAmount);
      setTotalAmount(data?.totalAmount);
      setDiscount(data?.discount);
      setDiscountType(data?.discountType);
      setFDiscount(data?.fDiscount);
      setVat(data?.vat);
      setInvoiceDate(data?.invoiceDate);
      setDueDate(data?.dueDate);
      //setPOverRideBy(data.pOverRideBy?.toLowerCase() === 'true');
      // Handle pOverRideBy and authorized person (employeeCheck)
      if (data.pOverRideBy && data.pOverRideBy !== "No") {
        setPOverRideBy(true);

        const matchedAuthorizedEmployee = employees.find(
          (emp) => emp.label === data.pOverRideBy,
        );
        setEmployeeCheck(matchedAuthorizedEmployee || null);
      } else {
        setPOverRideBy(false);
        setEmployeeCheck(null);
      }
      setTransportCost(data?.transportCost);
      setOthersCost(data?.othersCost);
      setDepotCost(data?.depotCost);
      setBillingAddress(data?.billingAddress);
      setDeliveryAddress(data?.deliveryAddress);
      setNote(data?.note || "");
      setStatus(data?.status);
      setAdvanceAmount(data?.booking?.advanceAmount);

      // outTransportInfo json data
      if (data?.outTransportInfo) {
        setDriverName(data.outTransportInfo.driverName || "");
        setDriverPhone(data.outTransportInfo.driverPhone || "");
        setDriverPlace(data.outTransportInfo.driverPlace || "");
      }

      // othersCost json data
      if (data?.othersCost) {
        setOthersName(data.othersCost.othersName || "");
        setOthersMoney(data.othersCost.othersMoney || "");
      }
      // Map through sales_orders to set productId and unitId for each booking item
      const updatedOrderList = data?.feed_details?.map((order) => ({
        ...order,
        bagQty:
          order?.qty && order?.product?.sizeOrWeight
            ? order.qty / order.product.sizeOrWeight
            : 0,
        qty: order?.qty,
        productId: order?.product?.id || "",
        unitId: order?.unit?.id || "",
        unitName: order?.unit?.name || "",
        sizeOrWeight: order?.product?.sizeOrWeight || 1,
      }));
      setOrderList(updatedOrderList || []);
      //setOrderList(data?.sales_details || []);
    } catch (err) {
      console.log(err);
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
    setOrderList([
      ...orderList,
      {
        productId: "",
        unitId: "",
        tradePrice: "",
        salePrice: "",
        qty: "",
        unitBatchNo: "",
      },
    ]);
  };

  // const removeField = (index) => {
  //   const newList = orderList.filter((item, i) => i !== index);
  //   setOrderList(newList);
  // };

  //2
  const removeField = (index) => {
    const newList = orderList.filter((item, i) => i !== index);

    // Recalculate bookingKGQty in case it's missing or not updated
    const updatedList = newList.map((item) => {
      const bagQty = parseFloat(item.bagQty || 0);
      const sizeOrWeight = parseFloat(item.sizeOrWeight || 1);
      return {
        ...item,
        bookingKGQty: bagQty * sizeOrWeight,
      };
    });

    setOrderList(updatedList);

    // -------- Recalculate depotCost --------
    if (sectorData.length > 0 && sector) {
      const depotRate = parseFloat(
        sectorData.find((data) => data.id === parseInt(sector.value))
          ?.feedDepotCost || 0,
      );

      const totalBookingKGQty = updatedList.reduce((sum, item) => {
        return sum + (parseFloat(item.bookingKGQty) || 0);
      }, 0);

      const totalDepotCost = totalBookingKGQty * depotRate;
      setDepotCost(totalDepotCost);
    }
  };

  // Inside your SalesOrderForm currentPrice to tradePrice and productId to unitId & Name
  // const handleFieldChange = async (e, index) => {
  //   const { name, value } = e.target;

  //   const newList = [...orderList];
  //   newList[index] = { ...newList[index], [name]: value };

  //   if (name === "productId" && value) {
  //     try {
  //       if (!dealerId) {
  //         return toast.error("Select dealer first!");
  //       }

  //       const isAlreadySelected = orderList.findIndex(
  //         (item) => item.productId == value,
  //       );

  //       if (isAlreadySelected != index && isAlreadySelected !== -1) {
  //         return toast.error("Select different product!");
  //       }

  //       newList[index].categoryId = Number(saleCategoryId);
  //       newList[index].subCategoryId = Number(subCategoryId);
  //       newList[index].childCategoryId = Number(childCategoryId);

  //       const feedOrderService = new FeedOrderService();
  //       const productService = new ProductService();

  //       const productCommission = commissionData.find(
  //         (commission) => commission.productId == Number(value),
  //       );

  //       const currentPrice =
  //         await feedOrderService.getFeedProductDailyPrice(value);
  //       const data = await productService.getProductDetailsById(value);
  //       const { unitId, unitName } = await productService.getProductById(value);

  //       const productDefaultStock = products.find(
  //         (item) => item.value === value,
  //       ).stock;

  //       newList[index].unitId = unitId || "";
  //       newList[index].unitName = unitName || "";
  //       newList[index].stock = productDefaultStock;

  //       const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
  //       const noOfBag = parseInt(productDefaultStock / sizeOrWeight);

  //       newList[index].noOfBag = noOfBag;
  //       newList[index].sizeOrWeight = sizeOrWeight;
  //       newList[index].basePrice = parseFloat(data.basePrice) || 0;
  //       newList[index].currentPrice = parseFloat(currentPrice) || 0;

  //       const depotCostPerBag = parseFloat(
  //         sectorData.find((s) => s.id === parseInt(sector?.value))
  //           ?.feedDepotCost || 0,
  //       );
  //       const totalDepotCost = sizeOrWeight * depotCostPerBag;

  //       if (productCommission) {
  //         const commissionPrice = Number(
  //           productCommission.currentProductAmount,
  //         );
  //         newList[index].tradePrice = commissionPrice + totalDepotCost;
  //         newList[index].salePrice = commissionPrice + totalDepotCost;
  //       } else {
  //         newList[index].tradePrice =
  //           (parseFloat(currentPrice) || 0) + totalDepotCost;
  //         newList[index].salePrice =
  //           (parseFloat(currentPrice) || 0) + totalDepotCost;
  //       }
  //     } catch (error) {
  //       console.error("Failed to fetch trade price or product details:", error);
  //       newList[index].tradePrice = 0;
  //       newList[index].unitId = "";
  //       newList[index].unitName = "";
  //     }
  //   }

  //   if (name === "bagQty") {
  //     const bagQty = parseFloat(value) || 0;
  //     const sizeOrWeight = parseFloat(newList[index]?.sizeOrWeight || 1);
  //     newList[index].bagQty = bagQty;
  //     newList[index].qty = bagQty * sizeOrWeight;
  //     const qty = parseFloat(value);

  //     if (qty > newList[index].noOfBag) {
  //       newList[index].qtyError = true;
  //     } else {
  //       newList[index].qtyError = false;
  //       newList[index].bookingKGQty = qty * sizeOrWeight;

  //       if (sectorData.length > 0 && sector) {
  //         const result = sectorData.find(
  //           (data) => data.id == parseInt(sector.value),
  //         )?.feedDepotCost;

  //         const totalBookingKGQty = newList.reduce((total, item) => {
  //           return total + (parseFloat(item.bookingKGQty) || 0);
  //         }, 0);
  //         const depotCosting = totalBookingKGQty * Number(result);
  //         setDepotCost(depotCosting);
  //       }
  //     }
  //   }

  //   if (name === "salePrice") {
  //     const tradePrice = parseFloat(newList[index]?.tradePrice || 0);
  //     const salePrice = parseFloat(value || 0);

  //     if (salePrice < tradePrice) {
  //       if (!pOverRideBy || !employeeCheck) {
  //         newList[index].salePriceError = true;
  //         newList[index].salePriceErrorMessage = "insert a base price";
  //       } else {
  //         newList[index].salePriceError = false;
  //         newList[index].salePriceErrorMessage = "";
  //       }
  //     } else {
  //       newList[index].salePriceError = false;
  //       newList[index].salePriceErrorMessage = "";
  //     }
  //   }

  //   setOrderList(newList);
  // };

  //2
  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;

    const isSameProduct =
      name === "productId" &&
      String(orderList[index]?.productId) === String(value);

    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };

    if (name === "productId" && value) {
      try {
        if (!dealerId) {
          return toast.error("Select dealer first!");
        }

        const isAlreadySelected = orderList.findIndex(
          (item) => item.productId == value,
        );

        if (isAlreadySelected != index && isAlreadySelected !== -1) {
          return toast.error("Select different product!");
        }

        newList[index].categoryId = Number(saleCategoryId);
        newList[index].subCategoryId = Number(subCategoryId);
        newList[index].childCategoryId = Number(childCategoryId);

        const feedOrderService = new FeedOrderService();
        const productService = new ProductService();

        const productCommission = commissionData.find(
          (commission) => commission.productId == Number(value),
        );

        const currentPrice =
          await feedOrderService.getFeedProductDailyPrice(value);

        const data = await productService.getProductDetailsById(value);

        const { unitId, unitName } = await productService.getProductById(value);

        const productDefaultStock = products.find(
          (item) => item.value === value,
        ).stock;

        newList[index].unitId = unitId || "";
        newList[index].unitName = unitName || "";
        newList[index].stock = productDefaultStock;

        const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
        const noOfBag = parseInt(productDefaultStock / sizeOrWeight);

        newList[index].noOfBag = noOfBag;
        newList[index].sizeOrWeight = sizeOrWeight;
        newList[index].basePrice = parseFloat(data.basePrice) || 0;
        newList[index].currentPrice = parseFloat(currentPrice) || 0;

        const depotCostPerBag = parseFloat(
          sectorData.find((s) => s.id === parseInt(sector?.value))
            ?.feedDepotCost || 0,
        );

        const totalDepotCost = sizeOrWeight * depotCostPerBag;

        // =====================================================
        // ONLY REQUIRED FIX
        // =====================================================
        if (!isSameProduct) {
          const commissionAmount = productCommission
            ? parseFloat(
                calculateTotalAmount(productCommission, data.basePrice),
              ) || 0
            : null;

          const baseUnitPrice =
            commissionAmount !== null
              ? commissionAmount
              : parseFloat(currentPrice) || 0;

          newList[index].tradePrice = baseUnitPrice + totalDepotCost;

          newList[index].salePrice = baseUnitPrice + totalDepotCost;
        }
        // =====================================================
        // END FIX
        // =====================================================
      } catch (error) {
        console.error("Failed to fetch trade price or product details:", error);

        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "bagQty") {
      const bagQty = parseFloat(value) || 0;
      const sizeOrWeight = parseFloat(newList[index]?.sizeOrWeight || 1);

      newList[index].bagQty = bagQty;
      newList[index].qty = bagQty * sizeOrWeight;

      const qty = parseFloat(value);

      if (qty > newList[index].noOfBag) {
        newList[index].qtyError = true;
      } else {
        newList[index].qtyError = false;
        newList[index].bookingKGQty = qty * sizeOrWeight;

        if (sectorData.length > 0 && sector) {
          const result = sectorData.find(
            (data) => data.id == parseInt(sector.value),
          )?.feedDepotCost;

          const totalBookingKGQty = newList.reduce((total, item) => {
            return total + (parseFloat(item.bookingKGQty) || 0);
          }, 0);

          const depotCosting = totalBookingKGQty * Number(result);

          setDepotCost(depotCosting);
        }
      }
    }

    if (name === "salePrice") {
      const tradePrice = parseFloat(newList[index]?.tradePrice || 0);

      const salePrice = parseFloat(value || 0);

      if (salePrice < tradePrice) {
        if (!pOverRideBy || !employeeCheck) {
          newList[index].salePriceError = true;
          newList[index].salePriceErrorMessage = "insert a base price";
        } else {
          newList[index].salePriceError = false;
          newList[index].salePriceErrorMessage = "";
        }
      } else {
        newList[index].salePriceError = false;
        newList[index].salePriceErrorMessage = "";
      }
    }

    setOrderList(newList);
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
    getOne(id);
  }, [employees]);

  // Handle Dealer Change
  const handleDealerChange = (selectedOption) => {
    if (selectedOption) {
      setDealerId(selectedOption.value);
      setBillingAddress(selectedOption.address);
      if (sameAsAddress) {
        setDeliveryAddress(selectedOption.address);
      }
    } else {
      setDealerId("");
      setBillingAddress("");
      setDeliveryAddress("");
    }
  };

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

  // Handle Checkbox Change
  const handleCheckboxChange = (e) => {
    const isChecked = e.target.checked;
    setSameAsAddress(isChecked);

    if (isChecked) {
      setDeliveryAddress(billingAddress);
    } else {
      setDeliveryAddress("");
    }
  };
  useEffect(() => {
    if (sameAsAddress) {
      setDeliveryAddress(billingAddress);
    }
  }, [billingAddress, sameAsAddress]);

  useEffect(() => {
    const fetchCommission = async () => {
      try {
        // Fetch commission data using the service based on the selected dealerId
        const fetchedData =
          await new FeedCommissionService().getDealerCommissionsAmount(
            dealerId,
          );
        // Update the state with the fetched data
        setCommissionData(fetchedData || []); // Ensure it's an array even if null/undefined
      } catch (err) {
        console.error("Failed to fetch dealer commissions:", err);
        toast.error("Could not load dealer commission details.");
        setCommissionData([]); // Reset on error
      }
    };

    // Only fetch if a dealer is selected
    if (dealerId) {
      fetchCommission();
    } else {
      // Clear data if dealer is deselected or not yet loaded
      setCommissionData([]);
    }
    // This effect runs whenever dealerId changes
  }, [dealerId]);
  if (readLoading) return <Loading />;

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/old-feed-sales/feed-orders">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>

        <h4 className="my-2">Update Feed Orders </h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                <div className="grid grid-cols-2 gap-2">
                  <div className="">
                    <label className="form-label">Sales Point</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Sales point"
                      options={sectors}
                      value={sector}
                      // onChange={setSector}
                      // isDisabled={true}
                      onChange={(selected) => {
                        setSector(selected);
                        setSalesPointId(selected?.value);
                      }}
                      isDisabled={supLoading}
                      required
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
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Select
                    label="Category"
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
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Select
                    label="Sale Type"
                    placeholder=" Sale type"
                    options={[
                      {
                        label: "Wholesale",
                        value: "Wholesale",
                      },
                      { label: "Retail", value: "Retail" },
                      { label: "Bulk Sale", value: "Bulk Sale" },
                      { label: "Online Sale", value: "Online Sale" },
                    ]}
                    value={saleType}
                    onChange={(e) => setSaleType(e.target.value)}
                  />
                  <Textinput
                    label="Invoice Date"
                    placeholder="Invoice Date"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                  />
                  <Textinput
                    label="Due Date"
                    placeholder="Due Date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <Select
                      label="Transport Type"
                      placeholder="Transport Type"
                      options={[
                        {
                          label: "By Track",
                          value: "By Track",
                        },
                        { label: "By PickUp", value: "By PickUp" },
                        { label: "By Van", value: "By Van" },
                        { label: "By Own", value: "By Own" },
                      ]}
                      value={transportType}
                      onChange={(e) => setTransportType(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <div className="flex h-full items-center">
                      <Checkbox
                        label="Is Labour Bill"
                        type="checkbox"
                        value={isLabourBill}
                        onChange={() => {
                          const newVal = !isLabourBill;
                          setIsLabourBill(newVal);
                          if (!newVal) setLoadBy("");
                        }}
                        activeClass="outline-1 outline-primary-500 bg-primary-500"
                      />
                    </div>
                    <p className="ml-2 mt-1 text-xs text-red-500">
                      * যদি লেবার বিল না থাকে, তবে এই চেকবক্সটি আনচেক করুন।
                    </p>
                  </div>
                  <Select
                    label="LoadBy"
                    placeholder="LoadBy"
                    options={labInfos}
                    // value={loadBy}
                    value={labInfos.find((lab) => lab.value === loadBy) || null}
                    onChange={(e) => setLoadBy(e.target.value)}
                    // required
                    // disabled={true}
                  />
                  <Select
                    label="TransportBy"
                    placeholder="TransportBy"
                    options={[
                      {
                        label: "Company(PF)",
                        value: "Company",
                      },
                      { label: "Dealer", value: "Dealer" },
                      { label: "Others", value: "Others" },
                    ]}
                    value={transportBy}
                    onChange={(e) => setTransportBy(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Renderer
                    permissions={[permissions.feedOrder.saleAuthorized]}
                  >
                    <Checkbox
                      label="Checked Authorized"
                      type="checkbox"
                      value={pOverRideBy}
                      onChange={() => setPOverRideBy(!pOverRideBy)}
                      activeClass="outline-1 outline-primary-500 bg-primary-500"
                    />
                    {pOverRideBy ? (
                      <>
                        <div className="">
                          <label className="form-label">
                            Authorized Person
                          </label>
                          <Select2
                            className="react-select"
                            classNamePrefix="select"
                            placeholder="Auth Person"
                            options={employees}
                            value={employeeCheck}
                            onChange={setEmployeeCheck}
                            isDisabled={supLoading}
                            disabled={!pOverRideBy}
                            required={pOverRideBy}
                          />
                          <p className="text-sm font-bold text-red-500">
                            {!pOverRideBy
                              ? "Enable pOverRideBy to activate gp"
                              : null}
                          </p>
                        </div>
                      </>
                    ) : null}
                  </Renderer>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
                {/* <h6 className=''>Delivery Address</h6> */}
                <div className="grid grid-cols-2 gap-2"></div>
                <div className="grid grid-cols-3 items-end gap-2">
                  {" "}
                  {/* Use items-end for alignment */}
                  <div className="">
                    <label className="form-label">Dealer</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Dealer"
                      options={dealers}
                      value={dealers.find((d) => d.value === dealerId)}
                      onChange={handleDealerChange}
                      isClearable
                    />
                  </div>
                  <div className="">
                    {" "}
                    {/* Removed fixed width for flexibility */}
                    <label className="form-label" style={{ color: "red" }}>
                      {" "}
                      {/* Consistent Label */}
                      Dealer Balance
                    </label>
                    {/* Using Textinput for consistency, but display balance inside */}
                    <Textinput
                      placeholder="Dealer Balance"
                      type="text"
                      readonly
                      value={`৳ ${
                        receiverBalance != null ? receiverBalance : "0.00"
                      }`} // Display balance
                      className={`font-bold ${
                        // Apply color dynamically
                        receiverBalance != null && receiverBalance < 0
                          ? "!text-red-500"
                          : "!text-green-500"
                      } border-none bg-transparent p-0`} // Minimal styling to look like text
                    />
                  </div>
                  {/* *** START: Add Commission Button *** */}
                  <div className="flex items-end">
                    {" "}
                    <Button
                      className="btn-sm btn-success-500 w-max bg-success-500" // Style as needed
                      text="View Commission"
                      onClick={openModal} // Call openModal on click
                      disabled={!dealerId} // Disable if no dealer is selected
                      type="button" // Important: Prevent form submission
                    />
                  </div>
                  {/* *** END: Add Commission Button *** */}
                </div>{" "}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Textinput
                      label="Driver Name "
                      placeholder="Driver Name"
                      name="driverName"
                      register={() => {}}
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Textinput
                      label="Driver Phone"
                      placeholder="+880..."
                      type="text"
                      name="driverPhone"
                      register={() => {}}
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <Textarea
                      label="Vehicle Details"
                      placeholder="Vehicle Details"
                      value={driverPlace}
                      onChange={(e) => setDriverPlace(e.target.value)}
                    />
                  </div>
                  <div className="">
                    <Textarea
                      label="Billing Address"
                      placeholder="Billing Address"
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center justify-center">
                    <label className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={sameAsAddress}
                        onChange={handleCheckboxChange}
                        className="h-4 w-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
                      />
                      <span className="text-sm text-white">SameAsAddress</span>
                    </label>
                  </div>
                  <div className="">
                    <Textarea
                      label="Delivery Address"
                      placeholder="Delivery Address"
                      value={deliveryAddress}
                      onChange={(e) => {
                        setSameAsAddress(false); // Uncheck if user manually changes delivery address
                        setDeliveryAddress(e.target.value);
                      }}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <Textarea
                    label="Note"
                    placeholder="Note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
                {/* <br></br> */}
              </div>
            </div>
          </div>
          <div className="flex w-full flex-col gap-1 p-3">
            <h5 className="my-2">Add Items</h5>
            {/* Scroll wrapper with hidden scrollbar but content still scrolls */}
            <div className="scrollbar-hide w-full overflow-x-auto">
              {/* Optional: Hide scrollbar via custom class */}
              <style jsx>{`
                .scrollbar-hide::-webkit-scrollbar {
                  display: none;
                }
                .scrollbar-hide {
                  -ms-overflow-style: none;
                  scrollbar-width: none;
                }
              `}</style>
              {/* Header row — minimum width keeps column layout intact on small screens */}
              <div className="grid min-w-[900px] grid-cols-11 gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white">
                {" "}
                <div className="col-span-2">Product</div>
                <div className="">Stock</div>
                {/* <div className=''>Unit</div> */}
                <div className="">MRP</div>
                <div className="">Base-Price</div>
                <div className="">Bag Qty</div>
                <div className="">Tr Price</div>
                <div className="">S Price</div>
                <div className="">UB No</div>
                <div className="">Tl Price</div>
              </div>
              {orderList.map((item, i) => (
                <div
                  className="grid min-w-[900px] grid-cols-11 gap-1 border-b border-primary-500 p-2"
                  key={i}
                >
                  {/* <div className='col-span-2'>
                  <Select2
                    className='react-select'
                    classNamePrefix='select'
                    options={products}
                    name='productId'
                    value={
                      products.find((p) => p.value === item.productId) || null
                    }
                    onChange={(selectedOption) => {
                      const event = {
                        target: {
                          name: 'productId',
                          value: selectedOption ? selectedOption.value : '',
                        },
                      };
                      handleFieldChange(event, i);
                    }}
                    isClearable
                    isDisabled={!childCategoryId}
                  />
                  {!childCategoryId && (
                    <span style={{ color: 'red' }}>
                      Select a Sub & ChildCategory!
                    </span>
                  )}
                </div> */}
                  <div className="col-span-2">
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
                      menuPortalTarget={document.body} // 👈 This renders the dropdown outside the scroll container
                      styles={{
                        menuPortal: (base) => ({ ...base, zIndex: 9999 }), // Make sure it's on top
                      }}
                    />
                  </div>
                  {/* <div className=''>
                  <Textinput
                    placeholder='Stock'
                    name='stock'
                    register={() => {}}
                    value={item?.stock}
                    dataIndex={i}
                    readOnly
                  />
                </div> */}
                  <div className="text-center text-sm">
                    <p>{item?.stock} kg</p>
                    <p>({item.noOfBag} bags)</p>
                  </div>
                  {/* <div className=''>
                  <Textinput
                    placeholder='Unit Name'
                    name='unitName'
                    register={() => {}}
                    value={item?.unitName}
                    dataIndex={i}
                    readOnly
                  />
                </div> */}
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
                    <p className="w-full text-xs">
                      ({item.bagQty * item.sizeOrWeight || 0} kg)
                    </p>
                  </div>
                  <div>
                    <Textinput
                      placeholder="Tr Price"
                      type="number"
                      name="tradePrice"
                      register={() => {}}
                      value={item?.tradePrice || ""}
                      dataIndex={i}
                      onChange={(e) => handleFieldChange(e, i)}
                      readonly
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder="S Price"
                      type="number"
                      name="salePrice"
                      register={() => {}}
                      value={item?.salePrice || ""}
                      dataIndex={i}
                      onChange={(e) => handleFieldChange(e, i)}
                    />
                    {item.salePriceError && (
                      <p className="text-sm font-bold text-red-500">
                        {item.salePriceErrorMessage}
                      </p>
                    )}
                  </div>
                  {/* <div>
                  <Textinput
                    placeholder='Qty'
                    type='number'
                    name='qty'
                    register={() => {}}
                    value={item.qty}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                    className={item.qtyError ? 'border-red-500' : ''}
                  />
                  {item.qtyError && (
                    <span className='text-red-500 text-sm'>exceed stock!</span>
                  )}
                </div> */}

                  <div>
                    <Textinput
                      placeholder="UB No"
                      type="number"
                      name="unitBatchNo"
                      register={() => {}}
                      value={item.unitBatchNo}
                      dataIndex={i}
                      onChange={(e) => handleFieldChange(e, i)}
                    />
                  </div>
                  <div>
                    <Textinput
                      placeholder="Tl Price"
                      name="totalPrice"
                      register={() => {}}
                      value={item?.salePrice * item?.bagQty}
                      dataIndex={i}
                    />
                  </div>

                  <div className="pt-1">
                    <Button
                      onClick={() => removeField(i)}
                      text="Delete"
                      className="btn-sm btn-danger-500 bg-danger-500"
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
          </div>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:gap-10">
            <div className="flex translate-y-2 flex-wrap gap-1">
              <p className="font-semibold">In Words :</p>
              <p>{convertAmountIntoWords(totalAmount)}</p>
            </div>
            <Card>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <div>
                  <Textinput
                    label="Depot Cost(View Only)"
                    placeholder="Depot Cost"
                    type="number"
                    value={depotCost}
                    onChange={(e) => setDepotCost(e.target.value)}
                    readonly
                  />
                </div>
                <Textinput
                  label="SubTotal Amount"
                  placeholder="SubTotal Amount"
                  type="number"
                  className="text-xl font-bold"
                  value={subTotal}
                  readonly
                />
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <Textinput
                  label="Vat"
                  placeholder="Vat"
                  type="number"
                  value={vat}
                  onChange={(e) => setVat(e.target.value)}
                />
                <Select
                  label="Discount Type"
                  placeholder="Select Discount"
                  options={[
                    {
                      label: "Discount(%)",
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

                <Textinput
                  label="Transport Cost"
                  placeholder="Transport Cost"
                  type="number"
                  value={transportCost}
                  onChange={(e) => setTransportCost(e.target.value)}
                />
                {/* OthersCost */}
                <div
                  className={`mb-2 mt-3 rounded border border-gray-300 px-2 pt-2 ${
                    showOthersName && "pb-2"
                  }`}
                >
                  <div style={{ marginBottom: "10px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        marginBottom: "8px",
                      }}
                    >
                      <span
                        style={{ marginRight: "8px", cursor: "pointer" }}
                        onClick={() => setShowOthersName(!showOthersName)}
                      >
                        {showOthersName ? (
                          <ChevronDownIcon
                            style={{ width: "20px", height: "20px" }}
                          />
                        ) : (
                          <ChevronLeftIcon
                            style={{ width: "20px", height: "20px" }}
                          />
                        )}
                      </span>

                      <label className="text-sm">Others Cost</label>
                    </div>

                    <Textinput
                      placeholder="Amount"
                      type="number"
                      value={othersMoney}
                      onChange={(e) => setOthersMoney(e.target.value)}
                    />
                  </div>

                  {showOthersName && (
                    <div
                      style={{ marginTop: "10px", transition: "all 0.3s ease" }}
                    >
                      <Textinput
                        //label='Others Name'
                        placeholder="Cost Ex.(Bag)"
                        type="text"
                        value={othersName}
                        onChange={(e) => setOthersName(e.target.value)}
                      />
                    </div>
                  )}
                </div>
                <Textinput
                  label="Due Amounts"
                  placeholder="Due Amounts"
                  type="number"
                  value={dueAmount}
                  onChange={(e) => setDueAmount(e.target.value)}
                />
                <Textinput
                  label="Round Discount"
                  placeholder="Round Discount"
                  type="number"
                  value={fDiscount}
                  onChange={(e) => setFDiscount(e.target.value)}
                />
                {/* <Textinput
                  label='SubTotal Amount'
                  placeholder='SubTotal Amount'
                  type='text'
                  className='font-bold text-xl'
                  value={subTotal}
                  readonly
                /> */}
                <Textinput
                  label="Advance Booking"
                  placeholder="Advance Booking"
                  type="number"
                  className="text-xl font-bold"
                  value={advanceAmount}
                  readonly
                />
                <Textinput
                  label="Total Amount"
                  placeholder="Total Amount"
                  type="number"
                  className="text-xl font-bold"
                  value={totalAmount}
                  readonly
                />
              </div>
            </Card>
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
          centered={true} // Prop for centering
          activeModal={true} // Prop to make it active
          disableBackdrop={false} // Prop for backdrop behavior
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

export default FeedOrderUpdate;
