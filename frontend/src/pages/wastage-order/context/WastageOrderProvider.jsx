import React, { createContext, useContext, useEffect, useState } from "react";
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
import CompanyService from "@/services/CompanyService";
import { sectorLabel } from "@/services/SectorService";
import CategoryService from "@/services/CategoryService";
import ProductService from "@/services/ProductService";
import EmployeeService from "@/services/EmployeeService";
import FeedDraftService from "@/services/FeedDraftService";
import FeedBookingService from "@/services/FeedBookingService";
import LbOrderService from "@/services/LbOrderService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
// import LabourInfoService from "@/services/LabourInfoService";
import UnitService from "@/services/UnitService";

import { useNavigate } from "react-router-dom";

const WastageOrderContext = createContext(null);
export const useFeedOrder = () => useContext(WastageOrderContext);

export const WastageOrderProvider = ({ children }) => {
  // ======= State =======
  const [feedBookings, setFeedBookings] = useState([]);
  const [feeddrafts, setFeedDrafts] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sectorData, setSectorData] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyData, setCompanyData] = useState([]);
  const [products, setProducts] = useState([]);
  const [serviceProducts, setServiceProducts] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");
  // const [labInfos, setLabInfos] = useState([]);

  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [employeeCheck, setEmployeeCheck] = useState(null);

  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);

  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState("7");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [feedDraftId, setFeedDraftId] = useState("");
  const [saleType, setSaleType] = useState("");
  const isService = saleType === "Service";
  const [isKgSalable, setIsKgSalable] = useState(true);

  const [salesPerson, setSalesPerson] = useState("");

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
  const [invoiceDate, setInvoiceDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [dueDate, setDueDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState(false);
  const [transportCost, setTransportCost] = useState(0);
  const [othersCost, setOthersCost] = useState(0);
  const [depotCost, setDepotCost] = useState(0); // wastage => always 0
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
  const [sameAsAddress, setSameAsAddress] = useState(false);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [subTotal, setSubTotal] = useState(0);

  const [sector, setSector] = useState(null);
  const [company, setCompany] = useState(null);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [dealerBalance, setDealerBalance] = useState("");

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
      qty: "", // KG
      pcsQty: "",
      sizeOrWeight: "",
      bookingKGQty: "",
      unitBatchNo: "",
    },
  ]);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  // ======= Category flags (FORCE Wastage only) =======
  // CHANGED: lock to Wastage only
  const isWastage = true;
  const isLiveBird = false;
  // ======= Effects =======

  useEffect(() => {
    (async () => {
      try {
        const cateData = await new CategoryService().getCateList();
        const secData = await new SectorService().getSectorFilterList();
        const compData = await new CompanyService().getAll();
        const empData = await new EmployeeService().getSalesEmpList();
        const subData = await new SubCategoryService().getAll();
        const chiData = await new ChildCategoryService().getAll();
        const fDraftData = await new FeedDraftService().getAll();
        const fBookData = await new FeedBookingService().getFeedBookList();
        const unitData = await new UnitService().getAll();

        setSectorData(secData);
        // setSalesCategories(
        //   (cateData || []).map((c) => ({ label: c?.name, value: c?.id })),
        // );

        // Service = Others (8); all other sale types = Wastage (7).
        // Preserve both categories so SaleMeta can display the appropriate one.
        const supportedCategories = (cateData || []).filter((cat) =>
          ["wastage", "others"].includes(
            String(cat?.name || "")
              .trim()
              .toLowerCase(),
          ),
        );
        setSalesCategories(
          supportedCategories.map((cat) => ({
            label: cat.name,
            value: cat.id,
          })),
        );
        // ------------------------------------------------

        setSectors(
          (secData || []).map((s) => ({ label: sectorLabel(s), value: s?.id })),
        );

        const filteredEmp = empData?.filter(
          (emp) => emp?.departmentName === "Sales & Marketing",
        );
        setEmployees(
          (filteredEmp || []).map((emp) => ({
            label: `${emp?.employeeName}`,
            value: emp?.employeeId,
          })),
        );

        setSubCategories(
          (subData || []).map((sub) => ({
            label: sub?.subCategoryName,
            value: sub?.id,
            cateId: sub?.category?.id,
          })),
        );
        setChildCategories(
          (chiData || []).map((chi) => ({
            label: chi?.childCategoryName,
            value: chi?.id,
            subCateId: chi?.subCategory?.id,
          })),
        );

        setFeedDrafts(
          (fDraftData || []).map((fd) => ({
            label: fd?.feedId,
            value: fd?.id,
            secId: fd?.sector?.id,
          })),
        );
        setFeedBookings(
          (fBookData || []).map((fb) => ({
            label: `(${fb?.bookingId}-${fb?.invoiceDate}) (${fb?.dealer?.dealerCode}) ${fb?.dealer?.tradeName}-${fb?.dealer?.zoneName}`,
            value: fb?.id,
            secId: fb?.bookingPoint?.id,
          })),
        );

        setUnits(
          (unitData || []).map((u) => ({ label: u?.name, value: u?.id })),
        );

        setCompanies(
          (compData || []).map((co) => ({ label: co?.nameEn, value: co?.id })),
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

  // Dealer list — always Wastage
  // useEffect(() => {
  //   (async () => {
  //     try {
  //       const ds = new DealerService();
  //       const dealData = await ds.getWastageDealList();
  //       const opts =
  //         (dealData || []).map((del) => ({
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
  // }, [dealerId]);

  useEffect(() => {
    let active = true;

    const loadDealers = async () => {
      try {
        const dealerService = new DealerService();

        // Service = Hatching Dealers
        // Other Sale Types = Existing Wastage Dealers
        const dealData = isService
          ? await dealerService.getOthersDealList()
          : await dealerService.getWastageDealList();

        if (!active) return;

        const list = Array.isArray(dealData)
          ? dealData
          : Array.isArray(dealData?.data)
            ? dealData.data
            : [];

        const opts = list.map((del) => ({
          label: `${del?.tradeName} (${del?.dealerCode})`,
          value: del?.id,
          address: del?.address,
        }));

        setDealers(opts);

        // Clear invalid dealer when dealer list changes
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
        if (active) {
          console.error("Dealer loading failed:", err);
          setDealers([]);
          toast.error("Failed to load dealer list!");
        }
      }
    };

    loadDealers();

    return () => {
      active = false;
    };
  }, [isService, dealerId]);

  // Totals
  useEffect(() => {
    // const localSubTotal = orderList.reduce(
    //   (acc, curr) =>
    //     acc + parseFloat(curr?.qty || 0) * parseFloat(curr?.salePrice || 0),
    //   0,
    // );
    const localSubTotal = orderList.reduce((acc, curr) => {
      const quantity = isKgSalable
        ? Number(curr?.qty || 0)
        : Number(curr?.pcsQty || 0);

      const salePrice = Number(curr?.salePrice || 0);

      return acc + quantity * salePrice;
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
    isKgSalable,
  ]);

  // Products by childCategory + sector
  ///main
  // useEffect(() => {
  //   (async () => {
  //     try {
  //       if (!childCategoryId || !sector) return;

  //       const productWithStock =
  //         await new ProductService().getLbProductsWithStock(
  //           parseInt(childCategoryId),
  //           sector?.value,
  //         );

  //       let productOptions =
  //         (productWithStock?.data || []).map((item) => ({
  //           label: `${item.shortName} (${item.closingBalance})`,
  //           value: item?.id,
  //           stock: item.closingBalance,
  //         })) || [];

  //       const selectedProductIds = orderList
  //         .map((item) => item.productId)
  //         .filter(Boolean);
  //       const notInOptions = selectedProductIds.filter(
  //         (id) => !productOptions.some((opt) => opt.value === id),
  //       );

  //       if (notInOptions.length) {
  //         const productService = new ProductService();
  //         const adds = await Promise.all(
  //           notInOptions.map(async (id) => {
  //             const p = await productService.getProductDetailsById(id);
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
  ///main
  useEffect(() => {
    (async () => {
      try {
        if (isService || !subCategoryId || !sector) {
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
  }, [subCategoryId, sector, orderList, isService]);

  // Service: server filters by category -> subcategory -> child category.
  // No sector/sales point or stock dependency.
  useEffect(() => {
    if (!isService || !saleCategoryId || !subCategoryId || !childCategoryId) {
      setServiceProducts([]);
      return;
    }

    let active = true;
    setServiceProducts([]); // do not show stale results from previous category

    const loadServiceProducts = async () => {
      try {
        const result = await new ProductService().getServiceProducts(
          saleCategoryId,
          subCategoryId,
          childCategoryId,
        );
        const data = Array.isArray(result)
          ? result
          : Array.isArray(result?.data)
            ? result.data
            : Array.isArray(result?.data?.data)
              ? result.data.data
              : [];

        if (!active) return;
        setServiceProducts(
          data
            .filter((p) => p?.id != null)
            .map((p) => ({
              value: p.id,
              label:
                p.shortName || p.productName || p.name || `Product ${p.id}`,
              unitId: p.unitId ?? p.unit?.id ?? "",
              salePrice: p.salePrice ?? p.price ?? "",
            })),
        );
      } catch (err) {
        if (!active) return;
        setServiceProducts([]);
        console.error("Service product loading failed:", err);
        toast.error(
          err?.response?.data?.message ||
            err.message ||
            "Failed to load service products",
        );
      }
    };

    loadServiceProducts();
    return () => {
      active = false;
    };
  }, [isService, saleCategoryId, subCategoryId, childCategoryId]);

  // Switch category automatically; existing category-change effect resets dependent dropdowns.
  useEffect(() => {
    const category = isService ? "8" : "7";
    setSaleCategoryId((current) =>
      String(current) === category ? current : category,
    );
  }, [isService]);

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

  useEffect(() => {
    if (sameAsAddress) setDeliveryAddress(billingAddress);
  }, [billingAddress, sameAsAddress]);

  const addNewField = () => {
    setOrderList((p) => [
      ...p,
      {
        categoryId: isService ? "8" : "7",
        subCategoryId: String(subCategoryId || ""),
        childCategoryId: String(childCategoryId || ""),
        productId: "",
        tradePrice: "",
        salePrice: "",
        qty: "",
        pcsQty: "",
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
    if (isService) {
      // No stock or trade-price lookup in Service mode.
      setOrderList((prev) =>
        prev.map((item, i) =>
          i === index
            ? {
                ...item,
                [name]: value,
                categoryId: "8",
                subCategoryId: String(subCategoryId || ""),
                childCategoryId: String(childCategoryId || ""),
                qtyError: false,
                salePriceError: false,
                salePriceErrorMessage: "",
                bookingKGQty: name === "qty" ? value : item.bookingKGQty,
              }
            : item,
        ),
      );
      return;
    }
    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };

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
        newList[index].categoryId = "7";
        newList[index].subCategoryId = String(subCategoryId || "");
        newList[index].childCategoryId = String(childCategoryId || "");

        const feedOrderService = new LbOrderService();
        const productService = new ProductService();

        const currentPrice =
          parseFloat(await feedOrderService.getFeedProductDailyPrice(value)) ||
          0;
        const data = await productService.getProductDetailsById(value);
        const productDetails = await productService.getProductById(value);

        const productDefaultStock = parseFloat(
          products.find((it) => it.value === value)?.stock || 0,
        );

        newList[index].unitId = productDetails.unitId || "";
        newList[index].unitName = productDetails.unitName || "";
        newList[index].stock = productDefaultStock;

        const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
        newList[index].sizeOrWeight = sizeOrWeight;
        newList[index].basePrice = parseFloat(data.basePrice) || 0;
        newList[index].currentPrice = parseFloat(currentPrice) || 0;

        // Wastage: no depot, no commission
        newList[index].tradePrice = currentPrice;
        newList[index].salePrice = currentPrice;
        setDepotCost(0);
      } catch (err) {
        console.error(err);
        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "qty") {
      const qty = parseFloat(value) || 0;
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
          newList[index].salePriceErrorMessage =
            "Sale price can't be less than base.";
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
    clearOtherSelections("feedDraft");
    try {
      const draft = await new FeedDraftService().getFeedDraftById(id);

      setBookingId(draft.booking?.id || "");
      setSaleCategoryId("7");
      setSubCategoryId(draft.subCategory?.id || "");
      setChildCategoryId(draft.childCategory?.id || "");
      setDealerId(draft.dealer?.id || "");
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
      // Labour state was removed from this provider; do not call setLoadBy.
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

      setTransportCost(draft.transportCost || "");
      setDepotCost(0);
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

      setSaleCategoryId("7");
      setSubCategoryId(booking.subCategory?.id || "");
      setChildCategoryId(booking.childCategory?.id || "");
      setDealerId(booking.dealer?.id || "");
      setInvoiceDate(booking?.invoiceDate);
      setDiscountType(booking?.discountType);
      setAdvanceAmount(booking?.advanceAmount);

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

          const sizeOrWeight = parseFloat(productDetails.sizeOrWeight) || 1;

          return {
            ...s,
            productId,
            unitId: s?.unit?.id || "",
            unitName: s?.unit?.name || "",
            tradePrice: s?.bookingPrice || 0,
            salePrice: s?.bookingPrice || 0,
            bookingKGQty: s?.bookingQty || 0,
            stock: productDefaultStock,
            qty: s?.bookingQty || 0, // KG for wastage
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
      bookingId,
      saleCategoryId: "7",
      subCategoryId,
      childCategoryId,
      dealerId,
      salesPointId: sector?.value,
      saleType,
      salesPerson: String(employee?.value || ""),
      transportType,
      //loadBy,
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
      depotCost: 0,
      billingAddress,
      deliveryAddress,
      note,
      isKgSalable,
      feed_draft_details: orderList
        .filter((it) => it?.productId)
        .map((it) => ({
          productId: it.productId,
          productName: it.productName,
          tradePrice: it.tradePrice || null,
          salePrice: it.salePrice || null,
          qty: it.qty || null, // KG
          unitId: it.unitId || null,
          unitBatchNo: it.unitBatchNo || null,
          pcsQty: it.pcsQty === "" ? null : Number(it.pcsQty),
        })),
    };

    setLoading(true);
    try {
      await new LbOrderService().saveAsFeedDraft(payload);
      toast.success("Wastage Draft saved successfully!");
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

    if (!saleType) return toast.error("Please select Sale Type first!");
    if (
      isService &&
      (String(saleCategoryId) !== "8" || !subCategoryId || !childCategoryId)
    ) {
      return toast.error("Select Others > SubCategory > ChildCategory first!");
    }
    if (isService && !orderList.some((it) => it.productId)) {
      return toast.error("Please add at least one service product!");
    }
    if (
      isService &&
      orderList.some(
        (it) => !it.productId || !it.unitId || !(Number(it.salePrice) > 0),
      )
    ) {
      return toast.error("Service items require Product, Unit and Sale Price!");
    }
    // const hasEmpty = orderList.some((it) => !it.qty || parseFloat(it.qty) <= 0);
    // if (hasEmpty)
    //   return toast.error("Please set Quantity (Qty in Kg) for all items!");

    const hasEmpty = orderList.some((it) => {
      const quantity = isKgSalable
        ? Number(it.qty || 0)
        : Number(it.pcsQty || 0);

      return quantity <= 0;
    });

    if (hasEmpty) {
      return toast.error(
        isKgSalable
          ? "Please set KG Quantity for all items!"
          : "Please set PCS Quantity for all items!",
      );
    }

    const invalid = orderList.some((it) => {
      const stock = parseFloat(it.stock || 0);
      const qty = parseFloat(it.qty || 0);
      const salePrice = parseFloat(it.salePrice || 0);
      const tradePrice = parseFloat(it.tradePrice || 0);

      // if (!isService && qty > stock) {
      //   toast.error("Quantity exceeds available stock!");
      //   return true;
      // }
      if (!isService && isKgSalable && qty > stock) {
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
        companyId,
        bookingId: isService ? null : bookingId,
        saleCategoryId: isService ? "8" : "7",
        subCategoryId,
        childCategoryId,
        dealerId,
        salesPointId: sector?.value,
        saleType,
        isKgSalable,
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
        othersCost,
        depotCost: 0,
        billingAddress,
        deliveryAddress,
        note,
        feed_details: orderList
          ?.filter((it) => it?.qty && it.salePrice)
          ?.map((it) => ({
            productId: it?.productId || "",
            unitId: it?.unitId || "",
            tradePrice: isService ? 0 : it?.tradePrice || 0,
            salePrice: it?.salePrice || 0,
            qty: Number(it?.qty || 0), // KG
            unitBatchNo: it?.unitBatchNo || "",
            pcsQty:
              it?.pcsQty === "" || it?.pcsQty === undefined
                ? null
                : Number(it.pcsQty),
            ...(isService ? { remarks: it?.remarks || "" } : {}),
          })),
      };

      await new LbOrderService().create(payload);

      if (!isService && feedDraftId) {
        await new FeedDraftService().delete(feedDraftId);
      }

      setSuccess(
        isService ? "Service Order created!" : "Wastage Order created!",
      );
      navigate("/ws-orders");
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
    dealers,
    sectors,
    sectorData,
    products,
    serviceProducts,
    feeddrafts,
    setFeedDrafts,
    feedBookings,
    setFeedBookings,
    childcategories,
    childCategoryId,
    setChildCategoryId,
    subcategories,
    subCategoryId,
    setSubCategoryId,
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
    orderList,
    setOrderList,
    units,
    isLiveBird,
    isWastage,
    companies,
    companyData,
    company,
    setCompany,
    companyId,
    setCompanyId,
    isService,
    isKgSalable,
    setIsKgSalable,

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
    <WastageOrderContext.Provider value={value}>
      {typeof children === "function" ? children(value) : children}
    </WastageOrderContext.Provider>
  );
};
