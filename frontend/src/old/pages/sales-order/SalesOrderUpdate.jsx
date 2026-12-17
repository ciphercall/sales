import React, { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Button from "@/old/components/ui/Button.jsx";
import dayjs from "dayjs";
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/old/components/ui/Alert.jsx";
import Checkbox from "@/old/components/ui/Checkbox.jsx";
import { Link, useNavigate, useParams } from "react-router-dom";
// Services
import SalesOrderService from "@/services/SalesOrderService.js";
import DealerService from "@/services/DealerService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import SalesBookingService from "@/services/SalesBookingService.js";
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
import EggStockService from "@/services/EggStockService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import SubCategoryService from "@/services/SubCategoryService.js";
import permissions from "@/old/constant/permissions.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import Loading from "@/old/components/Loading.jsx";
import { getErrorMessage } from "@/lib/errorEnvelope";

const SalesOrderUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;
  // Supplementary states
  const [salesbookings, setSalesBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);

  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");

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
  const [transportType, setTransportType] = useState("");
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

  //without advanceAmount
  // useEffect(() => {
  //   let localTotal = orderList.reduce(
  //     (acc, curr) => acc + parseFloat(curr?.qty) * parseFloat(curr?.salePrice),
  //     0
  //   );

  //   // console.log("localTotal", localTotal);

  //   let finalAmount = isNaN(localTotal) ? 0 : localTotal;

  //   // console.log("finalAmount", finalAmount);

  //   if (discountType === 'Discount' && !isNaN(discount)) {
  //     finalAmount -= finalAmount * (parseFloat(discount ? discount : 0) / 100);
  //   } else if (discountType === 'Flat Discount' && !isNaN(discount)) {
  //     finalAmount -= parseFloat(discount ? discount : 0);
  //   }

  //   // Subtract fixed discount
  //   finalAmount -= Number(fDiscount ? fDiscount : 0);

  //   const vatAmount = finalAmount * (Number(vat ? vat : 0) / 100) || 0;
  //   finalAmount += vatAmount;
  //   finalAmount += Number(depotCost);
  //   finalAmount += Number(transportCost);
  //   finalAmount += Number(othersMoney);

  //   setTotalAmount(Math.round(finalAmount));
  // }, [
  //   orderList,
  //   discount,
  //   discountType,
  //   fDiscount,
  //   vat,
  //   depotCost,
  //   transportCost,
  //   othersMoney,
  // ]);

  //with advanceAmount
  useEffect(() => {
    // Calculate subtotal
    let localSubTotal = orderList.reduce(
      (acc, curr) => acc + parseFloat(curr?.qty) * parseFloat(curr?.salePrice),
      0,
    );

    let subTotalAmount = isNaN(localSubTotal) ? 0 : localSubTotal;

    if (discountType === "Discount" && !isNaN(discount)) {
      subTotalAmount -=
        subTotalAmount * (parseFloat(discount ? discount : 0) / 100);
    } else if (discountType === "Flat Discount" && !isNaN(discount)) {
      subTotalAmount -= parseFloat(discount ? discount : 0);
    }

    // Subtract fixed discount
    subTotalAmount -= Number(fDiscount ? fDiscount : 0);

    // Calculate VAT
    const vatAmount = subTotalAmount * (Number(vat ? vat : 0) / 100) || 0;
    subTotalAmount += vatAmount;

    // Add other costs
    subTotalAmount += Number(depotCost);
    subTotalAmount += Number(transportCost);
    subTotalAmount += Number(othersMoney);

    // Update subTotal state
    setSubTotal(Math.round(subTotalAmount));

    // Calculate total amount by subtracting advanceAmount from subTotal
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
            await new ProductService().getProductsWithStock(
              parseInt(childCategoryId),
              sector?.value, // Use optional chaining here
            );

          const productOptions =
            productWithStock?.data?.map((item) => ({
              label: `${item.productName} (${item.closingBalance})`,
              value: item?.id,
              stock: item.closingBalance,
            })) || []; // Handle potential null or undefined cases

          setProducts(productOptions);
        };
        getProductData();
      } catch (error) {
        console.error("Error fetching products:", error);
        // Consider adding an error handling mechanism here, such as displaying an error message
      }
    }
  }, [childCategoryId, sector]);

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const bookingData = await new SalesBookingService().getBookList();
      const cateData = await new CategoryService().getCateList();
      // const dealData = await new DealerService().getDealList();
      const dealData = await new DealerService().getEggDealList();
      const secData = await new SectorService().getSalesPointList();
      const empData = await new EmployeeService().getSalesEmpList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const books = bookingData?.map((bok) => ({
        label: `(${bok?.bookingId}) (${bok?.dealer?.dealerCode}) ${bok?.dealer?.tradeName}-${bok?.dealer?.zoneName} `,
        value: bok?.id,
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
        label: sectorLabel(sec),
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

      setProducts(optProducts);
      setSalesBookings(books);
      setSalesCategories(cates);
      setDealers(deals);
      setSectors(secs);
      setEmployees(emps);
      setSubCategories(subs);
      setChildCategories(chils);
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
    setSalesBookings,
    setDealers,
    setSectors,
    setEmployees,
    setSalesCategories,
    setSubCategories,
    setChildCategories,
  ]);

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
        bookingId,
        saleCategoryId,
        dealerId,
        salesPointId: sector?.value,
        saleType,
        salesPerson: employee?.value,
        transportType,
        outTransportInfo,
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
        sales_details: orderList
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
      await new SalesOrderService().update(id, payload);

      const msg = "Sales Order Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-egg-sales/sales-orders");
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
      const data = await new SalesOrderService().getOne(id);

      setDetails(data);

      setBookingId(data?.booking?.id);
      setSaleCategoryId(data?.saleCategory?.id);

      setDealerId(data?.dealer?.id);

      const matchedSector = sectors.find(
        (sec) => String(sec.value) === String(data?.sector?.id),
      );
      setSector(matchedSector || null);

      setSaleType(data?.saleType);

      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(data?.salesPerson),
        );
        setEmployee(matchedEmployee || null);
      }

      setTransportType(data?.transportType);
      setOutTransportInfo(data?.outTransportInfo);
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
      const updatedOrderList = data?.sales_details?.map((order) => ({
        ...order,
        productId: order?.product?.id || "",
        unitId: order?.unit?.id || "",
        unitName: order?.unit?.name || "",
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

  const removeField = (index) => {
    const newList = orderList.filter((item, i) => i !== index);
    setOrderList(newList);
  };

  // Inside your SalesOrderForm currentPrice to tradePrice and productId to unitId & Name

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;

    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };

    if (name === "productId" && value) {
      try {
        const salesOrderService = new SalesOrderService();
        const productService = new ProductService();

        const currentPrice =
          await salesOrderService.getProductDailyPrice(value);
        newList[index].tradePrice = currentPrice || 0;

        const { unitId, unitName } = await productService.getProductById(value);

        const productDefaultStock = products.find(
          (item) => item.value === value,
        ).stock;

        newList[index].unitId = unitId || "";
        newList[index].unitName = unitName || "";
        newList[index].stock = productDefaultStock;
      } catch (error) {
        console.error("Failed to fetch trade price or product details:", error);

        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "qty") {
      const stock = parseFloat(newList[index]?.stock || 0);
      const qty = parseFloat(value);

      if (qty > stock) {
        newList[index].qtyError = true;
      } else {
        newList[index].qtyError = false;
      }
    }

    if (name === "salePrice") {
      const tradePrice = parseFloat(newList[index]?.tradePrice || 0);
      const salePrice = parseFloat(value);

      // Validation for salePrice < tradePrice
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

  useEffect(() => {
    setSubCategoryId("");
    setChildCategoryId("");
  }, [saleCategoryId]);

  useEffect(() => {
    setChildCategoryId("");
  }, [subCategoryId]);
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

  if (readLoading) return <Loading />;

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/old-egg-sales/sales-orders">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>

        <h4 className="my-2">Update Sales Orders </h4>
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
                      onChange={setSector}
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
                      label="Address"
                      placeholder="Address"
                      value={driverPlace}
                      onChange={(e) => setDriverPlace(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Renderer
                    permissions={[permissions.salesOrder.saleAuthorized]}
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
                <div className="grid grid-cols-2 gap-2">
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

                  <div className="w-[160px]">
                    <p className="mb-3 text-sm">Balance</p>
                    <p
                      className={`font-bold ${
                        receiverBalance && receiverBalance < 0
                          ? "text-red-500"
                          : "text-green-500"
                      }`}
                    >
                      ৳ {receiverBalance ? receiverBalance : 0}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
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
          <h5 className="my-2">Add Items</h5>
          <div>
            <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-9 lg:grid-cols-10">
              <div className="col-span-2">Product</div>
              <div className="">Stock</div>
              <div className="">Unit</div>
              <div className="">Tr Price</div>
              <div className="">S Price</div>
              <div className="">Qty</div>
              <div className="">UB No</div>
              <div className="">Tl Price</div>
            </div>
            {orderList.map((item, i) => (
              <div
                className="grid grid-cols-2 gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-4 md:grid-cols-9 lg:grid-cols-10"
                key={i}
              >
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
                    isDisabled={!childCategoryId}
                  />
                  {!childCategoryId && (
                    <span style={{ color: "red" }}>
                      Select a Sub & ChildCategory!
                    </span>
                  )}
                </div>

                <div className="">
                  <Textinput
                    placeholder="Stock"
                    name="stock"
                    register={() => {}}
                    value={item?.stock}
                    dataIndex={i}
                    readOnly
                  />
                </div>
                <div className="">
                  <Textinput
                    placeholder="Unit Name"
                    name="unitName"
                    register={() => {}}
                    value={item?.unitName}
                    dataIndex={i}
                    readOnly
                  />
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
                <div>
                  <Textinput
                    placeholder="Qty"
                    type="number"
                    name="qty"
                    register={() => {}}
                    value={item.qty}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                    className={item.qtyError ? "border-red-500" : ""}
                  />
                  {item.qtyError && (
                    <span className="text-sm text-red-500">exceed stock!</span>
                  )}
                </div>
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
                    value={item?.salePrice * item?.qty}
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
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:gap-10">
            <div className="flex translate-y-2 flex-wrap gap-1">
              <p className="font-semibold">Amount In Words :</p>
              <p>{convertAmountIntoWords(totalAmount)}</p>
            </div>
            <Card>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <Textinput
                  label="Vat"
                  placeholder="Vat"
                  type="text"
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
                  type="text"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
                <Textinput
                  label="Depot Cost"
                  placeholder="Depot Cost"
                  type="text"
                  value={depotCost}
                  onChange={(e) => setDepotCost(e.target.value)}
                />
                <Textinput
                  label="Transport Cost"
                  placeholder="Transport Cost"
                  type="text"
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
                      type="text"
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
                        placeholder="Cost Title"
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
                  type="text"
                  value={dueAmount}
                  onChange={(e) => setDueAmount(e.target.value)}
                />
                <Textinput
                  label="Round Discount"
                  placeholder="Round Discount"
                  type="text"
                  value={fDiscount}
                  onChange={(e) => setFDiscount(e.target.value)}
                />
                <Textinput
                  label="SubTotal Amount"
                  placeholder="SubTotal Amount"
                  type="text"
                  className="text-xl font-bold"
                  value={subTotal}
                  readonly
                />
                <Textinput
                  label="Advance Booking"
                  placeholder="Advance Booking"
                  type="text"
                  className="text-xl font-bold"
                  value={advanceAmount}
                  readonly
                />
                <Textinput
                  label="Total Amount"
                  placeholder="Total Amount"
                  type="text"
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
    </div>
  );
};

export default SalesOrderUpdate;
