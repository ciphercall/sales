import React, { useEffect, useMemo, useRef, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";
import { Link, useNavigate, useParams } from "react-router-dom";

// Services
import DealerService from "@/services/DealerService";
import CompanyService from "@/services/CompanyService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import CategoryService from "@/services/CategoryService";
import ProductService from "@/services/ProductService";
import EmployeeService from "@/services/EmployeeService";
import ChildCategoryService from "@/services/ChildCategoryService";
import SubCategoryService from "@/services/SubCategoryService";
import FeedBookingService from "@/services/FeedBookingService";
import LbOrderService from "@/services/LbOrderService";
import LabourInfoService from "@/services/LabourInfoService";
import UnitService from "@/services/UnitService";

import { convertAmountIntoWords } from "@/helpers/convertAmountIntoWords";
import Card from "@/components/ui/Card";
import { ChevronLeftIcon, ChevronDownIcon } from "@heroicons/react/24/solid";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import Loading from "../../components/Loading";
import WastageUpdateWeightScaleTable from "./WastageUpdateWeightScaleTable";

const WastageUpdate = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();
  const loadedOrderIdRef = useRef(null);

  // option stores
  const [feedBookings, setFeedBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [wastageDealers, setWastageDealers] = useState([]);
  const [othersDealers, setOthersDealers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [serviceProducts, setServiceProducts] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sectorData, setSectorData] = useState([]);
  const [products, setProducts] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);
  const [labInfos, setLabInfos] = useState([]);
  const [units, setUnits] = useState([]); // wastage unit dropdown

  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");

  // people
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [employeeCheck, setEmployeeCheck] = useState(null);

  // UX
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // form state
  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState(""); // will be set to "Wastage" id
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [saleType, setSaleType] = useState("");
  const isService = saleType === "Service";
  const [isKgSalable, setIsKgSalable] = useState(true);
  const [transportType, setTransportType] = useState("");
  const [loadBy, setLoadBy] = useState("");
  const [isLabourBill, setIsLabourBill] = useState(false);
  const [transportBy, setTransportBy] = useState("");
  const [dueAmount, setDueAmount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("Discount");
  const [fDiscount, setFDiscount] = useState(0);
  const [vat, setVat] = useState(0);
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState(false);
  const [transportCost, setTransportCost] = useState(0);
  const [othersCost, setOthersCost] = useState(0);
  const [depotCost, setDepotCost] = useState(0); // wastage => always 0
  const [billingAddress, setBillingAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [status, setStatus] = useState("");

  // outTransportInfo
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [driverPlace, setDriverPlace] = useState("");

  // othersCost
  const [othersName, setOthersName] = useState("");
  const [othersMoney, setOthersMoney] = useState("");
  const [showOthersName, setShowOthersName] = useState(false);

  // addresses & balances
  const [sameAsAddress, setSameAsAddress] = useState(false);
  const [receiverBalance, setReceiverBalance] = useState(0);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [subTotal, setSubTotal] = useState(0);

  // selects
  const [sector, setSector] = useState(null);

  // order rows
  const [orderList, setOrderList] = useState([
    {
      id: undefined,
      productId: "",
      stock: "",
      unitId: "",
      tradePrice: "",
      salePrice: "",
      qty: "", // kg (or pcs as “kg unit” if needed)
      pcsQty: "",
      sizeOrWeight: "",
      unitBatchNo: "",
    },
  ]);

  // === WASTAGE ONLY flags
  const isWastage = true;

  // === Totals (Wastage: qty * salePrice)
  useEffect(() => {
    const rowTotal = (it) =>
      Number(it?.salePrice || 0) *
      Number(isKgSalable ? it?.qty || 0 : it?.pcsQty || 0);

    const localSubTotal = orderList.reduce((a, c) => a + rowTotal(c), 0);
    setSubTotal(Math.round(localSubTotal));

    let subTotalAmount = isNaN(localSubTotal) ? 0 : localSubTotal;

    if (discountType === "Discount" && !isNaN(discount)) {
      subTotalAmount -= subTotalAmount * (parseFloat(discount || 0) / 100);
    } else if (discountType === "Flat Discount" && !isNaN(discount)) {
      subTotalAmount -= parseFloat(discount || 0);
    }

    subTotalAmount -= Number(fDiscount || 0);
    const vatAmount = subTotalAmount * (Number(vat || 0) / 100) || 0;
    subTotalAmount += vatAmount;
    subTotalAmount += Number(transportCost || 0);
    subTotalAmount += Number(othersMoney || 0);

    const total = Math.round(subTotalAmount - Number(advanceAmount || 0));
    setTotalAmount(total);
  }, [
    orderList,
    isKgSalable,
    discount,
    discountType,
    fDiscount,
    vat,
    transportCost,
    othersMoney,
    advanceAmount,
  ]);

  // === Products (by childCategory + sector)
  // useEffect(() => {
  //   (async () => {
  //     try {
  //       setProducts([]);
  //       if (!childCategoryId || !sector) return;

  //       const productWithStock =
  //         await new ProductService().getLbProductsWithStock(
  //           parseInt(childCategoryId),
  //           sector?.value,
  //         );

  //       const productOptions =
  //         productWithStock?.data?.map((item) => ({
  //           label: `${item.shortName} (${item.closingBalance})`,
  //           value: item?.id,
  //           stock: item.closingBalance,
  //         })) || [];

  //       // keep selected if it’s not in the options
  //       const selectedIds = orderList.map((x) => x.productId).filter(Boolean);
  //       const notIn = selectedIds.filter(
  //         (pid) => !productOptions.some((o) => o.value === pid),
  //       );
  //       if (notIn.length) {
  //         const ps = new ProductService();
  //         const adds = await Promise.all(
  //           notIn.map(async (pid) => {
  //             const p = await ps.getProductDetailsById(pid);
  //             return {
  //               label: `${p.shortName} (${p.closingBalance})`,
  //               value: p.id,
  //               stock: p.closingBalance,
  //             };
  //           }),
  //         );
  //         productOptions.push(...adds);
  //       }

  //       setProducts(productOptions);
  //     } catch (err) {
  //       console.error("Error fetching products:", err);
  //     }
  //   })();
  // }, [childCategoryId, sector, orderList]);

  useEffect(() => {
    (async () => {
      try {
        setProducts([]);
        if (isService || !subCategoryId || !sector) return;

        const productWithStock =
          await new ProductService().getLbProductsWithStock(
            parseInt(subCategoryId),
            sector?.value,
          );

        // const productOptions =
        //   productWithStock?.data?.map((item) => ({
        //     label: `${item.shortName} (${item.closingBalance})`,
        //     value: item?.id,
        //     stock: item.closingBalance,
        //   })) || [];
        const productOptions =
          productWithStock?.data?.map((item) => ({
            label: `${item.shortName} (${Number(
              item.closingBalance ?? 0,
            )} Kg | ${Number(item.pcsClosingBalance ?? 0)} Pcs)`,

            value: item?.id,

            // Existing KG
            stock: Number(item.closingBalance ?? 0),

            // NEW PCS
            pcsStock: Number(item.pcsClosingBalance ?? 0),
          })) || [];

        // keep selected
        const selectedIds = orderList.map((x) => x.productId).filter(Boolean);
        const notIn = selectedIds.filter(
          (pid) => !productOptions.some((o) => o.value === pid),
        );
        if (notIn.length) {
          const ps = new ProductService();
          const adds = await Promise.all(
            notIn.map(async (pid) => {
              const p = await ps.getProductDetailsById(pid);
              // return {
              //   label: `${p.shortName} (${p.closingBalance})`,
              //   value: p.id,
              //   stock: p.closingBalance,
              // };
              return {
                label: `${p.shortName} (${Number(
                  p.closingBalance ?? 0,
                )} Kg | ${Number(p.pcsClosingBalance ?? 0)} Pcs)`,

                value: p.id,

                stock: Number(p.closingBalance ?? 0),

                // NEW
                pcsStock: Number(p.pcsClosingBalance ?? 0),
              };
            }),
          );
          productOptions.push(...adds);
        }

        setProducts(productOptions);
      } catch (err) {
        console.error("Error fetching products:", err);
      }
    })();
  }, [subCategoryId, sector, orderList, isService]);

  // Service products do not require stock or a sales point.
  useEffect(() => {
    if (!isService || !saleCategoryId || !subCategoryId || !childCategoryId) {
      setServiceProducts([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        const result = await new ProductService().getServiceProducts(
          saleCategoryId,
          subCategoryId,
          childCategoryId,
        );
        const rows = Array.isArray(result)
          ? result
          : Array.isArray(result?.data)
            ? result.data
            : Array.isArray(result?.data?.data)
              ? result.data.data
              : [];
        if (active)
          setServiceProducts(
            rows
              .filter((p) => p?.id != null)
              .map((p) => ({
                label:
                  p.shortName || p.productName || p.name || `Product ${p.id}`,
                value: p.id,
                unitId: p.unitId ?? p.unit?.id ?? "",
                salePrice: p.salePrice ?? p.price ?? "",
              })),
          );
      } catch (err) {
        console.error("Service product loading failed:", err);
        if (active) setServiceProducts([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [isService, saleCategoryId, subCategoryId, childCategoryId]);

  // === Bootstrap (Wastage only)
  async function getSupplements() {
    try {
      const cateData = await new CategoryService().getCateList();
      const companyRows = await new CompanyService().getAll();
      setCompanies(
        (Array.isArray(companyRows)
          ? companyRows
          : Array.isArray(companyRows?.data)
            ? companyRows.data
            : companyRows?.data?.data || []
        ).map((co) => ({ label: co.nameEn, value: co.id })),
      );
      const secData = await new SectorService().getSectorFilterList();
      const empData = await new EmployeeService().getSalesEmpList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      const fBookData = await new FeedBookingService().getFeedBookList();

      const wastageDealsRaw = await new DealerService().getWastageDealList();
      let othersDealsRaw = [];
      try {
        othersDealsRaw = await new DealerService().getOthersDealList();
      } catch (dealerError) {
        console.error("Others dealers could not be loaded:", dealerError);
      }
      const unitRows = await new UnitService().getAll();

      setSectorData(secData);

      // Keep both possible categories. Existing getOne selects the saved category.
      const catOpts = (cateData || [])
        .filter((c) =>
          ["wastage", "others"].includes(
            String(c?.name || "")
              .trim()
              .toLowerCase(),
          ),
        )
        .map((c) => ({ label: c.name, value: c.id }));
      setSalesCategories(catOpts);

      // dealers: only wastage
      const mapDeal = (del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
        address: del?.address,
      });
      setWastageDealers(wastageDealsRaw?.map(mapDeal) || []);
      setOthersDealers(
        (Array.isArray(othersDealsRaw)
          ? othersDealsRaw
          : Array.isArray(othersDealsRaw?.data)
            ? othersDealsRaw.data
            : othersDealsRaw?.data?.data || []
        ).map(mapDeal),
      );
      setDealers(wastageDealsRaw?.map(mapDeal) || []);

      setSectors(
        secData?.map((sec) => ({ label: sectorLabel(sec), value: sec?.id })) ||
          [],
      );

      const filteredEmp = empData?.filter(
        (emp) => emp?.departmentName === "Sales & Marketing",
      );
      setEmployees(
        filteredEmp?.map((emp) => ({
          label: `${emp?.employeeName}`,
          value: emp?.employeeId,
        })) || [],
      );

      setSubCategories(
        subData?.map((s) => ({
          label: s?.subCategoryName,
          value: s?.id,
          cateId: s?.category?.id,
        })) || [],
      );

      setChildCategories(
        chiData?.map((c) => ({
          label: c?.childCategoryName,
          value: c?.id,
          subCateId: c?.subCategory?.id,
        })) || [],
      );

      setFeedBookings(
        fBookData?.map((fb) => ({
          label: `(${fb?.bookingId}-${fb?.invoiceDate}) (${fb?.dealer?.dealerCode}) ${fb?.dealer?.tradeName}-${fb?.dealer?.zoneName}`,
          value: fb?.id,
          secId: fb?.bookingPoint?.id,
        })) || [],
      );

      setUnits((unitRows || []).map((u) => ({ label: u?.name, value: u?.id })));
    } catch (err) {
      console.log(err);
    }
  }

  // Choose the correct dealer source for the saved sale type.
  useEffect(() => {
    setDealers(isService ? othersDealers : wastageDealers);
  }, [isService, othersDealers, wastageDealers]);

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // lab infos (by salesPointId)
  // useEffect(() => {
  //   (async () => {
  //     if (!salesPointId) {
  //       setLabInfos([]);
  //       setLoadBy("");
  //       return;
  //     }
  //     try {
  //       const labData = await new LabourInfoService().getLabInfoList();
  //       const filtered = labData?.filter(
  //         (lab) => String(lab?.depotId) === String(salesPointId),
  //       );
  //       const lbs =
  //         filtered?.map((lab) => ({
  //           label: ` ${lab?.labourName}-${lab?.name}`,
  //           value: lab?.id,
  //         })) || [];
  //       setLabInfos(lbs);
  //       setLoadBy(filtered && filtered.length > 0 ? filtered[0].id : "");
  //     } catch (e) {
  //       console.error("Error fetching labour info:", e);
  //     }
  //   })();
  // }, [salesPointId]);

  // useEffect(() => {
  //   if (loadBy) setIsLabourBill(true);
  // }, [loadBy]);

  // update (PUT)
  async function handleUpdate(e) {
    e.preventDefault();

    if (isService && !companyId) return toast.error("Please select Company!");
    if (isService && (!subCategoryId || !childCategoryId)) {
      return toast.error("Select Others SubCategory and ChildCategory!");
    }
    if (
      isService &&
      (!orderList.length ||
        orderList.some(
          (it) =>
            !it.productId ||
            !it.unitId ||
            Number(it.salePrice) <= 0 ||
            Number(isKgSalable ? it.qty : it.pcsQty) <= 0,
        ))
    )
      return toast.error(
        "Complete Product, Unit, Sale Price and selected KG/PCS Quantity!",
      );

    const invalid = orderList.some((it) => {
      const stock = parseFloat(it.stock || 0);
      const qtyKg = parseFloat(it.qty || 0);
      const salePrice = parseFloat(it.salePrice || 0);
      const tradePrice = parseFloat(it.tradePrice || 0);

      if (!isService && isKgSalable && qtyKg > stock) {
        toast.error("Quantity exceeds available stock!");
        return true;
      }
      if (
        !isService &&
        salePrice < tradePrice &&
        (!pOverRideBy || !employeeCheck)
      ) {
        toast.error("Sale Price cannot be less than Trade Price!");
        return true;
      }
      return false;
    });
    if (invalid) return;

    const d1 = dayjs(invoiceDate);
    const d2 = dayjs(dueDate);
    if (d2.isBefore(d1)) {
      toast.error("Due Date cannot be earlier than Invoice Date!");
      return;
    }
    if (
      transportBy === "Company" &&
      (!transportCost || transportCost === "0")
    ) {
      toast.error("TransportCost is required when TransportBy is Company!");
      return;
    }

    setLoading(true);
    try {
      if (!sector) throw new Error("Please select sector!");

      const outTransportInfo = {};
      if (driverName && driverPhone && driverPlace) {
        outTransportInfo.driverName = driverName;
        outTransportInfo.driverPhone = driverPhone;
        outTransportInfo.driverPlace = driverPlace;
      }

      const overrideByValue = pOverRideBy
        ? `${employeeCheck ? `${employeeCheck.label}` : ""}`
        : "No";

      const othersCostObj = {};
      if (othersName && othersMoney) {
        othersCostObj.othersName = othersName;
        othersCostObj.othersMoney = othersMoney;
      }

      const payload = {
        companyId,
        bookingId: isService ? null : bookingId,
        saleCategoryId: isService ? "8" : saleCategoryId,
        subCategoryId,
        childCategoryId,
        dealerId,
        salesPointId: sector?.value,
        saleType,
        salesPerson: employee?.value,
        transportType,
        // loadBy,
        // isLabourBill,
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
        othersCost: othersCostObj,
        depotCost, // 0 for wastage
        billingAddress,
        deliveryAddress,
        note,
        isKgSalable,
        status,
        feed_details: orderList
          .filter((it) =>
            isService
              ? it?.productId &&
                Number(it.salePrice) > 0 &&
                Number(isKgSalable ? it.qty : it.pcsQty) > 0
              : Number(isKgSalable ? it?.qty : it?.pcsQty) > 0 && it.salePrice,
          )
          .map((it) => ({
            id: it?.id,
            productId: it.productId,
            unitId: it.unitId,
            tradePrice: isService ? 0 : it.tradePrice || 0,
            salePrice: it.salePrice,
            qty: Number(it.qty || 0),
            unitBatchNo: it.unitBatchNo || "",
            pcsQty:
              it.pcsQty === "" || it.pcsQty == null ? null : Number(it.pcsQty),
            ...(isService ? { remarks: it.remarks || "" } : {}),
          })),
        _method: "PUT",
      };

      await new LbOrderService().update(id, payload);
      navigate("/ws-orders");
    } catch (err) {
      console.error(err);
      setError(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
      toast.error(
        err?.response?.data?.message || err?.message || "Update failed!",
      );
    } finally {
      setLoading(false);
    }
  }

  // fetch single
  async function getOne(orderId) {
    setReadLoading(true);
    try {
      const orderResponse = await new LbOrderService().getOne(orderId);
      const data =
        orderResponse?.data?.data ?? orderResponse?.data ?? orderResponse;

      setBookingId(data?.booking?.id);

      const savedService = data?.saleType === "Service";
      setSaleCategoryId(
        String(savedService ? 8 : (data?.saleCategory?.id ?? 7)),
      );
      setCompanyId(data?.companyId ?? data?.company?.id ?? "");
      setIsKgSalable(
        data?.isKgSalable === undefined || data?.isKgSalable === null
          ? true
          : ![false, 0, "0", "false", "False", "FALSE"].includes(
              data.isKgSalable,
            ),
      );

      setSubCategoryId(data?.subCategoryId ?? data?.subCategory?.id ?? "");
      setChildCategoryId(
        data?.childCategoryId ?? data?.childCategory?.id ?? "",
      );

      setDealerId(data?.dealerId ?? data?.dealer?.id ?? "");

      const matchedSector = sectors.find(
        (sec) =>
          String(sec.value) === String(data?.salesPointId ?? data?.sector?.id),
      );
      setSector(matchedSector || null);
      setSalesPointId(data?.salesPointId ?? data?.sector?.id);
      setSaleType(data?.saleType ?? "");

      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(data?.salesPerson),
        );
        setEmployee(matchedEmployee || null);
      }
      setTransportType(data?.transportType);
      // setIsLabourBill(
      //   typeof data.isLabourBill === "string"
      //     ? data.isLabourBill.toLowerCase() === "true"
      //     : !!data.isLabourBill,
      // );
      // setLoadBy(data?.labInfo?.id);
      setTransportBy(data?.transportBy);
      setSubTotal(data?.subTotal);
      setDueAmount(data?.dueAmount);
      setTotalAmount(data?.totalAmount);
      setDiscount(data?.discount);
      setDiscountType(data?.discountType);
      setFDiscount(data?.fDiscount);
      setVat(data?.vat);
      setInvoiceDate(data?.invoiceDate);
      setDueDate(data?.dueDate);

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
      setDepotCost(0); // Wastage: force 0
      setBillingAddress(data?.billingAddress);
      setDeliveryAddress(data?.deliveryAddress);
      setNote(data?.note || "");
      setStatus(data?.status);
      setAdvanceAmount(
        data?.booking?.advanceAmount ?? data?.advanceAmount ?? 0,
      );

      if (data?.outTransportInfo) {
        setDriverName(data.outTransportInfo.driverName || "");
        setDriverPhone(data.outTransportInfo.driverPhone || "");
        setDriverPlace(data.outTransportInfo.driverPlace || "");
      }
      if (data?.othersCost) {
        setOthersName(data.othersCost.othersName || "");
        setOthersMoney(data.othersCost.othersMoney || "");
      }

      const updatedOrderList =
        data?.feed_details?.map((order) => ({
          id: order?.id,
          productId: order?.productId ?? order?.product?.id ?? "",
          productName: order?.product?.shortName || order?.product?.name || "",
          unitId: order?.unitId ?? order?.unit?.id ?? "",
          unitName: order?.unit?.name || "",
          sizeOrWeight: order?.product?.sizeOrWeight || 1,
          basePrice: order?.product?.basePrice || 0,
          currentPrice: order?.bookingPrice || order?.salePrice || 0,
          qty: order?.qty || 0, // kg
          pcsQty: order?.pcsQty ?? order?.pcs_qty ?? "",
          stock: order?.product?.closingBalance ?? order?.product?.stock ?? "",
          unitBatchNo: order?.unitBatchNo || "",
          tradePrice: order?.tradePrice || "",
          salePrice: order?.salePrice || "",
          remarks: order?.remarks || "",
        })) || [];

      setOrderList(updatedOrderList);
    } catch (err) {
      loadedOrderIdRef.current = null;
      console.error("Failed to load order:", err);
      toast.error(
        err?.response?.data?.message || "Failed to load order details!",
      );
    } finally {
      setReadLoading(false);
    }
  }

  useEffect(() => {
    // Wait for all dropdown options before loading the order only once.
    // Prevent late requests from overwriting user edits.
    if (!id || !sectors.length || !salescategories.length || !employees.length)
      return;
    if (loadedOrderIdRef.current === String(id)) return;
    loadedOrderIdRef.current = String(id);
    getOne(id);
  }, [id, employees, sectors, salescategories]);

  // dealer change / balance
  const handleDealerChange = (selectedOption) => {
    if (selectedOption) {
      setDealerId(selectedOption.value);
      setBillingAddress(selectedOption.address);
      if (sameAsAddress) setDeliveryAddress(selectedOption.address);
    } else {
      setDealerId("");
      setBillingAddress("");
      setDeliveryAddress("");
    }
  };

  useEffect(() => {
    if (!dealerId) {
      setReceiverBalance(0);
      return;
    }
    (async () => {
      try {
        const balanceData = await new DealerService().getDealerBalance(
          dealerId,
        );
        setReceiverBalance(balanceData?.balance);
      } catch {
        setReceiverBalance(0);
      }
    })();
  }, [dealerId]);

  // addresses
  const handleCheckboxChange = (e) => {
    const isChecked = e.target.checked;
    setSameAsAddress(isChecked);
    if (isChecked) setDeliveryAddress(billingAddress);
    else setDeliveryAddress("");
  };
  useEffect(() => {
    if (sameAsAddress) setDeliveryAddress(billingAddress);
  }, [billingAddress, sameAsAddress]);

  // rows handlers
  const addNewField = () => {
    setOrderList((prev) => [
      ...prev,
      {
        id: undefined,
        productId: "",
        unitId: "",
        tradePrice: "",
        salePrice: "",
        qty: "",
        pcsQty: "",
        sizeOrWeight: "",
        unitBatchNo: "",
        remarks: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = orderList.filter((_, i) => i !== index);
    setOrderList(newList);
    setDepotCost(0); // Wastage: always 0
  };

  // const handleFieldChange = async (e, index) => {
  //   const { name, value } = e.target;
  //   const newList = [...orderList];
  //   newList[index] = { ...newList[index], [name]: value };

  //   if (name === "productId" && value) {
  //     try {
  //       if (!dealerId) return toast.error("Select dealer first!");
  //       const existsAt = orderList.findIndex((it) => it.productId == value);
  //       if (existsAt !== index && existsAt !== -1)
  //         return toast.error("Select different product!");

  //       newList[index].categoryId = Number(saleCategoryId);
  //       newList[index].subCategoryId = Number(subCategoryId);
  //       newList[index].childCategoryId = Number(childCategoryId);

  //       const feedOrderService = new LbOrderService();
  //       const productService = new ProductService();

  //       const currentPrice =
  //         await feedOrderService.getFeedProductDailyPrice(value);
  //       const data = await productService.getProductDetailsById(value);
  //       const { unitId, unitName } = await productService.getProductById(value);

  //       const productDefaultStock =
  //         products.find((it) => it.value === value)?.stock || 0;

  //       newList[index].unitId = unitId || "";
  //       newList[index].unitName = unitName || "";
  //       newList[index].stock = productDefaultStock;

  //       const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
  //       newList[index].sizeOrWeight = sizeOrWeight;
  //       newList[index].basePrice = parseFloat(data.basePrice) || 0;
  //       newList[index].currentPrice = parseFloat(currentPrice) || 0;

  //       // Wastage: no depot, no commission
  //       const baseUnitPrice = parseFloat(currentPrice) || 0;
  //       newList[index].tradePrice = baseUnitPrice;
  //       newList[index].salePrice = baseUnitPrice;
  //       setDepotCost(0);
  //     } catch (error) {
  //       console.error("Failed to fetch product details:", error);
  //       newList[index].tradePrice = 0;
  //       newList[index].unitId = "";
  //       newList[index].unitName = "";
  //     }
  //   }

  //   if (name === "qty") {
  //     const qty = parseFloat(value) || 0;
  //     const stockKg = parseFloat(newList[index].stock || 0);
  //     newList[index].qtyError = qty > stockKg;
  //   }

  //   if (name === "pcsQty") newList[index].pcsQty = value;
  //   if (name === "unitId") newList[index].unitId = value;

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

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };

    if (isService) {
      if (name === "productId") {
        const p = serviceProducts.find(
          (p) => String(p.value) === String(value),
        );
        const previous = orderList[index];
        const same = String(previous?.productId ?? "") === String(value);
        newList[index] = {
          ...newList[index],
          unitId: same ? previous.unitId : (p?.unitId ?? ""),
          salePrice: same ? previous.salePrice : (p?.salePrice ?? ""),
          qty: same ? previous.qty : "",
          pcsQty: same ? previous.pcsQty : "",
          tradePrice: 0,
          stock: 0,
          basePrice: 0,
          currentPrice: 0,
          remarks: same ? previous.remarks : "",
        };
      }
      newList[index].categoryId = "8";
      newList[index].subCategoryId = String(subCategoryId || "");
      newList[index].childCategoryId = String(childCategoryId || "");
      newList[index].qtyError = false;
      newList[index].salePriceError = false;
      newList[index].totalPrice =
        Number(newList[index].salePrice || 0) *
        Number(
          isKgSalable ? newList[index].qty || 0 : newList[index].pcsQty || 0,
        );
      setOrderList(newList);
      return;
    }

    // KG field cannot receive a value while KG sale is OFF.
    if (name === "qty" && !isKgSalable) {
      newList[index].qty = 0;
      newList[index].qtyError = false;
      setOrderList(newList);
      return;
    }

    if (name === "productId" && value) {
      try {
        if (!dealerId) return toast.error("Select dealer first!");
        const existsAt = orderList.findIndex((it) => it.productId == value);
        if (existsAt !== index && existsAt !== -1)
          return toast.error("Select different product!");

        const feedOrderService = new LbOrderService();
        const productService = new ProductService();

        const currentPrice =
          await feedOrderService.getFeedProductDailyPrice(value);
        const data = await productService.getProductDetailsById(value);
        const { unitId, unitName } = await productService.getProductById(value);

        const productDefaultStock =
          products.find((it) => it.value === value)?.stock || 0;

        const productDefaultPcsStock =
          products.find((it) => it.value === value)?.pcsStock || 0;

        newList[index].unitId = unitId || "";
        newList[index].unitName = unitName || "";
        newList[index].stock = productDefaultStock;
        newList[index].pcsStock = productDefaultPcsStock;

        const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
        newList[index].sizeOrWeight = sizeOrWeight;
        newList[index].basePrice = parseFloat(data.basePrice) || 0;
        newList[index].currentPrice = parseFloat(currentPrice) || 0;

        // Commission removed — use current price only
        // const baseUnitPrice = parseFloat(currentPrice) || 0;

        // newList[index].tradePrice = baseUnitPrice;
        // newList[index].salePrice = baseUnitPrice;

        // Commission removed — use current price only
        const baseUnitPrice = parseFloat(currentPrice) || 0;

        // Preserve existing Sale Price when selecting
        // the same product on Update page
        const previousItem = orderList[index];

        const isSameProduct =
          String(previousItem?.productId ?? "") === String(value);

        const previousSalePrice = previousItem?.salePrice;

        newList[index].tradePrice = isSameProduct
          ? (previousItem?.tradePrice ?? baseUnitPrice)
          : baseUnitPrice;

        newList[index].salePrice =
          isSameProduct &&
          previousSalePrice !== "" &&
          previousSalePrice !== null &&
          previousSalePrice !== undefined
            ? previousSalePrice
            : baseUnitPrice;

        setDepotCost(0); // no depot cost for LB
      } catch (error) {
        console.error("Failed to fetch trade price or product details:", error);
        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    // qty handling (Live Bird: kg)
    if (name === "qty") {
      const qtyKg = parseFloat(value) || 0;
      const stockKg = parseFloat(newList[index].stock || 0);
      newList[index].qtyError = qtyKg > stockKg;
    }

    if (name === "pcsQty") newList[index].pcsQty = value;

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

  if (readLoading) return <Loading />;

  // UI
  const GRID_WS = { gridTemplateColumns: "repeat(14, minmax(0,1fr))" };

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/ws-orders">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>

        <h4 className="my-2">
          {isService ? "Update Service Sales" : "Update Wastage Sales"}
        </h4>

        <div className="flex min-h-screen flex-col">
          {/* top meta */}
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              {/* left meta */}
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="form-label">Company</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Company"
                      options={companies}
                      value={
                        companies.find(
                          (c) => String(c.value) === String(companyId),
                        ) || null
                      }
                      onChange={(selected) =>
                        setCompanyId(selected?.value ?? "")
                      }
                      isDisabled={supLoading}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">Sales Point</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Sales point"
                      options={sectors}
                      value={sector}
                      onChange={(selected) => {
                        setSector(selected);
                        setSalesPointId(selected?.value);
                      }}
                      isDisabled={supLoading}
                      required
                    />
                  </div>
                  <div>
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

                <div className="grid grid-cols-4 gap-2">
                  <Select
                    label="Category"
                    placeholder="Sale Categories"
                    options={salescategories.filter(
                      (c) => String(c.value) === (isService ? "8" : "7"),
                    )}
                    value={saleCategoryId}
                    onChange={() => {}}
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
                    label="Sale Type"
                    placeholder=" Sale type"
                    options={[
                      { label: "Service", value: "Service" },
                      { label: "Wholesale", value: "Wholesale" },
                      { label: "Retail", value: "Retail" },
                      { label: "Bulk Sale", value: "Bulk Sale" },
                      { label: "Online Sale", value: "Online Sale" },
                    ]}
                    value={saleType}
                    onChange={(e) => {
                      const next = e.target.value;
                      if ((next === "Service") !== isService) {
                        setSaleCategoryId(next === "Service" ? "8" : "7");
                        setSubCategoryId("");
                        setChildCategoryId("");
                        setDealerId("");
                        setOrderList([]);
                      }
                      setSaleType(next);
                    }}
                  />
                </div>

                <div className="grid grid-cols-4 gap-2">
                  <Textinput
                    label="Invoice Date"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                  />
                  <Textinput
                    label="Due Date"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                  <Select
                    label="Transport Type"
                    placeholder="Transport Type"
                    options={[
                      { label: "By Track", value: "By Track" },
                      { label: "By PickUp", value: "By PickUp" },
                      { label: "By Van", value: "By Van" },
                      { label: "By Own", value: "By Own" },
                    ]}
                    value={transportType}
                    onChange={(e) => setTransportType(e.target.value)}
                  />
                  <Select
                    label="TransportBy"
                    placeholder="TransportBy"
                    options={[
                      { label: "Company(PF)", value: "Company" },
                      { label: "Dealer", value: "Dealer" },
                      { label: "Others", value: "Others" },
                    ]}
                    value={transportBy}
                    onChange={(e) => setTransportBy(e.target.value)}
                  />
                  <Textinput
                    label="Driver Name "
                    name="driverName"
                    register={() => {}}
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                  />
                  <Textinput
                    label="Driver Phone"
                    type="text"
                    name="driverPhone"
                    register={() => {}}
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                  />
                  <Textarea
                    label="Vehicle Details"
                    value={driverPlace}
                    onChange={(e) => setDriverPlace(e.target.value)}
                  />
                  <Textarea
                    label="Note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                {/* <div className="grid grid-cols-4 gap-2">
                  <div className="flex flex-col justify-center">
                    <div className="flex h-full items-center">
                      <Checkbox
                        label="Is Labour Bill"
                        type="checkbox"
                        value={isLabourBill}
                        onChange={() => {
                          const v = !isLabourBill;
                          setIsLabourBill(v);
                          if (!v) setLoadBy("");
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
                    value={labInfos.find((lab) => lab.value === loadBy) || null}
                    onChange={(e) => setLoadBy(e.target.value)}
                  />
                </div> */}

                <div className="grid grid-cols-3 gap-2">
                  <Renderer
                    permissions={[permissions.wastageOrder.saleAuthorized]}
                  >
                    <Checkbox
                      label="Checked Authorized"
                      type="checkbox"
                      value={pOverRideBy}
                      onChange={() => setPOverRideBy(!pOverRideBy)}
                      activeClass="outline-1 outline-primary-500 bg-primary-500"
                    />
                    {pOverRideBy ? (
                      <div>
                        <label className="form-label">Authorized Person</label>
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
                      </div>
                    ) : null}
                  </Renderer>
                  <div className="flex flex-col justify-center gap-1">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isKgSalable}
                        onChange={(e) => setIsKgSalable(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-primary-500"
                      />
                      <span>isKgSalable</span>
                    </label>
                    <p className="text-xs text-slate-400">
                      {isKgSalable
                        ? "Price calculation by KG Quantity"
                        : "Price calculation by PCS Quantity"}
                    </p>
                  </div>
                </div>
              </div>

              {/* right meta */}
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
                <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-4">
                  <div className="sm:col-span-3">
                    <label className="form-label">Dealer</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Dealer"
                      options={dealers}
                      value={
                        dealers.find(
                          (d) => String(d.value) === String(dealerId),
                        ) || null
                      }
                      onChange={handleDealerChange}
                      isClearable
                    />
                  </div>
                  <div className="sm:col-span-1 sm:max-w-[200px]">
                    <label className="form-label" style={{ color: "red" }}>
                      Dealer Balance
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

                <div className="grid grid-cols-3 gap-2">
                  <Textarea
                    label="Billing Address"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                  />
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
                  <Textarea
                    label="Delivery Address"
                    value={deliveryAddress}
                    onChange={(e) => {
                      setSameAsAddress(false);
                      setDeliveryAddress(e.target.value);
                    }}
                  />
                </div>
                {/* --- Weight Scale Info --- */}
                {dealerId && !isService && (
                  <WastageUpdateWeightScaleTable
                    dealerId={dealerId}
                    setOrderList={setOrderList}
                  />
                )}
              </div>
            </div>
          </div>

          {isService ? (
            <div className="flex w-full flex-col gap-1 p-3">
              <h5 className="my-2">Add Items</h5>
              <div className="w-full overflow-x-auto">
                <div
                  className="grid min-w-[1200px] items-center gap-2 border border-primary-500 bg-primary-500 p-2 text-center text-white"
                  style={{
                    gridTemplateColumns:
                      "minmax(220px,3fr) minmax(120px,1.5fr) repeat(2,minmax(105px,1fr)) minmax(130px,1.5fr) minmax(100px,1fr) minmax(110px,1fr) minmax(170px,2fr) 55px",
                  }}
                >
                  {[
                    "Product",
                    "Unit",
                    "Qty (kg/pcs)",
                    "Qty (pcs)",
                    "S Price",
                    "UB No",
                    "Tl Price",
                    "Remarks",
                    "Action",
                  ].map((h) => (
                    <div key={h}>{h}</div>
                  ))}
                </div>
                {orderList.map((item, i) => {
                  const grid = {
                    gridTemplateColumns:
                      "minmax(220px,3fr) minmax(120px,1.5fr) repeat(2,minmax(105px,1fr)) minmax(130px,1.5fr) minmax(100px,1fr) minmax(110px,1fr) minmax(170px,2fr) 55px",
                  };
                  const field = (name, placeholder, readOnly = false) => (
                    <Textinput
                      type="number"
                      name={name}
                      placeholder={placeholder}
                      register={() => {}}
                      value={
                        readOnly
                          ? Number(item.salePrice || 0) *
                            Number(
                              isKgSalable ? item.qty || 0 : item.pcsQty || 0,
                            )
                          : (item[name] ?? "")
                      }
                      onChange={
                        readOnly ? undefined : (e) => handleFieldChange(e, i)
                      }
                      readOnly={readOnly}
                    />
                  );
                  const visibleProducts = serviceProducts.some(
                    (p) => String(p.value) === String(item.productId),
                  )
                    ? serviceProducts
                    : item.productId
                      ? [
                          {
                            value: item.productId,
                            label:
                              item.productName ||
                              `Saved Product #${item.productId}`,
                          },
                          ...serviceProducts,
                        ]
                      : serviceProducts;
                  return (
                    <div
                      key={item.id ?? i}
                      className="grid min-w-[1200px] items-start gap-2 border-b border-primary-500 p-2"
                      style={grid}
                    >
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        placeholder="Select Product"
                        options={visibleProducts}
                        value={
                          visibleProducts.find(
                            (p) => String(p.value) === String(item.productId),
                          ) || null
                        }
                        onChange={(opt) =>
                          handleFieldChange(
                            {
                              target: {
                                name: "productId",
                                value: opt?.value ?? "",
                              },
                            },
                            i,
                          )
                        }
                        isClearable
                        isDisabled={supLoading}
                        menuPortalTarget={document.body}
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        }}
                      />
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        placeholder="Unit"
                        options={units}
                        value={
                          units.find(
                            (u) => String(u.value) === String(item.unitId),
                          ) || null
                        }
                        onChange={(opt) =>
                          handleFieldChange(
                            {
                              target: {
                                name: "unitId",
                                value: opt?.value ?? "",
                              },
                            },
                            i,
                          )
                        }
                        menuPortalTarget={document.body}
                        styles={{
                          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                        }}
                      />
                      {field("qty", "kg/pcs")}
                      {field("pcsQty", "pcs")}
                      {field("salePrice", "S Price")}
                      {field("unitBatchNo", "UB No")}
                      {field("totalPrice", "Tl Price", true)}
                      <input
                        type="text"
                        name="remarks"
                        placeholder="Remarks"
                        value={item.remarks ?? ""}
                        onChange={(e) => handleFieldChange(e, i)}
                        className="form-control w-full"
                      />
                      <Button
                        type="button"
                        onClick={() => removeField(i)}
                        className="btn-xs rounded bg-red-500 px-2 py-1 text-white"
                        icon="heroicons-outline:trash"
                      />
                    </div>
                  );
                })}
                <Button
                  type="button"
                  className="btn-sm btn-success-500 mt-2 bg-success-500"
                  text="Add Item"
                  onClick={addNewField}
                />
              </div>
            </div>
          ) : (
            <>
              {/* ------------ Add Items (WASTAGE ONLY) ------------ */}
              <div className="flex w-full flex-col gap-1 p-3">
                <h5 className="my-2">Add Items</h5>

                <div className="scrollbar-hide w-full overflow-x-auto">
                  <style jsx>{`
                    .scrollbar-hide::-webkit-scrollbar {
                      display: none;
                    }
                    .scrollbar-hide {
                      -ms-overflow-style: none;
                      scrollbar-width: none;
                    }
                  `}</style>

                  {/* Header */}
                  <div
                    className="grid min-w-[1200px] gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white"
                    style={GRID_WS}
                  >
                    <div className="col-span-3">Product</div>
                    <div>Stock (kg)</div>
                    <div>MRP</div>
                    <div>Base-Price</div>
                    <div>Unit</div>
                    <div>Wastage (kg/pcs)</div>
                    <div>Wastage (pcs)</div>
                    <div>Tr Price</div>
                    <div>S Price</div>
                    <div>UB No</div>
                    <div>Tl Price</div>
                    <div></div>
                  </div>

                  {/* Rows */}
                  {orderList.map((item, i) => (
                    <div
                      className="grid items-center gap-2 border-b border-primary-500 p-2"
                      style={GRID_WS}
                      key={i}
                    >
                      {/* Product */}
                      <div className="col-span-3">
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={products}
                          name="productId"
                          value={
                            products.find(
                              (p) => String(p.value) === String(item.productId),
                            ) || null
                          }
                          onChange={(selectedOption) =>
                            handleFieldChange(
                              {
                                target: {
                                  name: "productId",
                                  value: selectedOption
                                    ? selectedOption.value
                                    : "",
                                },
                              },
                              i,
                            )
                          }
                          isClearable
                          menuPortalTarget={document.body}
                          styles={{
                            menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                          }}
                        />
                      </div>

                      {/* Stock */}
                      <div className="text-center text-sm">
                        <p>{item?.stock || 0} kg</p>
                      </div>

                      <div className="text-center text-sm">
                        <p>{item.basePrice}</p>
                      </div>
                      <div className="text-center text-sm">
                        <p>{item.currentPrice}</p>
                      </div>

                      {/* Unit */}
                      <div>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={units}
                          name="unitId"
                          register={() => {}}
                          value={
                            units.find(
                              (u) => String(u.value) === String(item.unitId),
                            ) || null
                          }
                          onChange={(opt) =>
                            handleFieldChange(
                              {
                                target: {
                                  name: "unitId",
                                  value: opt ? opt.value : "",
                                },
                              },
                              i,
                            )
                          }
                          // isClearable={false}
                          menuPortalTarget={document.body}
                          styles={{
                            menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                          }}
                        />
                      </div>

                      {/* qty (kg/pcs) */}
                      {/* <div>
                    <Textinput
                      placeholder="kg or pcs"
                      type="number"
                      name="qty"
                      register={() => {}}
                      value={item.qty || ""}
                      onChange={(e) => handleFieldChange(e, i)}
                      className={`${item.qtyError ? "border-red-500" : ""}`}
                    />
                    {item.qtyError && (
                      <span className="text-xs text-red-500">
                        exceed stock!
                      </span>
                    )}
                  </div> */}
                      <div className="flex items-center gap-1">
                        <Renderer
                          permissions={[permissions.wastageOrder.wsWeight]}
                        >
                          {/* Checkbox */}
                          <input
                            type="checkbox"
                            checked={item.isWsWeightEditable || false}
                            onChange={(e) =>
                              handleFieldChange(
                                {
                                  target: {
                                    name: "isWsWeightEditable",
                                    value: e.target.checked,
                                  },
                                },
                                i,
                              )
                            }
                            className="h-4 w-4"
                            title="Enable Bird Weight (kg)"
                          />
                        </Renderer>

                        {/* Textinput */}
                        <Textinput
                          placeholder="kg/pcs"
                          type="number"
                          name="qty"
                          register={() => {}}
                          value={item.qty || ""}
                          onChange={(e) => handleFieldChange(e, i)}
                          className={`${item.qtyError ? "border-red-500" : ""}`}
                          disabled={!item.isWsWeightEditable}
                        />
                        {item.qtyError && (
                          <span className="text-xs text-red-500">
                            exceed stock!
                          </span>
                        )}
                      </div>

                      {/* pcsQty (optional) */}
                      <div>
                        <Textinput
                          placeholder="pcs"
                          type="number"
                          name="pcsQty"
                          register={() => {}}
                          value={item.pcsQty || ""}
                          onChange={(e) => handleFieldChange(e, i)}
                        />
                      </div>

                      {/* Prices */}
                      <div>
                        <Textinput
                          placeholder="Tr Price"
                          type="number"
                          name="tradePrice"
                          register={() => {}}
                          value={item?.tradePrice || ""}
                          onChange={(e) => handleFieldChange(e, i)}
                          disabled
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder="S Price"
                          type="number"
                          name="salePrice"
                          register={() => {}}
                          value={item?.salePrice || ""}
                          onChange={(e) => handleFieldChange(e, i)}
                          required
                        />
                        {item.salePriceError && (
                          <p className="text-sm font-bold text-red-500">
                            {item.salePriceErrorMessage}
                          </p>
                        )}
                      </div>

                      <div>
                        <Textinput
                          placeholder="UB No"
                          type="number"
                          name="unitBatchNo"
                          register={() => {}}
                          value={item.unitBatchNo}
                          onChange={(e) => handleFieldChange(e, i)}
                        />
                      </div>

                      <div>
                        <Textinput
                          placeholder="Tl Price"
                          name="totalPrice"
                          register={() => {}}
                          value={
                            Number(item?.salePrice || 0) *
                              Number(
                                isKgSalable
                                  ? item?.qty || 0
                                  : item?.pcsQty || 0,
                              ) || 0
                          }
                          readOnly
                        />
                      </div>

                      <div className="flex items-center justify-center">
                        <Button
                          type="button"
                          onClick={() => removeField(i)}
                          className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                          icon="heroicons-outline:trash"
                        />
                      </div>
                    </div>
                  ))}

                  <Button
                    className="btn-sm btn-success-500 mt-2 bg-success-500"
                    type="button"
                    text="Add Item"
                    onClick={addNewField}
                  />
                </div>
              </div>
            </>
          )}

          {/* totals card */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:gap-10">
            <div className="flex translate-y-2 flex-wrap gap-1">
              <p className="font-semibold">In Words :</p>
              <p>{convertAmountIntoWords(totalAmount)}</p>
            </div>
            <Card>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <div>
                  {/* <Textinput
                    label="Depot Cost(View Only)"
                    type="number"
                    value={depotCost}
                    onChange={(e) => setDepotCost(e.target.value)}
                    readonly
                  /> */}
                </div>
                <Textinput
                  label="SubTotal Amount"
                  type="number"
                  className="text-xl font-bold"
                  value={subTotal}
                  readonly
                />
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <Textinput
                  label="Vat"
                  type="number"
                  value={vat}
                  onChange={(e) => setVat(e.target.value)}
                />
                <Select
                  label="Discount Type"
                  options={[
                    { label: "Discount(%)", value: "Discount" },
                    { label: "Flat Discount", value: "Flat Discount" },
                  ]}
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                />
                <Textinput
                  label="Discount"
                  type="number"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                />
                <Textinput
                  label="Transport Cost"
                  type="number"
                  value={transportCost}
                  onChange={(e) => setTransportCost(e.target.value)}
                />

                <div
                  className={`mb-2 mt-3 rounded border border-gray-300 px-2 pt-2 ${showOthersName && "pb-2"}`}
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
                  type="number"
                  value={dueAmount}
                  onChange={(e) => setDueAmount(e.target.value)}
                />
                <Textinput
                  label="Round Discount"
                  type="number"
                  value={fDiscount}
                  onChange={(e) => setFDiscount(e.target.value)}
                />
                <Textinput
                  label="Advance Booking"
                  type="number"
                  className="text-xl font-bold"
                  value={advanceAmount}
                  readonly
                />
                <Textinput
                  label="Total Amount"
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
    </div>
  );
};

export default WastageUpdate;
