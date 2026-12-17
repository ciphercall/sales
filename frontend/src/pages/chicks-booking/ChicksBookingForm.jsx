import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
// For alert
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";

// Services

import { Link, useNavigate } from "react-router-dom";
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
import Modal from "@/components/ui/Modal";
import ChicksBookingService from "@/services/ChicksBookingService";
import ChicksPriceService from "@/services/ChicksPriceService";
import { useSelector } from "react-redux";
import ChicksZoneService from "@/services/ChicksZoneService";
import SidePanelAllStockInfo from "@/components/chicksSalesComponents/SidePanelAllStockInfo.jsx";
import ChicksStockService from "@/services/ChicksStockService";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import RouteService from "@/services/RouteService";
import GradeBar from "@/components/chicksBookingsComponents/GradeBar";
import Category from "@/components/chicksSalesComponents/Category.jsx";
const ChicksBookingForm = () => {
  //Grade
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
  //Grade
  // Supplementary states
  const [dealers, setDealers] = useState([]);
  const [dealerId, setDealerId] = useState("");
  const [cPriceDetails, setCPriceDetails] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const pickList = (maybe) =>
    Array.isArray(maybe) ? maybe : (maybe?.data ?? []);
  // console.log("dealer id", dealerId);

  // const [commissions, setCommissions] = useState([]);
  const [cPrices, setCPrices] = useState([]);

  const [bookingpoints, setBookingPoints] = useState([]);
  const [bookingpoint, setBookingPoint] = useState(null);
  const [zones, setZones] = useState([]);

  const [receiverBalance, setReceiverBalance] = useState(0);
  const [feedBalance, setFeedBalance] = useState(0);
  const [chicksBalance, setChicksBalance] = useState(0);

  // booking Persons
  const [employees, setEmployees] = useState([]);
  const [bookingPerson, setBookingPerson] = useState("");

  //saleBookingDetails
  const [products, setProducts] = useState([]);

  // console.log("products", products);

  const [units, setUnits] = useState([]);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  // const [valMsgs, setValMsgs] = useState({});

  // Form States
  const [bookingPointId, setBookingPointId] = useState("");
  const [chicksPriceId, setChicksPriceId] = useState("");
  const [cZoneId, setCZoneId] = useState("");
  const [bookingType, setBookingType] = useState("");
  const [isBookingMoney, setIsBookingMoney] = useState(false);
  const [isMultiDelivery, setIsMultiDelivery] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  // const [bookingDate, setBookingDate] = useState("");
  const [bookingDate, setBookingDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [invoiceDate, setInvoiceDate] = useState("");
  const [note, setNote] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [allBookingInfo, setAllBookingInfo] = useState([]);

  const [deliveryDetails, setDeliveryDetails] = useState([
    { name: "", phone: "", roadNo: "", address: "", productDetails: "" },
  ]);
  const [routes, setRoutes] = useState([]);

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

  console.log("bookingList", bookingList);

  const navigate = useNavigate();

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
      // const empData = await new EmployeeService().getSalesEmpList();
      const empData = await new EmployeeService().withoutProductionFarm();
      const cpRes = await new ChicksPriceService().getCDetails();
      const cpList = Array.isArray(cpRes) ? cpRes : (cpRes?.data ?? []);
      //const cpList = pickList(cpRes);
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
        value: String(del?.id),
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

      // Set default booking person based on logged-in user
      if (!bookingPerson && user?.employeeId) {
        const matchedEmployee = emps.find(
          (emp) => emp.value === user.employeeId,
        );
        if (matchedEmployee) {
          setBookingPerson(matchedEmployee.value);
        }
      }
    } catch (err) {
      console.log(err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load supplements!",
      );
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

  // useEffect(() => {
  //   if (dealerId) {
  //     const fetchDealerBalance = async () => {
  //       try {
  //         const balanceData = await new DealerService().getDealerBalance(
  //             //dealerId,
  //             Number(dealerId),
  //           );
  //         // console.log("balanceData", balanceData);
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

  async function handleCreate(e) {
    e.preventDefault();

    // Validate that all required fields are filled
    const hasEmptyFields = bookingList.some((item) => {
      // Check if bQty is empty or 0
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

      // Check if qty exceeds stock

      // Check if salePrice is less than mrp
      if (item.priceError) {
        toast.error("sale price cannot be less than mrp!");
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
        //dealerId, // Now a scalar value
        dealerId: dealerId ? Number(dealerId) : null,
        bookingPointId: bookingpoint?.value,
        bookingPerson, // Now a scalar value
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
        chicks_bookings: bookingList?.filter(
          (item) => item?.bQty && item.salePrice,
        ),
      };

      // Sanitize chicks_bookings to ensure productId and unitId are scalar values
      const sanitizedBookingList = payload.chicks_bookings.map((item) => ({
        pId: item.pId, // Now a scalar value
        unitId: item.unitId, // Ensure unitId is also a scalar
        cdPriceId: item.cdPriceId, // Ensure unitId is also a scalar
        bQty: item.bQty,
        mrp: item.mrp,
        salePrice: item.salePrice,
        // settingId: item.settingId,
        // flockId: item.flockId,
        note: item.note || null, // Optional: set to null if empty
      }));

      // Replace with sanitized list
      payload.chicks_bookings = sanitizedBookingList;

      // Conditionally add advanceAmount if isBookingMoney is true
      if (isBookingMoney && advanceAmount) {
        payload.advanceAmount = advanceAmount;
      }
      //console.log('Booking List:', bookingList);
      // console.log("Payload:", payload);

      await new ChicksBookingService().create(payload);
      const msg = "Chicks Booking created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/chicks-bookings");
      setCheckoutLoading(true);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
      console.log(err);
    }
    setLoading(false);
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

  // Inside your SalesBookingForm  productId to unitId & Name

  // const handleFieldChange = async (e, index) => {
  //   const { name, value } = e.target;
  //   console.log('handleFieldChange called:', name, value); // Debug

  //   const newList = [...bookingList];
  //   newList[index] = { ...newList[index], [name]: value };

  //   if (name === 'pId' && value) {
  //     console.log('Calling getProductChicksDailyPrice with pId:', value);
  //     try {
  //       const salesOrderService = new SalesOrderService();
  //       const productService = new ProductService();
  //       const priceData = await salesOrderService.getProductChicksDailyPrice(
  //         value
  //       );
  //       console.log('Fetched price data:', priceData);
  //       newList[index].basePrice = priceData.basePrice;
  //       newList[index].salePrice = priceData.basePrice;
  //       newList[index].mrp = priceData.mrp || 0;
  //     } catch (error) {
  //       console.error('Error fetching price data:', error);
  //     }
  //   }
  //   setBookingList(newList);
  // };

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    console.log("handleFieldChange called:", name, value);

    // ✅ Validation: Prevent selecting product without cZoneId
    if (name === "pId" && (!cZoneId || cZoneId === "")) {
      toast.error("Please select Zone first!");
      return;
    }

    const newList = [...bookingList];
    newList[index] = { ...newList[index], [name]: value };

    if (name === "pId" && value) {
      console.log("Calling getProductChicksDailyPrice with pId:", value);
      try {
        const salesOrderService = new SalesOrderService();

        const priceData = await salesOrderService.getProductChicksDailyPrice(
          value,
          cZoneId,
        );

        console.log("Fetched price data:", priceData);
        newList[index].basePrice = priceData.basePrice;
        newList[index].salePrice = priceData.basePrice;
        newList[index].mrp = priceData.mrp || 0;
      } catch (error) {
        console.error("Error fetching price data:", error);
      }
    }

    setBookingList(newList);
  };

  console.log();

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
  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleCreate}
      >
        <div className="flex justify-end">
          <Link to="/chicks-bookings">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 text-white"
            />
          </Link>
        </div>
        <h4 className="">Create Chicks Booking</h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-2 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[62%]">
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
                      value={employees.find((e) => e.value === bookingPerson)}
                      onChange={(selectedOption) =>
                        setBookingPerson(
                          selectedOption ? selectedOption.value : "",
                        )
                      }
                      isClearable
                      disabled={supLoading}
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

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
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
                      className="text-sm font-medium"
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
                        className="relative grid grid-cols-1 items-end gap-3 border-b border-gray-300 py-2 md:grid-cols-12"
                      >
                        {/* Name */}
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium">
                            Name
                          </label>
                          <Textinput
                            className="w-full"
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

                        {/* Phone */}
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium">
                            Phone
                          </label>
                          <Textinput
                            className="w-full"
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

                        {/* Road Name */}
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium">
                            Road Name
                          </label>
                          <div className="flex h-[38px] items-center">
                            <Select
                              className="w-full"
                              options={routes}
                              value={item.roadNo}
                              onChange={(e) =>
                                handleDeliveryChange(
                                  index,
                                  "roadNo",
                                  e.target.value,
                                )
                              }
                            />
                          </div>
                        </div>

                        {/* Address */}
                        <div className="md:col-span-3">
                          <label className="mb-1 block text-sm font-medium">
                            Address
                          </label>
                          <Textinput
                            className="w-full"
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

                        {/* P Details */}
                        <div className="md:col-span-2">
                          <label className="mb-1 block text-sm font-medium">
                            P Details
                          </label>
                          <Textinput
                            className="w-full"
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

                        {/* Buttons */}
                        <div className="flex items-end justify-end gap-1 md:col-span-1">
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
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[38%]">
                <div className="grid grid-cols-1 items-end gap-2 md:grid-cols-4">
                  <div className="col-span-3">
                    <label className="form-label">Dealer</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Dealer"
                      options={dealers}
                      // value={dealers.find((d) => d.value === dealerId)}
                      // onChange={(selectedOption) => {
                      //   setDealerId(selectedOption ? selectedOption.value : "");
                      // }}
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
                  {/* <div className="w-[160px]">
                    <p className="mb-3 text-sm">Balance</p>
                    <p
                      className={`font-bold ${
                        chicksBalance && chicksBalance < 0
                          ? "text-red-500"
                          : "text-green-500"
                      }`}
                    >
                      ৳ {chicksBalance ? chicksBalance : 0}
                    </p>
                  </div> */}

                  {/* chicks with feed b */}
                  <div className="w-[160px]">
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

                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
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
            <div className="">
              {/*<GradeBar*/}
              {/*  title={gradeAInfo.productname}*/}
              {/*  stock={fmt(gradeAInfo.stock)}*/}
              {/*  booked={fmt(gradeAInfo.total)}*/}
              {/*  available={fmt(totalBQty(gradeAInfo.stock, gradeAInfo.total))}*/}
              {/*/>*/}
              {/*<GradeBar*/}
              {/*  title={gradeBInfo.productname}*/}
              {/*  stock={fmt(gradeBInfo.stock)}*/}
              {/*  booked={fmt(gradeBInfo.total)}*/}
              {/*  available={fmt(totalBQty(gradeBInfo.stock, gradeBInfo.total))}*/}
              {/*/>*/}
              <Category />
            </div>
          </Renderer>
          {/* Add Items Section */}
          <h5 className="my-2">Add Items</h5>
          <div>
            {/* Header */}
            <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-10">
              <div className="col-span-2">Product</div>
              <div className="">D Price</div>
              <div className="">MRP</div>
              <div className="">Sale Price</div>
              <div className="">B Qty</div>
              <div className="">Tl Price</div>
              {/* <div className=''>Setting</div>
              <div className=''>Flock</div> */}
              <div className="">Note</div>
            </div>

            {/* Booking Items */}
            {bookingList.map((item, i) => (
              <div
                className="md:grid-cols-08 grid grid-cols-2 items-start gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-4 lg:grid-cols-10"
                key={i}
              >
                <div className="col-span-2">
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={products.filter(
                      (product) =>
                        !bookingList.some(
                          (item, idx) =>
                            idx !== i && item.pId === product.value,
                        ) || product.value === item.pId,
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

                <div className="col-span-1 my-2 text-center text-sm">
                  <p>{item?.basePrice}</p>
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

                {/* <div className='col-span-1'>
                  <Textarea
                    value={JSON.stringify(item.settingId || [])}
                    className='h-[40px]'
                    onChange={(e) => {
                      const newList = [...bookingList];
                      try {
                        newList[i].settingId = JSON.parse(e.target.value);
                      } catch {
                        newList[i].settingId = [];
                      }
                      setBookingList(newList);
                    }}
                  />
                </div>

                <div className='col-span-1'>
                  <Textarea
                    value={JSON.stringify(item.flockId || [])}
                    className='h-[40px]'
                    onChange={(e) => {
                      const newList = [...bookingList];
                      try {
                        newList[i].flockId = JSON.parse(e.target.value);
                      } catch {
                        newList[i].flockId = [];
                      }
                      setBookingList(newList);
                    }}
                  />
                </div> */}

                <div className="col-span-1">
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

                <div className="col-span-1 flex items-center justify-center pt-1">
                  <Button
                    onClick={() => removeField(i)}
                    className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                    icon="heroicons-outline:trash"
                  />
                </div>
              </div>
            ))}

            {/* Add Item Button */}
            <Button
              className="btn-sm btn-success-500 mt-2 bg-success-500"
              text="Add Item"
              onClick={addNewField}
            />
          </div>

          {/* Discount and Total Amount */}
          <div className="flex justify-end gap-4">
            <div className="">
              <Select
                label="Discount Type"
                placeholder="Select Discount"
                options={[
                  { label: "Discount(%)", value: "Discount" },
                  { label: "Flat Discount", value: "Flat Discount" },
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
                className="text-xl font-bold"
                value={totalAmount}
                readOnly
              />
            </div>
          </div>

          {/* Alerts */}
          {success && <Alert label={success} className="alert-success my-2" />}
          {error && <Alert label={error} className="alert-danger my-2" />}

          {/* Submit Button */}
          <div className="flex justify-end">
            <Button
              className="btn-primary my-2"
              type="submit"
              isLoading={loading}
            >
              Create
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

export default ChicksBookingForm;
