import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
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
import LbOrderService from "@/services/LbOrderService";
import FeedCommissionService from "@/services/FeedCommissionService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
// import LabourInfoService from "@/services/LabourInfoService";
import UnitService from "@/services/UnitService";

import { useNavigate } from "react-router-dom";
import { calculateTotalAmount } from "@/util/calculateFeedCommissionPrice";

const LiveBirdOrderContext = createContext(null);
export const useFeedOrder = () => useContext(LiveBirdOrderContext);

export const LiveBirdOrderProvider = ({ children }) => {
  // ======= State =======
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
  const [saleCategory, setSaleCategory] = useState("");
  // const [labInfos, setLabInfos] = useState([]);

  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [employeeCheck, setEmployeeCheck] = useState(null);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [feedDraftId, setFeedDraftId] = useState("");
  const [saleType, setSaleType] = useState("");
  const [salesPerson, setSalesPerson] = useState("");
  const [commissionId, setCommissionId] = useState("");
  const [transportType, setTransportType] = useState("");
  // const [loadBy, setLoadBy] = useState("");
  // const [isLabourBill, setIsLabourBill] = useState(false);
  const [transportBy, setTransportBy] = useState("");
  const [outTransportInfo, setOutTransportInfo] = useState("");
  const [dueAmount, setDueAmount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState("Discount");
  const [fDiscount, setFDiscount] = useState(0);
  const [vat, setVat] = useState(0);
  // const [invoiceDate, setInvoiceDate] = useState("");
  // const [dueDate, setDueDate] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [dueDate, setDueDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState(false);
  // KG sale mode: default checked/true
  // true  => Total = Bird (kg) * S Price
  // false => qty becomes 0 and Total = Bird (pcs) * S Price
  const [isKgSalable, setIsKgSalable] = useState(true);
  const [transportCost, setTransportCost] = useState(0);
  const [othersCost, setOthersCost] = useState(0);
  const [depotCost, setDepotCost] = useState(0);
  const [billingAddress, setBillingAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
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
  const [units, setUnits] = useState([]); // Unit dropdown options

  const [orderList, setOrderList] = useState([
    {
      categoryId: "",
      subCategoryId: "",
      childCategoryId: "",
      productId: "",
      stock: "",
      // NEW
      pcsStock: "",
      unitId: "",
      tradePrice: "",
      salePrice: "",
      qty: "",
      pcsQty: "", // Live Bird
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

  // ======= Category flags (FORCE Live Bird only) =======
  // CHANGED: lock to Live Bird only
  // Live Bird and Cull Bird use same order UI
  const isLiveBird = true;
  const isWastage = false;

  // ======= Effects =======

  // Dealer list (ALWAYS Live Bird dealers)
  // useEffect(() => {
  //   (async () => {
  //     try {
  //       const ds = new DealerService();
  //       const dealData = await ds.getLiveBirdDealList(); // CHANGED
  //       const opts =
  //         dealData?.map((del) => ({
  //           label: `${del?.tradeName} (${del?.dealerCode})`,
  //           value: del?.id,
  //           address: del?.address,
  //         })) || [];
  //       setDealers(opts);

  //       if (
  //         dealerId &&
  //         !opts.some((d) => String(d.value) === String(dealerId))
  //       ) {
  //         setDealerId("");
  //         setBillingAddress("");
  //         setDeliveryAddress("");
  //         setDealerBalance("");
  //       }
  //     } catch (err) {
  //       console.log(err);
  //     }
  //   })();
  // }, []);

  //
  useEffect(() => {
    const loadDealersByCategory = async () => {
      try {
        if (!saleCategoryId) {
          setDealers([]);
          return;
        }

        const dealData = await new DealerService().getLiveBirdDealList(
          saleCategoryId,
        );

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
        console.log("Dealer load error:", err);
        setDealers([]);
      }
    };

    loadDealersByCategory();
  }, [saleCategoryId]);
  //

  // Dealer commission preview
  useEffect(() => {
    const fetchCommission = async () => {
      const data = await new FeedCommissionService().getDealerCommissionsAmount(
        dealerId,
      );
      setCommissionData(data);
    };
    if (dealerId) fetchCommission();
  }, [dealerId]);

  // totals calc

  // useEffect(() => {
  //   let localSubTotal = orderList.reduce(
  //     (acc, curr) =>
  //       acc + parseFloat(curr?.qty || 0) * parseFloat(curr?.salePrice || 0),
  //     0,
  //   );
  //   setSubTotal(Math.round(localSubTotal));

  //   let subTotalAmount = isNaN(localSubTotal) ? 0 : localSubTotal;

  //   if (discountType === "Discount" && !isNaN(discount)) {
  //     subTotalAmount -= subTotalAmount * (parseFloat(discount || 0) / 100);
  //   } else if (discountType === "Flat Discount" && !isNaN(discount)) {
  //     subTotalAmount -= parseFloat(discount || 0);
  //   }

  //   subTotalAmount -= Number(fDiscount || 0);

  //   const vatAmount = subTotalAmount * (Number(vat || 0) / 100) || 0;
  //   subTotalAmount += vatAmount;

  //   subTotalAmount += Number(transportCost || 0);
  //   subTotalAmount += Number(othersMoney || 0);

  //   const total = Math.round(subTotalAmount - Number(advanceAmount || 0));
  //   setTotalAmount(total);
  // }, [
  //   orderList,
  //   discount,
  //   discountType,
  //   fDiscount,
  //   vat,
  //   transportCost,
  //   othersMoney,
  //   advanceAmount,
  // ]);

  // totals calc
  // isKgSalable=true  => qty * salePrice
  // isKgSalable=false => pcsQty * salePrice
  useEffect(() => {
    const localSubTotal = orderList.reduce((acc, curr) => {
      const salePrice = parseFloat(curr?.salePrice || 0);
      const saleQty = isKgSalable
        ? parseFloat(curr?.qty || 0)
        : parseFloat(curr?.pcsQty || 0);

      return acc + saleQty * salePrice;
    }, 0);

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

  //
  useEffect(() => {
    (async () => {
      try {
        if (!subCategoryId || !sector) {
          setProducts([]);
          return;
        }

        const productWithStock =
          await new ProductService().getLbProductsWithStock(
            parseInt(subCategoryId),
            sector?.value,
          );

        // let productOptions =
        //   productWithStock?.data?.map((item) => ({
        //     label: `${item.shortName} (${item.closingBalance})`,
        //     value: item?.id,
        //     stock: item.closingBalance,
        //   })) || [];

        let productOptions =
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

        const selectedProductIds = orderList
          .map((item) => item.productId)
          .filter(Boolean);

        const notInOptions = selectedProductIds.filter(
          (id) => !productOptions.some((opt) => opt.value === id),
        );

        if (notInOptions.length) {
          const productService = new ProductService();
          const adds = await Promise.all(
            notInOptions.map(async (id) => {
              const p = await productService.getProductDetailsById(id);
              // return {
              //   label: `${p.shortName} (${p.closingBalance || 0})`,
              //   value: p.id,
              //   stock: p.closingBalance || 0,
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
  }, [subCategoryId, sector, orderList]);

  useEffect(() => {
    (async () => {
      try {
        const cateData = await new CategoryService().getCateList();
        // const secData = await new SectorService().getSalesPointFilterList();
        const secData = await new SectorService().getFarmFilterList();
        const empData = await new EmployeeService().getSalesEmpList();
        const subData = await new SubCategoryService().getAll();
        const chiData = await new ChildCategoryService().getAll();
        const fDraftData = await new FeedDraftService().getAll();
        const fBookData = await new FeedBookingService().getFeedBookList();
        const cmData = await new FeedCommissionService().getCommissionList();
        const unitData = await new UnitService().getAll();

        setSectorData(secData);

        // const liveOnly = (cateData || []).filter((cat) =>
        //   /live\s*bird/i.test(cat?.name || ""),
        // );
        // const toOptions = (arr) =>
        //   arr.map((cat) => ({ label: cat?.name, value: cat?.id }));
        // if (liveOnly.length) {
        //   setSalesCategories(toOptions(liveOnly));
        //   setSaleCategoryId(String(liveOnly[0].id));
        // } else {
        //   setSalesCategories(toOptions(cateData || []));
        //   if ((cateData || []).length) {
        //     setSaleCategoryId(String(cateData[0].id));
        //   }
        // }

        // Only show Live Bird and Cull Bird category
        const liveAndCullBird = (cateData || []).filter((cat) =>
          [2, 3].includes(Number(cat?.id)),
        );

        const toOptions = (arr) =>
          arr.map((cat) => ({
            label: cat?.name,
            value: String(cat?.id),
          }));

        setSalesCategories(toOptions(liveAndCullBird));

        // Default selected Live Bird = 2
        if (liveAndCullBird.some((cat) => Number(cat?.id) === 2)) {
          setSaleCategoryId("2");
        } else if (liveAndCullBird.length) {
          setSaleCategoryId(String(liveAndCullBird[0].id));
        }

        setSectors(
          secData?.map((sec) => ({
            //  label: sectorLabel(sec),
            label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
            companyId: sec?.companyId, // add this
            value: sec?.id,
          })),
        );

        const filteredEmp = empData?.filter(
          (emp) => emp?.departmentName === "Sales & Marketing",
        );
        setEmployees(
          filteredEmp?.map((emp) => ({
            label: `${emp?.employeeName}`,
            value: emp?.employeeId,
          })),
        );

        setSubCategories(
          subData?.map((sub) => ({
            label: sub?.subCategoryName,
            value: sub?.id,
            cateId: sub?.category?.id,
          })),
        );
        setChildCategories(
          chiData?.map((chi) => ({
            label: chi?.childCategoryName,
            value: chi?.id,
            subCateId: chi?.subCategory?.id,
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

  // LabInfos when salesPointId changes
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
  //       const lbs = filtered?.map((lab) => ({
  //         label: ` ${lab?.labourName}-${lab?.name}`,
  //         value: lab?.id,
  //       }));
  //       setLabInfos(lbs || []);
  //       if (filtered && filtered.length > 0) setLoadBy(filtered[0].id);
  //       else setLoadBy("");
  //     } catch (e) {
  //       console.error("Error fetching labour info:", e);
  //     }
  //   })();
  // }, [salesPointId]);

  // useEffect(() => {
  //   if (loadBy) setIsLabourBill(true);
  // }, [loadBy]);

  useEffect(() => {
    setSubCategoryId("");
    setChildCategoryId("");
  }, [saleCategoryId]);
  useEffect(() => setChildCategoryId(""), [subCategoryId]);

  // ======= companyId =======
  const getSelectedCompanyId = () => {
    if (sector?.companyId) return Number(sector.companyId);

    const matchedSector = sectorData?.find(
      (sec) => String(sec.id) === String(sector?.value),
    );

    return matchedSector?.companyId ? Number(matchedSector.companyId) : null;
  };

  // ======= Handlers =======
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
      const response = await new DealerService().getDealerBalance(id);
      setDealerBalance(response?.balance || "0.00");
      return response?.balance;
    } catch (e) {
      toast.error("Failed to fetch dealer balance.");
      setDealerBalance("0.00");
      return null;
    }
  };

  const handleCheckboxChange = (e) => {
    const isChecked = e.target.checked;
    setSameAsAddress(isChecked);
    if (isChecked) setDeliveryAddress(billingAddress);
    else setDeliveryAddress("");
  };

  // KG Salable checkbox handler
  const handleKgSalableChange = (checked) => {
    const nextValue = Boolean(checked);
    setIsKgSalable(nextValue);

    // When KG sale is OFF, KG quantity must always be 0.
    if (!nextValue) {
      setOrderList((prev) =>
        prev.map((item) => ({
          ...item,
          qty: 0,
          bookingKGQty: 0,
          qtyError: false,
          isBirdWeightEditable: false,
        })),
      );
    }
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
        // qty: "",
        qty: isKgSalable ? "" : 0,
        pcsQty: "",
        // NEW
        stock: "",
        pcsStock: "",
        sizeOrWeight: "",
        bookingKGQty: "",
        unitId: "",
        unitBatchNo: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = orderList.filter((_, i) => i !== index);
    setDepotCost(0);
    setOrderList(newList);
  };

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };

    // Safety: KG field can never receive a value when KG sale is OFF.
    if (name === "qty" && !isKgSalable) {
      newList[index].qty = 0;
      newList[index].bookingKGQty = 0;
      newList[index].qtyError = false;
      setOrderList(newList);
      return;
    }

    // pcsQty just controlled
    if (name === "pcsQty" || name === "unitId") {
      setOrderList(newList);
      return;
    }

    if (name === "productId" && value) {
      if (!dealerId) return toast.error("Select dealer first!");
      const existsAt = orderList.findIndex((it) => it.productId == value);
      if (existsAt !== index && existsAt !== -1)
        return toast.error("Select different product!");

      try {
        newList[index].categoryId = Number(saleCategoryId);
        newList[index].subCategoryId = Number(subCategoryId);
        newList[index].childCategoryId = Number(childCategoryId);

        const feedOrderService = new LbOrderService();
        const productService = new ProductService();

        const productCommission = commissionData.find(
          (c) => c.productId == parseInt(value),
        );

        const currentPrice =
          parseFloat(await feedOrderService.getFeedProductDailyPrice(value)) ||
          0;

        const data = await productService.getProductDetailsById(value);
        const productDetails = await productService.getProductById(value);

        const productDefaultStock = parseFloat(
          products.find((it) => it.value === value)?.stock || 0,
        );

        // NEW
        const productDefaultPcsStock = parseFloat(
          products.find((it) => it.value === value)?.pcsStock || 0,
        );

        newList[index].unitId = productDetails.unitId || "";
        newList[index].unitName = productDetails.unitName || "";
        newList[index].stock = productDefaultStock;

        // NEW
        newList[index].pcsStock = productDefaultPcsStock;

        const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
        const noOfBag = Math.floor(productDefaultStock / sizeOrWeight);
        newList[index].noOfBag = noOfBag;
        newList[index].sizeOrWeight = sizeOrWeight;
        newList[index].basePrice = parseFloat(data.basePrice) || 0;
        newList[index].currentPrice = parseFloat(currentPrice) || 0;

        // CHANGED: depot cost only for feed (not used here)
        setDepotCost(0);

        const commissionAmount = productCommission
          ? parseFloat(
              calculateTotalAmount(productCommission, data.basePrice),
            ) || 0
          : null;

        const baseUnitPrice =
          commissionAmount !== null ? commissionAmount : currentPrice;

        newList[index].tradePrice = baseUnitPrice;
        newList[index].salePrice = baseUnitPrice;
      } catch (err) {
        console.error(err);
        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "qty") {
      const qty = parseFloat(value) || 0;

      // LiveBird: qty is KG; validate vs stock (kg)
      const stockKg = parseFloat(newList[index].stock || 0);
      newList[index].qtyError = qty > stockKg;
      newList[index].bookingKGQty = qty; // keep in sync
      setDepotCost(0);
    }

    if (name === "salePrice") {
      const tradePrice = parseFloat(newList[index]?.tradePrice || 0);
      const salePrice = parseFloat(value) || 0;
      if (salePrice < tradePrice) {
        if (!pOverRideBy || !employeeCheck) {
          newList[index].salePriceError = true;
          newList[index].salePriceErrorMessage = "Insert a base price";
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

  const clearOtherSelections = (selectedType) => {
    if (selectedType !== "feedDraft") setFeedDraftId("");
    if (selectedType !== "feed booking") setBookingId("");
  };

  const handleFeedDraftSelect = async (e) => {
    const id = e.target.value;
    setFeedDraftId(id);
    setIsKgSalable(true);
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
      setDepotCost(0); // CHANGED: Live Bird only
      setBillingAddress(draft.billingAddress || "");
      setDeliveryAddress(draft.deliveryAddress || "");
      setCrBy(draft.crBy || "");
      setAppBy(draft.appBy || "");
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
          const productService = new ProductService();
          const productDetails =
            await productService.getProductDetailsById(productId);

          const productDefaultStock =
            products.find((it) => it.value === productId)?.stock || 0;

          const noOfBag = parseInt(
            productDefaultStock / productDetails.sizeOrWeight,
          );
          const sizeOrWeight = parseInt(productDetails.sizeOrWeight);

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
      companyId: getSelectedCompanyId(), // add this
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
      // loadBy,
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
      depotCost: 0, // CHANGED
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
          qty: it.qty || null,
          unitId: it.unitId || null,
          unitBatchNo: it.unitBatchNo || null,
        })),
    };

    setLoading(true);
    try {
      await new LbOrderService().saveAsFeedDraft(payload);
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

    const hasEmpty = orderList.some((it) =>
      // !it.qty || parseFloat(it.qty) <= 0);
      {
        if (isKgSalable) {
          return !it.qty || parseFloat(it.qty) <= 0;
        }

        return !it.pcsQty || parseFloat(it.pcsQty) <= 0;
      },
    );

    // if (hasEmpty)
    //   return toast.error("Please set Quantity (Qty) for all items!");

    if (hasEmpty) {
      return toast.error(
        isKgSalable
          ? "Please set Bird (kg) for all items!"
          : "Please set Bird (pcs) for all items!",
      );
    }

    const invalid = orderList.some((it) => {
      const stock = parseFloat(it.stock || 0);
      const qty = parseFloat(it.qty || 0);
      const salePrice = parseFloat(it.salePrice || 0);
      const tradePrice = parseFloat(it.tradePrice || 0);

      // if (qty > stock) {
      //   toast.error("Quantity exceeds available stock!");
      //   return true;
      // }

      // Stock KG validation only applies when selling by KG.
      if (isKgSalable && qty > stock) {
        toast.error("Quantity exceeds available stock!");
        return true;
      }

      if (salePrice < tradePrice && (!pOverRideBy || !employeeCheck)) {
        toast.error("Sale Price cannot be less than Trade Price!");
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
        companyId: getSelectedCompanyId(), // add this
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
        isKgSalable: Boolean(isKgSalable),
        transportCost,
        othersCost,
        depotCost: 0, // CHANGED
        billingAddress,
        deliveryAddress,
        note,
        //   feed_details: orderList
        //     ?.filter((it) => it?.qty && it.salePrice)
        //     ?.map((it) => ({
        //       productId: it?.productId || "",
        //       unitId: it?.unitId || "",
        //       tradePrice: it?.tradePrice || 0,
        //       salePrice: it?.salePrice || 0,
        //       // qty to DB: Live Bird => kg (qty)
        //       qty: Number(it?.qty || 0),
        //       unitBatchNo: it?.unitBatchNo || "",
        //       pcsQty:
        //         it?.pcsQty === "" || it?.pcsQty === undefined
        //           ? null
        //           : Number(it.pcsQty),
        //     })),
        // };
        feed_details: orderList
          ?.filter((it) => {
            if (!it?.productId || !it?.salePrice) return false;

            return isKgSalable
              ? Number(it?.qty || 0) > 0
              : Number(it?.pcsQty || 0) > 0;
          })
          ?.map((it) => ({
            productId: it?.productId || "",
            unitId: it?.unitId || "",
            tradePrice: Number(it?.tradePrice || 0),
            salePrice: Number(it?.salePrice || 0),

            // KG sale OFF => always save qty as 0
            qty: isKgSalable ? Number(it?.qty || 0) : 0,

            unitBatchNo: it?.unitBatchNo || "",
            pcsQty:
              it?.pcsQty === "" ||
              it?.pcsQty === undefined ||
              it?.pcsQty === null
                ? null
                : Number(it.pcsQty),
          })),
      };

      await new LbOrderService().create(payload);

      if (feedDraftId) {
        await new FeedDraftService().delete(feedDraftId);
      }

      setSuccess("LB Order created!");
      navigate("/lb-orders");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
    }
    setLoading(false);
  };

  const value = {
    // state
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
    saleCategory,
    setSaleCategory,
    // labInfos,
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
    valMsgs,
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
    salesPerson,
    setSalesPerson,
    commissionId,
    setCommissionId,
    transportType,
    setTransportType,
    // loadBy,
    // setLoadBy,
    // isLabourBill,
    // setIsLabourBill,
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
    isKgSalable,
    setIsKgSalable,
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
    crBy,
    setCrBy,
    appBy,
    setAppBy,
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
    isLiveBird,
    isWastage,

    // handlers
    handleDealerChange,
    handleCheckboxChange,
    handleKgSalableChange,
    addNewField,
    removeField,
    handleFieldChange,
    handleFeedDraftSelect,
    handleFeedBookingSelect,
    handleSaveAsFeedDraft,
    handleCreate,
  };

  return (
    <LiveBirdOrderContext.Provider value={value}>
      {typeof children === "function" ? children(value) : children}
    </LiveBirdOrderContext.Provider>
  );
};
