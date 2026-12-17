import React, { useEffect, useMemo, useState } from "react";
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

import { convertAmountIntoWords } from "@/helpers/convertAmountIntoWords";
import Card from "@/components/ui/Card";
import { ChevronLeftIcon, ChevronDownIcon } from "@heroicons/react/24/solid";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import permissions from "@/constant/permissions";
import Renderer from "@/components/ui/authorization/Renderer";
import Loading from "../../components/Loading";
import LiveBirdUpdateWeightScaleTable from "./LiveBirdUpdateWeightScaleTable";
import { getErrorMessage } from "@/lib/errorEnvelope";

const LiveBirdUpdate = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { id } = useParams();

  // option stores
  const [feedBookings, setFeedBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sectorData, setSectorData] = useState([]);
  const [products, setProducts] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);
  const [labInfos, setLabInfos] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");

  // salesPerson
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
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [saleType, setSaleType] = useState("");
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
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [pOverRideBy, setPOverRideBy] = useState(false);

  // KG sale mode
  // true  => Total = Bird (kg) * S Price
  // false => qty = 0 and Total = Bird (pcs) * S Price
  const [isKgSalable, setIsKgSalable] = useState(true);

  const [transportCost, setTransportCost] = useState(0);
  const [depotCost, setDepotCost] = useState(0);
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
      // NEW
      pcsStock: "",
      unitId: "",
      tradePrice: "",
      salePrice: "",
      qty: "",
      pcsQty: "",
      sizeOrWeight: "",
      unitBatchNo: "",
    },
  ]);

  // === Only Live Bird ===
  const isLiveBird = true;

  const GRID_LB = { gridTemplateColumns: "repeat(13, minmax(0,1fr))" };

  // totals
  // useEffect(() => {
  //   const rowTotal = (it) =>
  //     parseFloat(it?.salePrice || 0) * parseFloat(it?.qty || 0) || 0;

  //   const localSubTotal = orderList.reduce((a, c) => a + rowTotal(c), 0);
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

  // totals
  // isKgSalable=true  => qty * salePrice
  // isKgSalable=false => pcsQty * salePrice
  useEffect(() => {
    const rowTotal = (it) => {
      const salePrice = parseFloat(it?.salePrice || 0);
      const saleQty = isKgSalable
        ? parseFloat(it?.qty || 0)
        : parseFloat(it?.pcsQty || 0);

      return salePrice * saleQty || 0;
    };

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

  // products (childCategory + sector)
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

  //       // keep selected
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
        if (!subCategoryId || !sector) return;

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
  }, [subCategoryId, sector, orderList]);

  async function getSupplements() {
    try {
      const cateData = await new CategoryService().getCateList();
      // const secData = await new SectorService().getSalesPointFilterList();
      const secData = await new SectorService().getFarmFilterList();
      const empData = await new EmployeeService().getSalesEmpList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      const fBookData = await new FeedBookingService().getFeedBookList();

      setSectorData(secData);

      // Only Live Bird and Cull Bird category
      const liveAndCullBird =
        (cateData || []).filter((cat) => [2, 3].includes(Number(cat?.id))) ||
        [];

      setSalesCategories(
        liveAndCullBird.map((cat) => ({
          label: cat?.name,
          value: String(cat?.id),
        })),
      );
      // Only Live Bird dealers
      const liveDealsRaw = await new DealerService().getLiveBirdDealList();
      const mapDeal = (del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
        address: del?.address,
      });
      setDealers(liveDealsRaw?.map(mapDeal) || []);

      setSectors(
        secData?.map((sec) => ({
          // label: sectorLabel(sec),
          label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
          value: sec?.id,
          companyId: sec?.companyId, // add
        })) || [],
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
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // lab infos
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

  //companyId
  const getSelectedCompanyId = () => {
    if (sector?.companyId) return Number(sector.companyId);

    const matchedSector = sectorData?.find(
      (sec) => String(sec.id) === String(sector?.value || salesPointId),
    );

    return matchedSector?.companyId ? Number(matchedSector.companyId) : null;
  };

  async function handleUpdate(e) {
    e.preventDefault();

    const hasEmpty = orderList.some((it) => {
      if (isKgSalable) {
        return !it.qty || parseFloat(it.qty) <= 0;
      }

      return !it.pcsQty || parseFloat(it.pcsQty) <= 0;
    });

    if (hasEmpty) {
      return toast.error(
        isKgSalable
          ? "Please set Bird (kg) for all items!"
          : "Please set Bird (pcs) for all items!",
      );
    }

    const invalid = orderList.some((it) => {
      const stock = parseFloat(it.stock || 0);
      const qtyKg = parseFloat(it.qty || 0);
      const salePrice = parseFloat(it.salePrice || 0);
      const tradePrice = parseFloat(it.tradePrice || 0);

      // if (qtyKg > stock) {
      //   toast.error("Quantity exceeds available stock!");
      //   return true;
      // }

      // KG stock validation only applies when selling by KG.
      if (isKgSalable && qtyKg > stock) {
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

      const othersCost = {};
      if (othersName && othersMoney) {
        othersCost.othersName = othersName;
        othersCost.othersMoney = othersMoney;
      }

      const payload = {
        companyId: getSelectedCompanyId(), // add
        bookingId,
        saleCategoryId,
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
        isKgSalable: Boolean(isKgSalable),
        transportCost,
        othersCost,
        depotCost: 0,
        billingAddress,
        deliveryAddress,
        note,
        status,
        feed_details: orderList
          .filter((it) => {
            if (!it?.productId || !it?.salePrice) return false;

            if (isKgSalable) {
              return Number(it?.qty || 0) > 0;
            }

            return Number(it?.pcsQty || 0) > 0;
          })
          .map((it) => ({
            id: it?.id,
            productId: it?.productId || "",
            unitId: it?.unitId || "",
            tradePrice: Number(it?.tradePrice || 0),
            salePrice: Number(it?.salePrice || 0),

            qty: isKgSalable ? Number(it?.qty || 0) : 0,

            unitBatchNo: it?.unitBatchNo || "",

            pcsQty:
              it?.pcsQty === "" ||
              it?.pcsQty === undefined ||
              it?.pcsQty === null
                ? null
                : Number(it.pcsQty),
          })),
        _method: "PUT",
      };

      await new LbOrderService().update(id, payload);
      navigate("/lb-orders");
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false);
    }
  }

  // fetch single
  async function getOne(orderId) {
    setReadLoading(true);
    try {
      const data = await new LbOrderService().getOne(orderId);

      // Existing/old orders without this field remain KG salable by default.
      const rawIsKgSalable = data?.isKgSalable;
      const orderIsKgSalable =
        rawIsKgSalable === undefined || rawIsKgSalable === null
          ? true
          : typeof rawIsKgSalable === "string"
            ? ["true", "1"].includes(rawIsKgSalable.toLowerCase())
            : Boolean(rawIsKgSalable);

      setIsKgSalable(orderIsKgSalable);

      setBookingId(data?.booking?.id);
      // setSaleCategoryId(data?.saleCategory?.id);
      setSaleCategoryId(
        String(data?.saleCategory?.id || data?.saleCategoryId || ""),
      );
      setSubCategoryId(data?.subCategory?.id);
      setChildCategoryId(data?.childCategory?.id);

      setDealerId(data?.dealer?.id);

      // const matchedSector = sectors.find(
      //   (sec) => String(sec.value) === String(data?.sector?.id),
      // );
      // setSector(matchedSector || null);
      // setSalesPointId(data?.sector?.id);

      const matchedSector =
        sectors.find((sec) => String(sec.value) === String(data?.sector?.id)) ||
        sectorData.find((sec) => String(sec.id) === String(data?.sector?.id));

      if (matchedSector) {
        setSector({
          label:
            matchedSector.label ||
            `${matchedSector?.name} (${
              !!Number(matchedSector?.isSalesPoint)
                ? "SalesPoint"
                : "Not SalesPoint"
            })`,
          value: matchedSector.value || matchedSector.id,
          companyId: matchedSector.companyId,
          sectorName: matchedSector.sectorName || matchedSector.name,
          isSalesPoint: matchedSector.isSalesPoint,
        });
      } else {
        setSector(null);
      }

      setSalesPointId(data?.sector?.id || "");

      setSaleType(data?.saleType);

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
      setBillingAddress(data?.billingAddress);
      setDeliveryAddress(data?.deliveryAddress);
      setNote(data?.note || "");
      setStatus(data?.status);
      setAdvanceAmount(data?.booking?.advanceAmount);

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
          productId: order?.product?.id || "",
          unitId: order?.unit?.id || "",
          unitName: order?.unit?.name || "",
          sizeOrWeight: order?.product?.sizeOrWeight || 1,
          basePrice: order?.product?.basePrice || 0,
          currentPrice: order?.bookingPrice || order?.salePrice || 0,
          //qty: order?.qty || 0, // kg
          qty: orderIsKgSalable ? order?.qty || 0 : 0, // kg
          pcsQty: order?.pcsQty ?? order?.pcs_qty ?? "",
          stock: order?.product?.closingBalance ?? order?.product?.stock ?? "",
          // NEW PCS
          pcsStock:
            order?.product?.pcsClosingBalance ?? order?.product?.pcsStock ?? "",
          unitBatchNo: order?.unitBatchNo || "",
          tradePrice: order?.tradePrice || "",
          salePrice: order?.salePrice || "",
        })) || [];

      setOrderList(updatedOrderList);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false);
    }
  }

  useEffect(() => {
    getOne(id);
  }, [employees, id]);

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

  // KG Salable checkbox handler
  const handleKgSalableChange = (checked) => {
    const nextValue = Boolean(checked);
    setIsKgSalable(nextValue);

    // When KG sale is OFF, Bird (kg) must always be 0.
    if (!nextValue) {
      setOrderList((prev) =>
        prev.map((item) => ({
          ...item,
          qty: 0,
          qtyError: false,
          isBirdWeightEditable: false,
        })),
      );
    }
  };

  useEffect(() => {
    if (sameAsAddress) setDeliveryAddress(billingAddress);
  }, [billingAddress, sameAsAddress]);

  if (readLoading) return <Loading />;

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
        //qty: "",
        qty: isKgSalable ? "" : 0,
        pcsQty: "",
        sizeOrWeight: "",
        unitBatchNo: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = orderList.filter((_, i) => i !== index);
    setOrderList(newList);
    setDepotCost(0); // Live Bird only
  };

  // const handleFieldChange = async (e, index) => {
  //   const { name, value } = e.target;
  //   const newList = [...orderList];
  //   newList[index] = { ...newList[index], [name]: value };

  //   // KG field cannot receive a value while KG sale is OFF.
  //   if (name === "qty" && !isKgSalable) {
  //     newList[index].qty = 0;
  //     newList[index].qtyError = false;
  //     setOrderList(newList);
  //     return;
  //   }

  //   if (name === "productId" && value) {
  //     try {
  //       if (!dealerId) return toast.error("Select dealer first!");
  //       const existsAt = orderList.findIndex((it) => it.productId == value);
  //       if (existsAt !== index && existsAt !== -1)
  //         return toast.error("Select different product!");

  //       const feedOrderService = new LbOrderService();
  //       const productService = new ProductService();

  //       const currentPrice =
  //         await feedOrderService.getFeedProductDailyPrice(value);
  //       const data = await productService.getProductDetailsById(value);
  //       const { unitId, unitName } = await productService.getProductById(value);

  //       const productDefaultStock =
  //         products.find((it) => it.value === value)?.stock || 0;

  //       const productDefaultPcsStock =
  //         products.find((it) => it.value === value)?.pcsStock || 0;

  //       newList[index].unitId = unitId || "";
  //       newList[index].unitName = unitName || "";
  //       newList[index].stock = productDefaultStock;
  //       newList[index].pcsStock = productDefaultPcsStock;

  //       const sizeOrWeight = parseFloat(data.sizeOrWeight) || 1;
  //       newList[index].sizeOrWeight = sizeOrWeight;
  //       newList[index].basePrice = parseFloat(data.basePrice) || 0;
  //       newList[index].currentPrice = parseFloat(currentPrice) || 0;

  //       // Commission removed — use current price only
  //       const baseUnitPrice = parseFloat(currentPrice) || 0;

  //       newList[index].tradePrice = baseUnitPrice;
  //       newList[index].salePrice = baseUnitPrice;

  //       setDepotCost(0); // no depot cost for LB
  //     } catch (error) {
  //       console.error("Failed to fetch trade price or product details:", error);
  //       newList[index].tradePrice = 0;
  //       newList[index].unitId = "";
  //       newList[index].unitName = "";
  //     }
  //   }

  //   // qty handling (Live Bird: kg)
  //   if (name === "qty") {
  //     const qtyKg = parseFloat(value) || 0;
  //     const stockKg = parseFloat(newList[index].stock || 0);
  //     newList[index].qtyError = qtyKg > stockKg;
  //   }

  //   if (name === "pcsQty") newList[index].pcsQty = value;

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

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleUpdate}
      >
        <div className="flex justify-end">
          <Link to="/lb-orders">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>

        <h5 className="my-2">Update Live & Cull Bird Orders</h5>

        <div className="flex min-h-screen flex-col">
          {/* top meta */}
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              {/* left meta */}
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="form-label">Sales Point</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Sales point"
                      options={sectors}
                      value={sector}
                      // onChange={(selected) => {
                      //   setSector(selected);
                      //   setSalesPointId(selected?.value);
                      // }}
                      onChange={(selected) => {
                        setSector(selected || null);
                        setSalesPointId(selected?.value || "");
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
                    options={salescategories}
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
                  {/* <Select
                    label="ChildCategory"
                    placeholder="ChildCategory"
                    options={childcategories?.filter(
                      (chi) => chi?.subCateId === parseInt(subCategoryId),
                    )}
                    value={childCategoryId}
                    onChange={(e) => setChildCategoryId(e.target.value)}
                  /> */}
                  <Select
                    label="Sale Type"
                    placeholder=" Sale type"
                    options={[
                      { label: "Wholesale", value: "Wholesale" },
                      { label: "Retail", value: "Retail" },
                      { label: "Bulk Sale", value: "Bulk Sale" },
                      { label: "Online Sale", value: "Online Sale" },
                    ]}
                    value={saleType}
                    onChange={(e) => setSaleType(e.target.value)}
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
                  <div className="grid grid-cols-1 gap-2">
                    <Textarea
                      label="Note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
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
                    permissions={[permissions.liveBirdOrder.saleAuthorized]}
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
                  <div className="flex items-center">
                    <Checkbox
                      label="KG Salable"
                      type="checkbox"
                      value={isKgSalable}
                      onChange={() => handleKgSalableChange(!isKgSalable)}
                      activeClass="outline-1 outline-primary-500 bg-primary-500"
                    />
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
                      value={dealers.find((d) => d.value === dealerId)}
                      onChange={handleDealerChange}
                      isClearable
                      isDisabled={true}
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
                      value={`৳ ${receiverBalance != null ? receiverBalance : "0.00"}`}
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
                      <span className="text-sm font-bold">SameAsAddress</span>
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
                {/* {dealerId && (
                  <LiveBirdUpdateWeightScaleTable
                    dealerId={dealerId}
                    setOrderList={setOrderList}
                  />
                )} */}
                {dealerId && isKgSalable && (
                  <LiveBirdUpdateWeightScaleTable
                    dealerId={dealerId}
                    setOrderList={setOrderList}
                  />
                )}
              </div>
            </div>
          </div>

          {/* ------------ Add Items (Live Bird Only) ------------ */}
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
                className="grid min-w-[1000px] gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white"
                style={GRID_LB}
              >
                <div className="col-span-3">Product</div>
                <div>Stock</div>
                <div>MRP</div>
                <div>Base-Price</div>
                <div>Bird (kg)</div>
                <div>Bird (pcs)</div>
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
                  style={GRID_LB}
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
                        products.find((p) => p.value === item.productId) || null
                      }
                      onChange={(selectedOption) =>
                        handleFieldChange(
                          {
                            target: {
                              name: "productId",
                              value: selectedOption ? selectedOption.value : "",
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
                    <p className="font-semibold">
                      {products.find(
                        (p) => String(p.value) === String(item.productId),
                      )?.pcsStock ??
                        item?.pcsStock ??
                        0}{" "}
                      Pcs
                    </p>
                  </div>

                  <div className="text-center text-sm">
                    <p>{item.basePrice}</p>
                  </div>
                  <div className="text-center text-sm">
                    <p>{item.currentPrice}</p>
                  </div>

                  {/* Live Bird: kg + pcs */}
                  {/* <div>
                    <Textinput
                      placeholder="Kg"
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
                      permissions={[permissions.liveBirdOrder.lbWeight]}
                    >
                      {/* Checkbox */}
                      {/* <input
                        type="checkbox"
                        checked={item.isBirdWeightEditable || false}
                        onChange={(e) =>
                          handleFieldChange(
                            {
                              target: {
                                name: "isBirdWeightEditable",
                                value: e.target.checked,
                              },
                            },
                            i,
                          )
                        }
                        className="h-4 w-4"
                        title="Enable Bird Weight (kg)"
                      /> */}
                      <input
                        type="checkbox"
                        checked={
                          isKgSalable &&
                          Boolean(item.isBirdWeightEditable || false)
                        }
                        disabled={!isKgSalable}
                        onChange={(e) => {
                          if (!isKgSalable) return;

                          handleFieldChange(
                            {
                              target: {
                                name: "isBirdWeightEditable",
                                value: e.target.checked,
                              },
                            },
                            i,
                          );
                        }}
                        className="h-4 w-4"
                        title={
                          isKgSalable
                            ? "Enable Bird Weight (kg)"
                            : "KG sale is disabled"
                        }
                      />
                    </Renderer>

                    {/* Textinput */}
                    {/* <Textinput
                      placeholder="Kg"
                      type="number"
                      name="qty"
                      register={() => {}}
                      value={item.qty || ""}
                      onChange={(e) => handleFieldChange(e, i)}
                      className={`${item.qtyError ? "border-red-500" : ""}`}
                      disabled={!item.isBirdWeightEditable}
                    />
                    {item.qtyError && (
                      <span className="text-xs text-red-500">
                        exceed stock!
                      </span>
                    )} */}
                    <Textinput
                      placeholder="Kg"
                      type="number"
                      name="qty"
                      register={() => {}}
                      value={isKgSalable ? item.qty || "" : 0}
                      onChange={(e) => handleFieldChange(e, i)}
                      className={`${
                        isKgSalable && item.qtyError ? "border-red-500" : ""
                      }`}
                      disabled={!isKgSalable || !item.isBirdWeightEditable}
                    />
                    {isKgSalable && item.qtyError && (
                      <span className="text-xs text-red-500">
                        exceed stock!
                      </span>
                    )}
                  </div>
                  <div>
                    <Textinput
                      placeholder="pcs"
                      type="number"
                      name="pcsQty"
                      register={() => {}}
                      value={item.pcsQty || ""}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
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
                    {/* <Textinput
                      placeholder="Tl Price"
                      name="totalPrice"
                      register={() => {}}
                      value={
                        Number(item?.salePrice || 0) * Number(item?.qty || 0) ||
                        0
                      }
                      readOnly
                    /> */}
                    <Textinput
                      placeholder="Tl Price"
                      name="totalPrice"
                      register={() => {}}
                      value={
                        isKgSalable
                          ? Number(item?.salePrice || 0) *
                            Number(item?.qty || 0)
                          : Number(item?.salePrice || 0) *
                            Number(item?.pcsQty || 0)
                      }
                      readOnly
                    />
                  </div>

                  <div className="flex items-center justify-center">
                    <Button
                      onClick={() => removeField(i)}
                      className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                      icon="heroicons-outline:trash"
                    />
                  </div>
                </div>
              ))}

              <Button
                className="btn-sm btn-success-500 mt-2 bg-success-500"
                text="Add Item"
                onClick={addNewField}
              />
            </div>
          </div>

          {/* totals card */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:gap-10">
            <div className="flex translate-y-2 flex-wrap gap-1">
              <p className="font-semibold">In Words :</p>
              <p>{convertAmountIntoWords(totalAmount)}</p>
            </div>
            <Card>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                <div>{/* Depot cost hidden for LB */}</div>
                <Textinput
                  label="SubTotal Amount"
                  type="number"
                  className="text-xl font-bold"
                  value={subTotal}
                  readOnly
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
                  readOnly
                />
                <Textinput
                  label="Total Amount"
                  type="number"
                  className="text-xl font-bold"
                  value={totalAmount}
                  readOnly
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

export default LiveBirdUpdate;
