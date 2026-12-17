import React, { useEffect, useState } from "react";
import Select from "@/old/components/ui/Select.jsx";
import Textinput from "@/old/components/ui/Textinput.jsx";
import Textarea from "@/old/components/ui/Textarea.jsx";
import Button from "@/old/components/ui/Button.jsx";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/old/components/ui/Alert.jsx";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout.js";
import SalesOrderService from "@/services/SalesOrderService.js";
import DealerService from "@/services/DealerService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import CategoryService from "@/services/CategoryService.js";
import ProductService from "@/services/ProductService.js";
import SalesDraftService from "@/services/SalesDraftService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import SubCategoryService from "@/services/SubCategoryService.js";
import CompanyService from "@/services/CompanyService.js";
import FeedCommissionService from "@/services/FeedCommissionService.js";
import ZoneService from "@/services/ZoneService.js";

const FeedCommissionForm = () => {
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  console.log("dealers", dealers);

  const [commissions, setCommissions] = useState([
    { label: "Individual Dealer", value: 1 },
    { label: "Zone", value: 2 },
    { label: "Dealer Type", value: 3 },
  ]);
  const [zones, setZones] = useState([
    { label: "Zone A", value: 1 },
    { label: "Zone B", value: 2 },
    { label: "Zone C", value: 3 },
    { label: "Zone D", value: 4 },
  ]);
  const [dealertypes, setDealerTypes] = useState([
    { label: "Dealer A", value: 0 },
    { label: "Dealer B", value: 1 },
    { label: "Dealer C", value: 2 },
  ]);
  const [commissionId, setCommissionId] = useState("");
  const [commissionDate, setCommissionDate] = useState("");
  const [note, setNote] = useState("");
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [productData, setProductData] = useState(null);
  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [bookingId, setBookingId] = useState("");
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [salesPointId, setSalesPointId] = useState("");
  const [sector, setSector] = useState(null);
  const [zoneId, setZoneId] = useState("");
  const [dealerTypeId, setDealerTypeId] = useState("");

  console.log("productData", productData);
  console.log("products list", products);
  console.log("commission id", commissionId);
  console.log("commission dealerId", dealerId);

  //
  const [dealerCommissions, setDealerCommissions] = useState([]);

  const [orderList, setOrderList] = useState([
    {
      productId: "",
      productBasePrice: "",
      generalCommissionPercentagePerBag: "",
      cashIncentivePerBag: "",
      monthlyTargetQuantity: "",
      monthlyTargetPerBagCashAmount: "",
      yearlyTargetQuantity: "",
      yearlyTargetPerBagCashAmount: "",
      perBagTransportDiscountAmount: "",
      specialTargetQuantity: "",
      specialTargetPerBagCashAmount: "",
      incentiveCashBack: "",
      currentProductAmount: "",
    },
  ]);

  console.log("orderList", orderList);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // useEffect(() => {
  //   const getProductData = async () => {
  //     const productWithStock =
  //       await new ProductService().getFeedProductsWithStock(
  //         parseInt(childCategoryId),
  //         sector.value
  //       );
  //     const productOptions = productWithStock?.data?.map((item) => ({
  //       //label: `${item.productName} (${item.closingBalance})`,
  //       label: `${item.shortName} (${item.closingBalance})`,
  //       value: item?.id,
  //       stock: item.closingBalance,
  //     }));
  //     setProducts(productOptions);
  //   };
  //   if (childCategoryId && sector) {
  //     getProductData();
  //   }
  // }, [childCategoryId, sector]);

  useEffect(() => {
    const getProductData = async () => {
      const productWithStock =
        await new ProductService().getApprovedFeedProducts();
      const productOptions = productWithStock?.map((item) => ({
        //label: `${item.productName}`,
        label: `${item.shortName}`,
        value: item?.id,
      }));
      setProducts(productOptions);
      // console.log("productWithStocktest", productWithStock);
    };
    if (!childCategoryId && commissionId == 1 && dealerId) {
      getProductData();
    }
  }, [childCategoryId, commissionId, dealerId]);

  useEffect(() => {
    const getZoneData = async () => {
      const zones = await new ZoneService().getAll();
      const zoneOptions = zones?.map((item) => ({
        label: `${item.zoneName}`,
        value: item?.id,
      }));
      setZones(zoneOptions);
      console.log("zoneOptions", zoneOptions);
    };
    if (commissionId === 2) {
      getZoneData();
    }
  }, [commissionId]);

  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const comData = await new CompanyService().getAll();
      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      //const secData = await new SectorService().getSalesPointList();
      const secData = await new SectorService().getSectorFilterList();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));
      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
        address: del?.address,
      }));
      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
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
      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      setSectors(secs);
      setSalesCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
      setDealers(deals);
      setCompanies(coms);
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
  }, []);

  const calculateTotalAmount = (item, basePropPrice = 0) => {
    // const basePrice = parseFloat(item.productBasePrice) || 0;
    // console.log("basePrice", basePrice);

    let basePrice = 0;
    if (basePropPrice) {
      basePrice = parseFloat(basePropPrice);
    } else {
      basePrice = parseFloat(item.productBasePrice);
    }

    const commissionPercentage =
      parseFloat(item.generalCommissionPercentagePerBag) || 0;

    const monthlyIncentive =
      parseFloat(item.monthlyTargetPerBagCashAmount) || 0;
    const specialCashamount =
      parseFloat(item.specialTargetPerBagCashAmount) || 0;
    const yearlyIncentive = parseFloat(item.yearlyTargetPerBagCashAmount) || 0;

    const cashIncentive = parseFloat(item.cashIncentivePerBag) || 0;
    const transportDiscount =
      parseFloat(item.perBagTransportDiscountAmount) || 0;
    const incentiveCashBack = parseFloat(item.incentiveCashBack) || 0;

    const currentProductAmount =
      basePrice +
      incentiveCashBack -
      (basePrice * commissionPercentage) / 100 -
      monthlyIncentive -
      specialCashamount -
      yearlyIncentive -
      cashIncentive -
      transportDiscount;

    return currentProductAmount.toFixed(2);
  };

  // const getDealerCommissions = async (dealerId) => {
  //   try {
  //     const commissionData =
  //       await new FeedCommissionService().getDealerCommissions(dealerId);

  //     console.log('commission data', commissionData);

  //     // Populate the orderList with the commission data
  //     if (commissionData?.length > 0) {
  //       const newOrderList = await Promise.all(
  //         commissionData.map(async (commission) => {
  //           const productDetails = await new ProductService().getOne(
  //             commission.productId
  //           );

  //           setProductData(productDetails);

  //           console.log('product details', productDetails);

  //           return {
  //             productId: commission.productId,
  //             productBasePrice: Number(productDetails.basePrice),
  //             totalAmount: calculateTotalAmount(
  //               commission,
  //               productDetails.basePrice
  //             ),
  //             generalCommissionPercentagePerBag: parseInt(
  //               commission.generalCommissionPercentagePerBag
  //             ),
  //             cashIncentivePerBag: commission.cashIncentivePerBag,
  //             monthlyTargetQuantity: commission.monthlyTargetQuantity,
  //             monthlyTargetPerBagCashAmount:
  //               commission.monthlyTargetPerBagCashAmount,
  //             yearlyTargetQuantity: commission.yearlyTargetQuantity,
  //             yearlyTargetPerBagCashAmount:
  //               commission.yearlyTargetPerBagCashAmount,
  //             perBagTransportDiscountAmount:
  //               commission.perBagTransportDiscountAmount,
  //             specialTargetQuantity: commission.specialTargetQuantity,
  //             specialTargetPerBagCashAmount:
  //               commission.specialTargetPerBagCashAmount,
  //             incentiveCashBack: commission.incentiveCashBack,
  //           };
  //         })
  //       );

  //       setOrderList(newOrderList);
  //     } else {
  //       //setOrderList([]); // Reset the order list if no commission data is found
  //     }
  //   } catch (err) {
  //     console.error('Error fetching dealer commissions:', err);
  //   }
  // };

  ///
  const getDealerCommissions = async (dealerId) => {
    try {
      setOrderList([]);

      const commissionData =
        await new FeedCommissionService().getDealerCommissions(dealerId);

      console.log("commission data", commissionData);

      if (commissionData?.length > 0) {
        const newOrderList = await Promise.all(
          commissionData.map(async (commission) => {
            const productDetails = await new ProductService().getOne(
              commission.productId,
            );

            console.log("product details", productDetails);

            return {
              productId: commission.productId,
              productBasePrice: Number(productDetails.basePrice),
              currentProductAmount: calculateTotalAmount(
                commission,
                productDetails.basePrice,
              ),
              generalCommissionPercentagePerBag: parseInt(
                commission.generalCommissionPercentagePerBag,
              ),
              cashIncentivePerBag: commission.cashIncentivePerBag,
              monthlyTargetQuantity: commission.monthlyTargetQuantity,
              monthlyTargetPerBagCashAmount:
                commission.monthlyTargetPerBagCashAmount,
              yearlyTargetQuantity: commission.yearlyTargetQuantity,
              yearlyTargetPerBagCashAmount:
                commission.yearlyTargetPerBagCashAmount,
              perBagTransportDiscountAmount:
                commission.perBagTransportDiscountAmount,
              specialTargetQuantity: commission.specialTargetQuantity,
              specialTargetPerBagCashAmount:
                commission.specialTargetPerBagCashAmount,
              incentiveCashBack: commission.incentiveCashBack,
            };
          }),
        );

        setOrderList(newOrderList);
      } else {
        setOrderList([
          {
            productId: "",
            productBasePrice: "",
            currentProductAmount: "",
            generalCommissionPercentagePerBag: "",
            cashIncentivePerBag: "",
            monthlyTargetQuantity: "",
            monthlyTargetPerBagCashAmount: "",
            yearlyTargetQuantity: "",
            yearlyTargetPerBagCashAmount: "",
            perBagTransportDiscountAmount: "",
            specialTargetQuantity: "",
            specialTargetPerBagCashAmount: "",
            incentiveCashBack: "",
          },
        ]);
      }
    } catch (err) {
      console.error("Error fetching dealer commissions:", err);
    }
  };

  const handleDealerChange = (selected) => {
    setDealerId(selected?.value);
    if (selected?.value) {
      getDealerCommissions(selected?.value);
    } else {
      setOrderList([]); // Clear the order list if no dealer is selected
    }
  };

  const addNewField = () => {
    // Get a list of already selected product IDs
    const selectedProductIds = orderList
      .map((item) => item.productId)
      .filter(Boolean);

    // Get available products (unique ones not already selected)
    const availableProducts = products.filter(
      (product) => !selectedProductIds.includes(product.value),
    );

    if (availableProducts.length === 0) {
      toast.error("No more unique products available.");
      return;
    }

    // Append a new blank order row
    setOrderList([
      ...orderList,
      {
        productId: "",
        productBasePrice: "",
        currentProductAmount: "",
        generalCommissionPercentagePerBag: "",
        cashIncentivePerBag: "",
        monthlyTargetQuantity: "",
        monthlyTargetPerBagCashAmount: "",
        yearlyTargetQuantity: "",
        yearlyTargetPerBagCashAmount: "",
        perBagTransportDiscountAmount: "",
        specialTargetQuantity: "",
        specialTargetPerBagCashAmount: "",
        incentiveCashBack: "",
      },
    ]);
  };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;
    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };
    newList[index].currentProductAmount = calculateTotalAmount(newList[index]);
    setOrderList(newList);
  };

  const removeField = (index) => {
    const newList = orderList.filter((item, i) => i !== index);
    setOrderList(newList);
  };

  const handleProductChange = async (selectedOption, index) => {
    const newList = [...orderList];
    newList[index].productId = selectedOption ? selectedOption.value : "";

    if (selectedOption) {
      try {
        const productDetails = await new ProductService().getOne(
          selectedOption.value,
        );
        newList[index].productBasePrice = Number(productDetails.basePrice);
        newList[index].currentProductAmount = calculateTotalAmount(
          newList[index],
        );
      } catch (err) {
        console.error("Error fetching product details:", err);
      }
    } else {
      newList[index].productBasePrice = 0;
    }

    setOrderList(newList);
  };

  const getAvailableProducts = (index) => {
    const selectedProductIds = orderList
      .map((item, i) => (i !== index ? item.productId : null))
      .filter(Boolean);
    return products.filter(
      (product) => !selectedProductIds.includes(product.value),
    );
  };

  const calculateTotals = () => {
    return orderList.reduce(
      (totals, item) => {
        totals.monthlyTargetQuantity += Number(item.monthlyTargetQuantity) || 0;
        totals.monthlyTargetCash +=
          Number(item.monthlyTargetPerBagCashAmount) || 0;
        totals.specialTargetQuantity += Number(item.specialTargetQuantity) || 0;
        totals.specialTargetCash +=
          Number(item.specialTargetPerBagCashAmount) || 0;
        totals.yearlyTargetQuantity += Number(item.yearlyTargetQuantity) || 0;
        totals.yearlyTargetCash +=
          Number(item.yearlyTargetPerBagCashAmount) || 0;
        return totals;
      },
      {
        monthlyTargetQuantity: 0,
        monthlyTargetCash: 0,
        specialTargetQuantity: 0,
        specialTargetCash: 0,
        yearlyTargetQuantity: 0,
        yearlyTargetCash: 0,
      },
    );
  };

  const renderTotalAmountField = (item, index) => {
    return (
      <div className="w-[8%]">
        <Textinput
          placeholder="Total Amount"
          type="number"
          name="currentProductAmount"
          value={item.currentProductAmount}
          readOnly
          register={() => {}}
        />
      </div>
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const payload = new FormData();
      payload.append("fields[0][companyId]", Number(companyId));
      payload.append("fields[0][commissionDate]", commissionDate);
      payload.append("fields[0][commissionType]", parseInt(commissionId));
      if (dealerId) {
        payload.append("fields[0][dealerId]", Number(dealerId));
      }
      if (dealerTypeId) {
        payload.append("fields[0][categoryId]", Number(dealerTypeId));
      }
      if (zoneId) {
        payload.append("fields[0][zoneId]", Number(zoneId));
      }
      payload.append("fields[0][note]", note);

      orderList.forEach((item, index) => {
        payload.append(
          `fields[0][products][${index}][productId]`,
          item.productId,
        );
        payload.append(
          `fields[0][products][${index}][generalCommissionPercentagePerBag]`,
          item.generalCommissionPercentagePerBag,
        );
        payload.append(
          `fields[0][products][${index}][cashIncentivePerBag]`,
          item.cashIncentivePerBag,
        );
        payload.append(
          `fields[0][products][${index}][monthlyTargetQuantity]`,
          item.monthlyTargetQuantity,
        );
        payload.append(
          `fields[0][products][${index}][monthlyTargetPerBagCashAmount]`,
          item.monthlyTargetPerBagCashAmount,
        );
        payload.append(
          `fields[0][products][${index}][yearlyTargetQuantity]`,
          item.yearlyTargetQuantity,
        );
        payload.append(
          `fields[0][products][${index}][yearlyTargetPerBagCashAmount]`,
          item.yearlyTargetPerBagCashAmount,
        );
        payload.append(
          `fields[0][products][${index}][perBagTransportDiscountAmount]`,
          item.perBagTransportDiscountAmount,
        );
        payload.append(
          `fields[0][products][${index}][specialTargetQuantity]`,
          item.specialTargetQuantity,
        );
        payload.append(
          `fields[0][products][${index}][specialTargetPerBagCashAmount]`,
          item.specialTargetPerBagCashAmount,
        );
        payload.append(
          `fields[0][products][${index}][incentiveCashBack]`,
          item.incentiveCashBack,
        );
        payload.append(
          `fields[0][products][${index}][currentProductAmount]`,
          item.currentProductAmount,
        );
      });

      await new FeedCommissionService().create(payload);

      setSuccess("Commission created successfully!");
      toast.success("Commission created successfully!");
      navigate("/old-feed-sales/feed-commission-index");
    } catch (err) {
      console.error("Error creating commission:", err);
      setError("An error occurred while creating the commission.");
      toast.error("An error occurred while creating the commission.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleSubmit}
      >
        <div className="flex justify-end">
          <Link to="/old-feed-sales/feed-commission-index">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>
        <h4 className="">Create Feed Commission</h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[100%]">
                <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-4">
                  <div className="">
                    <label className="form-label">Company</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Company"
                      options={companies}
                      value={companies.find((c) => c.value === companyId)}
                      onChange={(selected) => setCompanyId(selected?.value)}
                      required
                    />
                  </div>
                  {/* <div className='z-10'>
                    <label className='form-label'>Sales Point</label>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      placeholder='Sales point'
                      options={sectors}
                      value={sector}
                      onChange={(selected) => {
                        setSector(selected);
                        setSalesPointId(selected?.value);
                      }}
                      isDisabled={supLoading}
                      required
                    />
                  </div> */}
                  <div className="">
                    <label className="form-label">Commission Type</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Select Commission"
                      options={commissions}
                      value={commissions.find((c) => c.value === commissionId)}
                      onChange={(selected) => setCommissionId(selected?.value)}
                      required
                    />
                  </div>
                  {commissionId === 1 && (
                    <div className="">
                      <label className="form-label">Dealer</label>
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        placeholder="Select Dealer"
                        options={dealers}
                        value={dealers.find((d) => d.value === dealerId)}
                        //onChange={(selected) => setDealerId(selected?.value)}
                        onChange={handleDealerChange}
                        required
                      />
                    </div>
                  )}
                  {commissionId === 2 && (
                    <div className="">
                      <label className="form-label">Zone</label>
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        placeholder="Select Zone"
                        options={zones}
                        value={zones.find((d) => d.value === zoneId)}
                        onChange={(selected) => setZoneId(selected?.value)}
                        required
                      />
                    </div>
                  )}
                  {commissionId === 3 && (
                    <div className="">
                      <label className="form-label">Dealer Type</label>
                      <Select2
                        className="react-select"
                        classNamePrefix="select"
                        placeholder="Select Dealer Type"
                        options={dealertypes}
                        value={dealertypes.find(
                          (d) => d.value === dealerTypeId,
                        )}
                        onChange={(selected) =>
                          setDealerTypeId(selected?.value)
                        }
                        required
                      />
                    </div>
                  )}
                  <Textinput
                    label="Commission Date"
                    placeholder="Commission Date"
                    type="date"
                    value={commissionDate}
                    onChange={(e) => setCommissionDate(e.target.value)}
                    required
                    register={() => {}}
                  />
                  <Select
                    label="Category"
                    placeholder="Sale Categories"
                    options={salescategories}
                    value={saleCategoryId}
                    onChange={(e) => setSaleCategoryId(e.target.value)}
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
                  <Textarea
                    label="Note"
                    placeholder="Note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <h5 className="my-2">Add Items</h5>
          <div>
            <div className="flex w-full border-[1px] border-primary-500 bg-primary-500 text-center text-sm text-white">
              <div className="w-[24%] text-center">
                <p className="border-b border-r py-1">General Commission</p>
                <div className="flex w-full items-center">
                  <p className="flex-1 border-r py-1">Product</p>
                  <p className="flex-1 border-r py-1">%</p>
                </div>
              </div>
              <div className="w-[6%] text-center">
                <p className="border-b border-r py-1">Cash Inc.</p>
                <p className="border-r py-1">Taka</p>
              </div>

              <div className="w-[17%] text-center">
                <p className="border-b border-r py-1">Monthly Inc.</p>
                <div className="flex w-full items-center">
                  <p className="flex-1 border-r py-1">Target</p>
                  <p className="flex-1 border-r py-1">Taka</p>
                </div>
              </div>
              <div className="w-[17%] text-center">
                <p className="border-b border-r py-1">Yearly Inc.</p>
                <div className="flex w-full items-center">
                  <p className="flex-1 border-r py-1">Target</p>
                  <p className="flex-1 border-r py-1">Taka</p>
                </div>
              </div>
              <div className="w-[17%] text-center">
                <p className="border-b border-r py-1">Special DIS.</p>
                <div className="flex w-full items-center">
                  <p className="flex-1 border-r py-1">Target</p>
                  <p className="flex-1 border-r py-1">Taka</p>
                </div>
              </div>
              <div className="w-[8%] text-center">
                <p className="border-b border-r py-1">Transport</p>
                <p className="border-r py-1">Taka</p>
              </div>
              <div className="w-[8%] text-center">
                <p className="border-b border-r py-1">Inc. Cashback</p>
                <p className="border-r py-1">Taka</p>
              </div>

              <div className="w-[8%] text-center">
                <p className="border-b py-1">Total</p>
                <p className="py-1">Taka</p>
              </div>

              {/* <div className="">Commission(%)</div>
              <div className="">Cash Incentive</div>
              <div className="">T.Quantity (monthly)</div>
              <div className="">T.Cash (monthly)</div>
              <div className="">T.Quantity (yearly)</div>
              <div className="">T.Cash (yearly)</div>
              <div className="">Transport Discount</div>
              <div className="">S.T.Quantity</div>
              <div className="">S.T.Cash </div>
              <div className="">Incentive Cashback</div> */}
              {/* <div className="">T.Amount</div> */}
            </div>
            {orderList.map((item, i) => (
              <div
                key={i}
                className="border-[1px] border-primary-500 px-1 pb-1"
              >
                <div className="flex w-full gap-1 pt-2">
                  <div className="w-[17%]">
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      options={getAvailableProducts(i)}
                      name="productId"
                      value={
                        products.find((p) => p.value === item.productId) || {
                          label: productData?.productName,
                          value: productData?.id,
                        }
                      }
                      onChange={(selectedOption) =>
                        handleProductChange(selectedOption, i)
                      }
                      required
                      isClearable
                      disabled={supLoading}
                    />
                  </div>
                  <div className="w-[5%]">
                    <Textinput
                      placeholder="Commission (%)"
                      type="number"
                      name="generalCommissionPercentagePerBag"
                      value={item.generalCommissionPercentagePerBag}
                      onChange={(e) => handleFieldChange(e, i)}
                      register={() => {}}
                      required
                    />
                  </div>
                  <div className="w-[6%]">
                    <Textinput
                      placeholder="Cash Inc."
                      type="number"
                      name="cashIncentivePerBag"
                      value={item.cashIncentivePerBag}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[8%]">
                    <Textinput
                      placeholder="Monthly Target "
                      type="number"
                      name="monthlyTargetQuantity"
                      value={item.monthlyTargetQuantity}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[8%]">
                    <Textinput
                      placeholder="Monthly Target Cash"
                      type="number"
                      name="monthlyTargetPerBagCashAmount"
                      value={item.monthlyTargetPerBagCashAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[8%]">
                    <Textinput
                      placeholder="Yearly Target Qty"
                      type="number"
                      name="yearlyTargetQuantity"
                      value={item.yearlyTargetQuantity}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[7%]">
                    <Textinput
                      placeholder="Yearly Cash"
                      type="number"
                      name="yearlyTargetPerBagCashAmount"
                      value={item.yearlyTargetPerBagCashAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[8%]">
                    <Textinput
                      placeholder="Sp. Tar. Qty."
                      type="number"
                      name="specialTargetQuantity"
                      value={item.specialTargetQuantity}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[8%]">
                    <Textinput
                      placeholder="Cash DIS."
                      type="number"
                      name="specialTargetPerBagCashAmount"
                      value={item.specialTargetPerBagCashAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className="w-[8%]">
                    <Textinput
                      placeholder="Transport Dis."
                      type="number"
                      name="perBagTransportDiscountAmount"
                      value={item.perBagTransportDiscountAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>

                  <div className="w-[7%]">
                    <Textinput
                      placeholder="Inc. Cashback"
                      type="number"
                      name="incentiveCashBack"
                      value={item.incentiveCashBack}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  {renderTotalAmountField(item, i)}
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
            {/* Totals Row */}
            <div className="border-[1px] border-primary-500 bg-gray-100 px-1 py-2 dark:bg-gray-700">
              {(() => {
                const totals = calculateTotals();
                return (
                  <div className="flex w-full gap-1 font-bold">
                    <div className="w-[24%] text-center">
                      <p>Total Targets</p>
                    </div>
                    <div className="w-[5%]"></div>
                    <div className="w-[6%]"></div>
                    {/* Monthly Target Totals */}
                    <div className="w-[8%] text-center">
                      <p className="text-xs">Total monthly target (Qty)</p>
                      <p>{totals.monthlyTargetQuantity}</p>
                    </div>
                    <div className="w-[8%] text-center">
                      <p className="text-xs">Total monthly target (Cash)</p>
                      <p>{totals.monthlyTargetCash.toFixed(2)}</p>
                    </div>
                    {/* Special Target Totals */}
                    <div className="w-[8%] text-center">
                      <p className="text-xs">Total special target (Qty)</p>
                      <p>{totals.specialTargetQuantity}</p>
                    </div>
                    <div className="w-[8%] text-center">
                      <p className="text-xs">Total special target (Cash)</p>
                      <p>{totals.specialTargetCash.toFixed(2)}</p>
                    </div>
                    {/* Yearly Target Totals */}
                    <div className="w-[8%] text-center">
                      <p className="text-xs">Total yearly target (Qty)</p>
                      <p>{totals.yearlyTargetQuantity}</p>
                    </div>
                    <div className="w-[7%] text-center">
                      <p className="text-xs">Total yearly target (Cash)</p>
                      <p>{totals.yearlyTargetCash.toFixed(2)}</p>
                    </div>
                    {/* Empty cells for alignment */}
                    <div className="w-[8%]"></div>
                    <div className="w-[7%]"></div>
                    <div className="w-[8%]"></div>
                  </div>
                );
              })()}
            </div>

            <Button
              className="btn-sm btn-success-500 mt-2 bg-success-700"
              text="Add Item"
              onClick={addNewField}
            />
          </div>

          {success && <Alert label={success} className="alert-success my-2" />}
          {error && <Alert label={error} className="alert-danger my-2" />}

          <div className="flex justify-end gap-2">
            <Button
              className="btn-primary my-2"
              type="submit"
              isLoading={loading}
              // disabled={true}
            >
              Create Commission
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default FeedCommissionForm;
