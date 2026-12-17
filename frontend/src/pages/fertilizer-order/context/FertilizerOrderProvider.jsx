import React, { createContext, useContext, useEffect, useState } from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";

// UI deps (children use via context)
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";

// Services
import DealerService from "@/services/DealerService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import CategoryService from "@/services/CategoryService";
import ProductService from "@/services/ProductService";
import EmployeeService from "@/services/EmployeeService";
import FeedDraftService from "@/services/FeedDraftService";
import FeedBookingService from "@/services/FeedBookingService";
import FeedOrderService from "@/services/FeedOrderService";
import FeedCommissionService from "@/services/FeedCommissionService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
import LabourInfoService from "@/services/LabourInfoService";
import UnitService from "@/services/UnitService";
// import CompanyService from "@/services/CompanyService";

import { useNavigate } from "react-router-dom";
import { calculateTotalAmount } from "@/util/calculateFeedCommissionPrice";

const FertilizerOrderContext = createContext(null);
export const useFertilizerOrder = () => useContext(FertilizerOrderContext);

export const FertilizerOrderProvider = ({ children }) => {
  // ===== state =====
  const [feedBookings, setFeedBookings] = useState([]);
  const [feedBooking, setFeedBooking] = useState(null);
  const [feeddrafts, setFeedDrafts] = useState([]);
  const [feedDraft, setFeedDraft] = useState(null);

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

  // const [companyId, setCompanyId] = useState(8);
  // const [companies, setCompanies] = useState([]);

  const [labInfos, setLabInfos] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [employeeCheck, setEmployeeCheck] = useState(null);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState(6);
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [feedDraftId, setFeedDraftId] = useState("");

  const [saleType, setSaleType] = useState("");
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
  const [invoiceDate, setInvoiceDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [dueDate, setDueDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState(false);
  const [transportCost, setTransportCost] = useState(0);
  const [othersCost, setOthersCost] = useState(0);
  const [depotCost, setDepotCost] = useState(0);
  const [billingAddress, setBillingAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [status, setStatus] = useState("");

  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [driverPlace, setDriverPlace] = useState("");

  const [othersName, setOthersName] = useState("");
  const [othersMoney, setOthersMoney] = useState(0);
  const [showOthersName, setShowOthersName] = useState(false);

  const [sameAsAddress, setSameAsAddress] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [subTotal, setSubTotal] = useState(0);

  const [sector, setSector] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [dealerBalance, setDealerBalance] = useState("");

  const [commissionData, setCommissionData] = useState([]);
  const [units, setUnits] = useState([]);

  const [orderList, setOrderList] = useState([
    {
      categoryId: "",
      subCategoryId: "",
      childCategoryId: "",
      productId: "",
      stock: "",
      unitId: "",
      tradePrice: "",
      salePrice: "",
      qty: "",
      sizeOrWeight: "",
      bookingKGQty: "",
      unitBatchNo: "",
    },
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const ds = new DealerService();
        const dealData = await ds.getFertilizerDealList();
        const opts =
          dealData?.map((del) => ({
            label: `${del?.tradeName} (${del?.dealerCode})`,
            value: del?.id,
            address: del?.address,
          })) || [];
        setDealers(opts);

        if (
          dealerId &&
          !opts.some((d) => String(d.value) === String(dealerId))
        ) {
          setDealerId("");
          setBillingAddress("");
          setDeliveryAddress("");
          setDealerBalance("");
        }
      } catch (err) {
        console.log(err);
      }
    })();
  }, []); // once

  // Commission preview
  useEffect(() => {
    const run = async () => {
      const data = await new FeedCommissionService().getDealerCommissionsAmount(
        dealerId,
      );
      setCommissionData(data);
    };
    if (dealerId) run();
  }, [dealerId]);

  // totals
  useEffect(() => {
    const localSub = orderList.reduce(
      (acc, it) =>
        acc + parseFloat(it?.salePrice || 0) * parseFloat(it?.qty || 0),
      0,
    );
    setSubTotal(Math.round(localSub));

    let subTotalAmount = isNaN(localSub) ? 0 : localSub;
    if (discountType === "Discount" && !isNaN(discount)) {
      subTotalAmount -= subTotalAmount * (parseFloat(discount || 0) / 100);
    } else if (discountType === "Flat Discount" && !isNaN(discount)) {
      subTotalAmount -= parseFloat(discount || 0);
    }
    subTotalAmount -= Number(fDiscount || 0);
    subTotalAmount += subTotalAmount * (Number(vat || 0) / 100);
    subTotalAmount += Number(transportCost || 0);
    subTotalAmount += Number(othersMoney || 0);

    setTotalAmount(Math.round(subTotalAmount - Number(advanceAmount || 0)));
  }, [
    orderList,
    discount,
    discountType,
    fDiscount,
    vat,
    transportCost,
    othersMoney,
    advanceAmount,
  ]);

  // Products by childCategory + sector (keep selected if missing)
  useEffect(() => {
    (async () => {
      try {
        if (!childCategoryId || !sector) return;

        const productWithStock =
          await new ProductService().getFeedProductsWithStock(
            parseInt(childCategoryId),
            sector?.value,
          );

        let productOptions =
          productWithStock?.data?.map((item) => ({
            label: `${item.shortName} (${item.closingBalance})`,
            value: item?.id,
            stock: item.closingBalance,
          })) || [];

        const selectedIds = orderList.map((x) => x.productId).filter(Boolean);
        const notIn = selectedIds.filter(
          (id) => !productOptions.some((o) => o.value === id),
        );

        if (notIn.length) {
          const ps = new ProductService();
          const adds = await Promise.all(
            notIn.map(async (pid) => {
              const p = await ps.getProductDetailsById(pid);
              return {
                label: `${p.shortName} (${p.closingBalance})`,
                value: p.id,
                stock: p.closingBalance,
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
  }, [childCategoryId, sector, orderList]);

  useEffect(() => {
    (async () => {
      try {
        const cateData = await new CategoryService().getCateList();
        // const secData = await new SectorService().getSalesPointFilterList();
        const secData = await new SectorService().getSectorFilterList();
        const empData = await new EmployeeService().getSalesEmpList();
        const subData = await new SubCategoryService().getAll();
        const chiData = await new ChildCategoryService().getAll();
        const fDraftData = await new FeedDraftService().getAll();
        const fBookData = await new FeedBookingService().getFeedBookList();
        const cmData = await new FeedCommissionService().getCommissionList();
        const unitData = await new UnitService().getAll();
        // const comData = await new CompanyService().getAll();

        setSectorData(secData);

        // setSalesCategories(
        //   cateData?.map((c) => ({ label: c?.name, value: c?.id })),
        // );

        // --- FERTILIZER ONLY  ---
        const fertilizerOnly = (cateData || []).filter((cat) =>
          /fertilizer/i.test(cat?.name || ""),
        );
        const toOptions = (arr) =>
          arr.map((c) => ({ label: c?.name, value: c?.id }));

        if (fertilizerOnly.length) {
          setSalesCategories(toOptions(fertilizerOnly));
          // preselect fertilizer
          setSaleCategoryId(String(fertilizerOnly[0].id));
        } else {
          // fallback: show all, select first
          setSalesCategories(toOptions(cateData || []));
          if ((cateData || []).length)
            setSaleCategoryId(String(cateData[0].id));
        }
        // ------------------------------------------------

        // setSectors(secData?.map((s) => ({ label: sectorLabel(s), value: s?.id })));
        setSectors(
          secData?.map((s) => ({
            // label: sectorLabel(s),
            label: `${sectorLabel(s)} (${!!Number(s?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
            value: s?.id,
          })),
        );

        // const filteredEmp = empData?.filter(
        //   (emp) => emp?.departmentName === "Sales & Marketing",
        // );
        // setEmployees(
        //   filteredEmp?.map((emp) => ({
        //     label: emp?.employeeName,
        //     value: emp?.employeeId,
        //   })),
        // );

        const filteredEmp = (empData || []).filter((emp) => {
          const sectorName = String(emp?.sectorName || "")
            .trim()
            .toLowerCase();

          const departmentName = String(emp?.departmentName || "")
            .trim()
            .toLowerCase();

          return (
            // Head Office ---> Sales & Marketing Department
            (sectorName === "head office" &&
              departmentName === "sales & marketing") ||
            // Fertilizer Plant---> All Department
            sectorName === "fertilizer plant 1"
          );
        });

        setEmployees(
          filteredEmp.map((emp) => ({
            label: `${emp?.employeeName} (${emp?.sectorName} - ${emp?.departmentName})`,
            value: emp?.employeeId,
          })),
        );

        setSubCategories(
          subData?.map((s) => ({
            label: s?.subCategoryName,
            value: s?.id,
            cateId: s?.category?.id,
          })),
        );
        setChildCategories(
          chiData?.map((c) => ({
            label: c?.childCategoryName,
            value: c?.id,
            subCateId: c?.subCategory?.id,
          })),
        );

        setFeedDrafts(
          fDraftData?.map((fd) => ({
            label: fd?.feedId,
            value: fd?.id,
            secId: fd?.sector?.id,
          })),
        );
        setFeedBookings(
          fBookData?.map((fb) => ({
            label: `(${fb?.bookingId}-${fb?.invoiceDate}) (${fb?.dealer?.dealerCode}) ${fb?.dealer?.tradeName}-${fb?.dealer?.zoneName}`,
            value: fb?.id,
            secId: fb?.bookingPoint?.id,
          })),
        );
        setCommissions(
          cmData?.map((c) => ({
            label: `(${c?.commissionNo}) (${c?.dealer?.dealerCode}) ${c?.dealer?.tradeName}`,
            value: c?.id,
          })),
        );
        setUnits(
          (unitData || []).map((u) => ({ label: u?.name, value: u?.id })),
        );

        // setCompanies(
        //   (comData || []).map((com) => ({
        //     label: com?.nameEn,
        //     value: com?.id,
        //   })),
        // );
      } catch (err) {
        console.log(err);
      }
    })();

    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // Lab infos by depot
  useEffect(() => {
    (async () => {
      if (!salesPointId) {
        setLabInfos([]);
        setLoadBy("");
        return;
      }
      try {
        const labData = await new LabourInfoService().getLabInfoList();
        const filtered = labData?.filter(
          (lab) => String(lab?.depotId) === String(salesPointId),
        );
        const lbs = filtered?.map((lab) => ({
          label: ` ${lab?.labourName}-${lab?.name}`,
          value: lab?.id,
        }));
        setLabInfos(lbs || []);
        setLoadBy(filtered && filtered.length > 0 ? filtered[0].id : "");
      } catch (e) {
        console.error("Error fetching labour info:", e);
      }
    })();
  }, [salesPointId]);

  useEffect(() => {
    if (loadBy) setIsLabourBill(true);
  }, [loadBy]);

  useEffect(() => {
    setSubCategoryId("");
    setChildCategoryId("");
  }, [saleCategoryId]);
  useEffect(() => setChildCategoryId(""), [subCategoryId]);

  // ===== handlers =====
  const handleDealerChange = (selectedOption) => {
    if (selectedOption) {
      setDealerId(selectedOption.value);
      setBillingAddress(selectedOption.address);
      if (sameAsAddress) setDeliveryAddress(selectedOption.address);
      fetchDealerBalance(selectedOption.value);
    } else {
      setDealerId("");
      setBillingAddress("");
      setDeliveryAddress("");
      setDealerBalance("");
    }
  };

  const fetchDealerBalance = async (id) => {
    try {
      const res = await new DealerService().getDealerBalance(id);
      setDealerBalance(res?.balance || "0.00");
      return res?.balance;
    } catch {
      toast.error("Failed to fetch dealer balance.");
      setDealerBalance("0.00");
      return null;
    }
  };

  const handleCheckboxChange = (e) => {
    const checked = e.target.checked;
    setSameAsAddress(checked);
    setDeliveryAddress(checked ? billingAddress : "");
  };
  useEffect(() => {
    if (sameAsAddress) setDeliveryAddress(billingAddress);
  }, [billingAddress, sameAsAddress]);

  const addNewField = () => {
    setOrderList((p) => [
      ...p,
      {
        categoryId: "",
        subCategoryId: "",
        childCategoryId: "",
        productId: "",
        tradePrice: "",
        salePrice: "",
        qty: "",
        sizeOrWeight: "",
        bookingKGQty: "",
        unitId: "",
        unitBatchNo: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = orderList.filter((_, i) => i !== index);
    // Feed: depot cost depends on total KG
    const depotRate = parseFloat(
      sectorData.find((d) => d.id === parseInt(salesPointId || sector?.value))
        ?.feedDepotCost || 0,
    );
    const totalBookingKGQty = newList.reduce(
      (t, it) => t + (parseFloat(it.bookingKGQty) || 0),
      0,
    );
    setDepotCost(totalBookingKGQty * depotRate);
    setOrderList(newList);
  };

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };

    if (name === "productId" && value) {
      if (!dealerId) return toast.error("Select dealer first!");
      const existsAt = orderList.findIndex((it) => it.productId == value);
      if (existsAt !== index && existsAt !== -1)
        return toast.error("Select different product!");

      try {
        newList[index].categoryId = Number(saleCategoryId);
        newList[index].subCategoryId = Number(subCategoryId);
        newList[index].childCategoryId = Number(childCategoryId);

        const feedOrderService = new FeedOrderService();
        const productService = new ProductService();

        const productCommission = commissionData.find(
          (c) => c.productId == parseInt(value),
        );

        const currentPrice =
          parseFloat(await feedOrderService.getFeedProductDailyPrice(value)) ||
          0;

        const data = await productService.getProductDetailsById(value);
        const { unitId, unitName } = await productService.getProductById(value);

        const productDefaultStock = parseFloat(
          products.find((it) => it.value === value)?.stock || 0,
        );

        newList[index].unitId = unitId || "";
        newList[index].unitName = unitName || "";
        newList[index].stock = productDefaultStock;

        const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
        const noOfBag = Math.floor(productDefaultStock / sizeOrWeight);
        newList[index].noOfBag = noOfBag;
        newList[index].sizeOrWeight = sizeOrWeight;
        newList[index].basePrice = parseFloat(data.basePrice) || 0;
        newList[index].currentPrice = parseFloat(currentPrice) || 0;

        // depot cost per bag (Feed only)
        const depotCostPerBag = parseFloat(
          sectorData.find(
            (s) => s.id === parseInt(salesPointId || sector?.value),
          )?.feedDepotCost || 0,
        );
        // unit trade price = base + depot(per bag * sizeOrWeight)
        const additionalDepotCost = parseFloat(sizeOrWeight) * depotCostPerBag;

        const commissionAmount = productCommission
          ? parseFloat(
              calculateTotalAmount(productCommission, data.basePrice),
            ) || 0
          : null;

        const baseUnitPrice =
          commissionAmount !== null ? commissionAmount : currentPrice;

        newList[index].tradePrice = baseUnitPrice + additionalDepotCost;
        newList[index].salePrice = baseUnitPrice + additionalDepotCost;
        setDepotCost(additionalDepotCost);
      } catch (err) {
        console.error(err);
        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "qty") {
      const bagQty = value;

      // 🧩 validation: must be an integer
      if (!Number.isInteger(Number(bagQty))) {
        toast.error("Bag Qty must be a whole number!");
        return;
      }
      const parsedQty = parseInt(bagQty) || 0;
      const noOfBag = parseFloat(newList[index].noOfBag || 0);

      if (parsedQty > noOfBag) {
        newList[index].qtyError = true;
      } else {
        newList[index].qtyError = false;
        const kg = parsedQty * parseFloat(newList[index].sizeOrWeight || 1);
        newList[index].bookingKGQty = kg;

        if (sectorData.length > 0 && (salesPointId || sector)) {
          const depotRate = parseFloat(
            sectorData.find(
              (d) => d.id === parseInt(salesPointId || sector?.value),
            )?.feedDepotCost || 0,
          );
          const totalBookingKGQty = newList.reduce(
            (t, it) => t + (parseFloat(it.bookingKGQty) || 0),
            0,
          );
          setDepotCost(totalBookingKGQty * depotRate);
        }
      }
    }

    if (name === "salePrice") {
      const tradePrice = parseFloat(newList[index]?.tradePrice || 0);
      const salePrice = parseFloat(value) || 0;
      newList[index].salePriceError =
        salePrice < tradePrice && (!pOverRideBy || !employeeCheck);
      newList[index].salePriceErrorMessage = newList[index].salePriceError
        ? "Insert a base price"
        : "";
    }

    setOrderList(newList);
  };

  const clearOtherSelections = (selectedType) => {
    if (selectedType !== "feedDraft") setFeedDraftId("");
    if (selectedType !== "feed booking") setBookingId("");
  };

  const handleFeedDraftSelect = async (e) => {
    const id = e.target.value;
    setFeedDraftId(id);
    clearOtherSelections("feedDraft");
    try {
      const draft = await new FeedDraftService().getFeedDraftById(id);

      setBookingId(draft.booking?.id || "");
      setSaleCategoryId(draft.saleCategory?.id || "");
      setSubCategoryId(draft.subCategory?.id || "");
      setChildCategoryId(draft.childCategory?.id || "");
      setDealerId(draft.dealer?.id || "");
      setCommissionId(draft.commission?.id || "");
      const matchedSector = sectors.find(
        (sec) => String(sec.value) === String(draft?.sector?.id),
      );
      setSector(matchedSector || null);

      setSaleType(draft.saleType || "");

      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(draft?.salesPerson),
        );
        setEmployee(matchedEmployee || null);
      }

      setTransportType(draft.transportType || "");
      setLoadBy(draft?.labInfo?.id);
      setTransportBy(draft?.transportBy);
      setOutTransportInfo(draft.outTransportInfo || "");
      setSubTotal(draft?.subTotal);
      setDueAmount(draft.dueAmount || "");
      setTotalAmount(draft.totalAmount || "");
      setDiscount(draft.discount || "");
      setDiscountType(draft.discountType || "");
      setFDiscount(draft.fDiscount || "");
      setVat(draft.vat || "");
      setInvoiceDate(draft.invoiceDate || "");
      setDueDate(draft.dueDate || "");
      setNote(draft.note || "");
      setPOverRideBy(draft.pOverRideBy || false);

      if (draft.pOverRideBy && draft.pOverRideBy !== "No") {
        setPOverRideBy(true);
        const matchedAuthorizedEmployee = employees.find(
          (emp) => emp.label === draft.pOverRideBy,
        );
        setEmployeeCheck(matchedAuthorizedEmployee || null);
      } else {
        setPOverRideBy(false);
        setEmployeeCheck(null);
      }

      setTransportCost(draft.transportCost || "");
      setOthersCost(draft.othersCost || "");
      setDepotCost(draft.depotCost || 0);
      setBillingAddress(draft.billingAddress || "");
      setDeliveryAddress(draft.deliveryAddress || "");
      setStatus(draft.status || "");

      if (draft.outTransportInfo) {
        setDriverName(draft.outTransportInfo.driverName || "");
        setDriverPhone(draft.outTransportInfo.driverPhone || "");
        setDriverPlace(draft.outTransportInfo.driverPlace || "");
      }
      if (draft.othersCost) {
        setOthersName(draft.othersCost.othersName || "");
        setOthersMoney(draft.othersCost.othersMoney || "");
      }

      const detailOrderList =
        draft?.feed_draft_details?.map((order) => ({
          ...order,
          productId: order?.product?.id || "",
          unitId: order?.unit?.id || "",
          unitName: order?.unit?.name || "",
        })) || [];

      setOrderList(detailOrderList);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to load draft!",
      );
    }
  };

  const handleFeedBookingSelect = async (e) => {
    const selectedFBookingId = e.target.value;
    setBookingId(selectedFBookingId);
    clearOtherSelections("feed booking");
    if (!selectedFBookingId)
      return toast.error("Please select a valid Feed Booking.");

    try {
      const booking = await new FeedBookingService().getFeedBookingById(
        selectedFBookingId,
      );
      const balance = await fetchDealerBalance(booking.dealer?.id);
      if (balance) setDealerBalance(balance);

      setSaleCategoryId(booking.saleCategory?.id || "");
      setSubCategoryId(booking.subCategory?.id || "");
      setChildCategoryId(booking.childCategory?.id || "");
      setDealerId(booking.dealer?.id || "");
      setInvoiceDate(booking?.invoiceDate);
      setDiscountType(booking?.discountType);
      setAdvanceAmount(booking?.advanceAmount);
      setCommissionId(booking.commission?.id || "");

      if (booking?.discount) setDiscount(Number(booking?.discount));
      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(booking?.bookingPerson),
        );
        setEmployee(matchedEmployee || null);
      }

      const detailBookingList = await Promise.all(
        (booking?.feed_bookings || []).map(async (s) => {
          const productId = s?.product?.id || "";
          const ps = new ProductService();
          const pd = await ps.getProductDetailsById(productId);

          const productDefaultStock =
            products.find((it) => it.value === productId)?.stock || 0;

          const noOfBag = parseInt(productDefaultStock / pd.sizeOrWeight);
          const sizeOrWeight = parseInt(pd.sizeOrWeight);

          return {
            ...s,
            productId,
            unitId: s?.unit?.id || "",
            unitName: s?.unit?.name || "",
            tradePrice: s?.bookingPrice || 0,
            salePrice: s?.bookingPrice || 0,
            bookingKGQty: s?.bookingQty || 0,
            stock: productDefaultStock,
            noOfBag,
            qty: s?.bagQty,
            sizeOrWeight,
          };
        }),
      );

      setOrderList(detailBookingList || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load booking!",
      );
    }
  };

  const handleSaveAsFeedDraft = async () => {
    const overrideByValue = pOverRideBy
      ? `${employeeCheck ? `${employeeCheck.label}` : ""}`
      : "No";

    const payload = {
      companyId: 8,
      bookingId,
      saleCategoryId,
      subCategoryId,
      childCategoryId,
      dealerId,
      salesPointId: sector?.value,
      saleType,
      salesPerson: String(employee?.value || ""),
      commissionId,
      transportType,
      loadBy,
      transportBy,
      outTransportInfo: { driverName, driverPhone, driverPlace },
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
      othersCost: { othersName, othersMoney },
      depotCost,
      billingAddress,
      deliveryAddress,
      note,
      feed_draft_details: orderList
        .filter((it) => it?.productId)
        .map((it) => ({
          productId: it.productId,
          productName: it.productName,
          tradePrice: it.tradePrice || null,
          salePrice: it.salePrice || null,
          qty: it.bookingKGQty || null,
          unitId: it.unitId || null,
          unitBatchNo: it.unitBatchNo || null,
        })),
    };

    setLoading(true);
    try {
      await new FeedOrderService().saveAsFeedDraft(payload);
      toast.success("Feed Draft saved successfully!");
      navigate("/feed-drafts");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
    }
    setLoading(false);
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    const hasEmpty = orderList.some((it) => !it.qty || parseFloat(it.qty) <= 0);
    if (hasEmpty)
      return toast.error("Please set Quantity (Qty) for all items!");

    // const invalid = orderList.some((it) => {
    //   const stock = parseFloat(it.stock || 0);
    //   const qtyBags = parseFloat(it.qty || 0);
    //   const salePrice = parseFloat(it.salePrice || 0);
    //   const tradePrice = parseFloat(it.tradePrice || 0);
    //   if (qtyBags > (it.noOfBag || 0)) {
    //     toast.error("Quantity exceeds available stock!");
    //     return true;
    //   }
    //   if (salePrice < tradePrice && (!pOverRideBy || !employeeCheck)) {
    //     toast.error("Sale Price cannot be less than Trade Price!");
    //     return true;
    //   }
    //   return false;
    // });
    // if (invalid) return;

    const invalid = orderList.some((it, index) => {
      const rowNo = index + 1;

      const qtyBags = parseFloat(it.qty || 0);
      const kgQty = parseFloat(it.bookingKGQty || 0);
      const salePrice = parseFloat(it.salePrice || 0);
      const tradePrice = parseFloat(it.tradePrice || 0);

      if (!it.productId) {
        toast.error(`Row ${rowNo}: Please select product!`);
        return true;
      }

      if (!qtyBags || qtyBags <= 0) {
        toast.error(
          `Row ${rowNo}: Bag Qty is required and must be greater than 0!`,
        );
        return true;
      }

      if (!kgQty || kgQty <= 0) {
        toast.error(
          `Row ${rowNo}: KG Qty is required and must be greater than 0!`,
        );
        return true;
      }

      if (qtyBags > (it.noOfBag || 0)) {
        toast.error(`Row ${rowNo}: Quantity exceeds available stock!`);
        return true;
      }

      if (!salePrice || salePrice <= 0) {
        toast.error(`Row ${rowNo}: Sale Price is required!`);
        return true;
      }

      if (salePrice < tradePrice && (!pOverRideBy || !employeeCheck)) {
        toast.error(
          `Row ${rowNo}: Sale Price cannot be less than Trade Price!`,
        );
        return true;
      }

      return false;
    });
    if (invalid) return;

    const d1 = dayjs(invoiceDate);
    const d2 = dayjs(dueDate);
    if (d2.isBefore(d1))
      return toast.error("Due Date cannot be earlier than Invoice Date!");

    if (
      transportBy === "Company" &&
      (!transportCost || transportCost === "0")
    ) {
      return toast.error(
        "TransportCost is required when TransportBy is Company!",
      );
    }

    setLoading(true);
    try {
      if (!sector) throw new Error("Please select sector!");

      const overrideByValue = pOverRideBy
        ? `${employeeCheck ? `${employeeCheck.label}` : ""}`
        : "No";

      const outTransportInfo = {};
      if (driverName && driverPhone && driverPlace) {
        outTransportInfo.driverName = driverName;
        outTransportInfo.driverPhone = driverPhone;
        outTransportInfo.driverPlace = driverPlace;
      }

      const othersCost = {};
      if (othersName && othersMoney) {
        othersCost.othersName = othersName;
        othersCost.othersMoney = othersMoney;
      }

      const payload = {
        companyId: 8,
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
        feed_details: orderList
          ?.filter((it) => it?.qty && it.salePrice)
          ?.map((it) => ({
            productId: it?.productId || "",
            unitId: it?.unitId || "",
            tradePrice: it?.tradePrice || 0,
            salePrice: it?.salePrice || 0,
            qty: Number(it?.bookingKGQty || 0),
            unitBatchNo: it?.unitBatchNo || "",
            pcsQty: null,
          })),
      };

      await new FeedOrderService().create(payload);
      if (feedDraftId) await new FeedDraftService().delete(feedDraftId);

      setSuccess("Fertilizer Order created!");
      navigate("/fz-orders");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
    }
    setLoading(false);
  };

  const value = {
    // state
    // companies,
    // setCompanies,
    // companyId,
    // setCompanyId,
    salescategories,
    commissions,
    dealers,
    sectors,
    sectorData,
    products,
    feeddrafts,
    setFeedDrafts,
    feedDraft,
    setFeedDraft,
    feedBookings,
    setFeedBookings,
    feedBooking,
    setFeedBooking,
    childcategories,
    childCategoryId,
    setChildCategoryId,
    subcategories,
    subCategoryId,
    setSubCategoryId,
    labInfos,
    employees,
    employee,
    setEmployee,
    employeeCheck,
    setEmployeeCheck,
    success,
    setSuccess,
    error,
    setError,
    loading,
    supLoading,
    setSupLoading,
    bookingId,
    setBookingId,
    saleCategoryId,
    setSaleCategoryId,
    dealerId,
    setDealerId,
    salesPointId,
    setSalesPointId,
    feedDraftId,
    setFeedDraftId,
    saleType,
    setSaleType,
    commissionId,
    setCommissionId,
    transportType,
    setTransportType,
    loadBy,
    setLoadBy,
    isLabourBill,
    setIsLabourBill,
    transportBy,
    setTransportBy,
    outTransportInfo,
    setOutTransportInfo,
    dueAmount,
    setDueAmount,
    totalAmount,
    setTotalAmount,
    discount,
    setDiscount,
    discountType,
    setDiscountType,
    fDiscount,
    setFDiscount,
    vat,
    setVat,
    invoiceDate,
    setInvoiceDate,
    dueDate,
    setDueDate,
    note,
    setNote,
    pOverRideBy,
    setPOverRideBy,
    transportCost,
    setTransportCost,
    othersCost,
    setOthersCost,
    depotCost,
    setDepotCost,
    billingAddress,
    setBillingAddress,
    deliveryAddress,
    setDeliveryAddress,
    status,
    setStatus,
    driverName,
    setDriverName,
    driverPhone,
    setDriverPhone,
    driverPlace,
    setDriverPlace,
    othersName,
    setOthersName,
    othersMoney,
    setOthersMoney,
    showOthersName,
    setShowOthersName,
    sameAsAddress,
    setSameAsAddress,
    advanceAmount,
    setAdvanceAmount,
    subTotal,
    sector,
    setSector,
    isDarkMode,
    dealerBalance,
    setDealerBalance,
    commissionData,
    orderList,
    setOrderList,
    units,
    isModalOpen,
    openModal,
    closeModal,

    // handlers
    handleDealerChange,
    handleCheckboxChange,
    addNewField,
    removeField,
    handleFieldChange,
    handleFeedDraftSelect,
    handleFeedBookingSelect,
    handleSaveAsFeedDraft,
    handleCreate,
  };

  return (
    <FertilizerOrderContext.Provider value={value}>
      {typeof children === "function" ? children(value) : children}
    </FertilizerOrderContext.Provider>
  );
};
