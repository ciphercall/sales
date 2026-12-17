import React, { useEffect, useState } from "react";
import CategoryService from "@/services/CategoryService.js";
import ProductService from "@/services/ProductService.js";
import SectorService, { sectorLabel } from "@/services/SectorService.js";
import Select2 from "react-select";
import Select from "@/old/components/ui/Select.jsx";
import SalesBookingService from "@/services/SalesBookingService.js";
import DealerService from "@/services/DealerService.js";
import EmployeeService from "@/services/EmployeeService.js";
import Textinput from "@/old/components/ui/Textinput.jsx";
import { toast } from "react-toastify";
import Checkbox from "@/old/components/ui/Checkbox.jsx";
import UnitService from "@/services/UnitService.js";
import SalesOrderService from "@/services/SalesOrderService.js";
import SalesDraftService from "@/services/SalesDraftService.js";
import Textarea from "@/old/components/ui/Textarea.jsx";
import { FaSearch } from "react-icons/fa";
import { MdDelete } from "react-icons/md";
import Modal from "@/old/components/ui/Modal.jsx";
import NewPosPayment from "@/old/components/others/NewPosPayment.jsx";
import { TiTick } from "react-icons/ti";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import SubCategoryService from "@/services/SubCategoryService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import permissions from "@/old/constant/permissions.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
const NewPOS = () => {
  // Main states
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [supLoading, setSupLoading] = useState(false);
  const [salesbookings, setSalesBookings] = useState([]);
  const [bookingId, setBookingId] = useState("");
  const [salescategories, setSalesCategories] = useState([]);
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [dealers, setDealers] = useState([]);
  const [dealerId, setDealerId] = useState("");
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [saleType, setSaleType] = useState("");
  const [transportType, setTransportType] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [address, setAddress] = useState("");
  const [driverPlace, setDriverPlace] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [sameAsAddress, setSameAsAddress] = useState(true);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [discountType, setDiscountType] = useState("Discount");
  const [totalAmount, setTotalAmount] = useState(0.0);
  const [discount, setDiscount] = useState(0);
  const [initialTotalAmount, setInitialTotalAmount] = useState(0.0);
  const [vat, setVat] = useState(0);
  const [fixedDiscount, setFixedDiscount] = useState(0);
  const [isChecked, setIsChecked] = useState(false);
  const [pOverRideBy, setPOverRideBy] = useState(false);
  const [employeeCheck, setEmployeeCheck] = useState(null);
  const [dueAmount, setDueAmount] = useState(0);
  const [fDiscount, setFDiscount] = useState(0);
  const [grossTotal, setGrossTotal] = useState("0.00");
  const [note, setNote] = useState("");
  const [checkoutModal, setCheckoutModal] = useState(false);
  const [salesPoints, setSalesPoints] = useState([]);
  const [selectedSalesPoint, setSelectedSalesPoint] = useState(null);
  const [filteredDrafts, setFilteredDrafts] = useState([]);
  const [salesdrafts, setSalesDrafts] = useState([]);
  const [salesDraftId, setSaleDraftId] = useState("");
  const [dealerBalance, setDealerBalance] = useState(0);

  // Cascading dropdown states for Category, Sub-Category, and Child-Category
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubcategories] = useState([]);
  const [childcategories, setChildcategories] = useState([]);

  const [paymentData, setPaymentData] = useState({});

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  console.log("pOverRideBy", pOverRideBy);
  console.log("employeeCheck", employeeCheck);

  // Function to fetch dealer balance
  const fetchDealerBalance = async (dealerId) => {
    try {
      const response = await new DealerService().getDealerBalance(dealerId);
      setDealerBalance(response?.balance || "0.00");
      console.log("Dealer Balance: ", response);
    } catch (error) {
      toast.error("Failed to fetch dealer balance.");
      console.error("Failed to fetch dealer balance:", error);
      setDealerBalance("0.00");
    }
  };

  // Initial data fetching
  useEffect(() => {
    const fetchInitialData = async () => {
      // Fetch categories
      try {
        const categoryData = await new CategoryService().getCateList();
        setCategories(categoryData);
      } catch (error) {
        console.error("Failed to fetch categories", error);
      }
      // Fetch sectors
      try {
        setSupLoading(true);
        const secData = await new SectorService().getSalesPointList();
        const sectorOptions = secData.map((sec) => ({
          label: sectorLabel(sec),
          value: sec.id,
          sectorCode: sec?.sectorCode ?? null,
        }));
        setSectors(sectorOptions);
      } catch (error) {
        console.error("Failed to fetch sectors", error);
      } finally {
        setSupLoading(false);
      }
      // Fetch sales data (bookings and sale categories)
      try {
        const bookingData = await new SalesBookingService().getBookList();
        const bookingOptions = bookingData.map((bok) => ({
          label: bok?.bookingId,
          value: bok?.id,
        }));
        setSalesBookings(bookingOptions);
        const cateData = await new CategoryService().getCateList();
        const categoryOptions = cateData.map((cat) => ({
          label: cat?.name,
          value: cat?.id,
        }));
        setSalesCategories(categoryOptions);
      } catch (error) {
        console.error("Failed to fetch sales data", error);
      }
      // Fetch dealers and employees
      try {
        const dealerData = await new DealerService().getDealList();
        const employeeData = await new EmployeeService().getSalesEmpList();
        const dealerOptions = dealerData.map((dealer) => ({
          label: `${dealer.tradeName} (${dealer.dealerCode})`,
          value: dealer.id,
        }));

        const filteredEmp = employeeData?.filter(
          (emp) => emp?.departmentName === "Sales & Marketing",
        );

        const employeeOptions = filteredEmp.map((emp) => ({
          label: emp.employeeName,
          value: emp.employeeId,
        }));
        setDealers(dealerOptions);
        setEmployees(employeeOptions);
      } catch (error) {
        console.error("Failed to fetch dealers or employees:", error);
      }
      // Fetch sales points
      try {
        const sectorService = new SectorService();
        const data = await sectorService.getSalesPoints();
        const options = data.map((point) => ({
          label: sectorLabel(
            { ...point, name: point.salesPointName || point.name },
            "—",
          ),
          value: point.id,
          sectorCode: point?.sectorCode ?? null,
        }));
        setSalesPoints(options);
      } catch (error) {
        console.error("Failed to load sales points", error);
      }
      // Fetch sales drafts
      try {
        const draftData = await new SalesDraftService().getAll();
        const drafts = draftData.map((draft) => ({
          label: draft?.saleId,
          value: draft?.id,
          secId: draft?.sector?.id,
        }));
        setSalesDrafts(drafts);
      } catch (error) {
        console.error("Failed to load sales drafts", error);
      }
      // Fetch sales bookings (overwriting previous sales bookings if any)
      try {
        const bookingData = await new SalesBookingService().getBookList();
        const books = bookingData.map((bok) => ({
          label: `(${bok?.bookingId}) (${bok?.dealer?.dealerCode}) ${bok?.dealer?.tradeName}-${bok?.dealer?.zoneName} `,
          value: bok?.id,
          secId: bok?.bookingPoint?.id,
        }));
        setSalesBookings(books);
      } catch (error) {
        console.error("Failed to load sales bookings", error);
      }
    };
    fetchInitialData();
  }, []);

  // Fetch sub-categories for cascading dropdown
  useEffect(() => {
    const fetchSubCategories = async () => {
      try {
        const subData = await new SubCategoryService().getAll();
        const mappedSubs = subData.map((sub) => ({
          label: sub.subCategoryName,
          value: sub.id,
          cateId: sub.category?.id,
        }));
        setSubcategories(mappedSubs);
      } catch (error) {
        console.error("Failed to fetch subcategories", error);
      }
    };
    fetchSubCategories();
  }, []);

  // Fetch child-categories for cascading dropdown
  useEffect(() => {
    const fetchChildCategories = async () => {
      try {
        const childData = await new ChildCategoryService().getAll();
        const mappedChild = childData.map((child) => ({
          label: child.childCategoryName,
          value: child.id,
          subCateId: child.subCategory?.id,
        }));
        setChildcategories(mappedChild);
      } catch (error) {
        console.error("Failed to fetch child categories", error);
      }
    };
    fetchChildCategories();
  }, []);

  // Reset subCategoryId and childCategoryId when saleCategoryId changes
  useEffect(() => {
    setSubCategoryId("");
    setChildCategoryId("");
  }, [saleCategoryId]);

  // Reset childCategoryId when subCategoryId changes
  useEffect(() => {
    setChildCategoryId("");
  }, [subCategoryId]);

  useEffect(() => {
    const total = parseFloat(initialTotalAmount) || 0;
    updateGrossTotal(total, vat, discount, fixedDiscount);
  }, [discountType, vat, discount, fixedDiscount, initialTotalAmount]);

  // When a child category is selected, fetch products based on that child category.
  // Note: We now filter products using product.childCategory.id.
  useEffect(() => {
    if (childCategoryId && sector) {
      fetchProducts(childCategoryId);
    }
  }, [childCategoryId, sector]);
  // Function to fetch products based on the selected child category
  const fetchProducts = async (childCategoryId) => {
    if (!sector) {
      toast.error("Please select a sales point first.");
      return;
    }
    setLoading(true);
    try {
      // Call your API method that returns products with stock info.
      const response = await new ProductService().getProductsWithStock(
        parseInt(childCategoryId),
        sector.value,
      );
      // Map the response so that each product option shows its name and current stock.
      let productOptions = response?.data?.map((item) => ({
        ...item, // preserve other properties
        label: `${item.productName} (${item.closingBalance})`,
        value: item.id,
        stock: item.closingBalance, // use the provided closingBalance as stock
        trPrice: 0, // temporary default value (will be updated below)
      }));

      // For each product, fetch its current trade price.
      const updatedProducts = await Promise.all(
        productOptions.map(async (product) => {
          try {
            const currentPrice =
              await new SalesOrderService().getProductDailyPrice(product.id);
            return {
              ...product,
              trPrice: currentPrice || 0, // assign fetched price (or 0 if unavailable)
            };
          } catch (error) {
            console.error(
              `Failed to fetch trade price for product ${product.id}`,
              error,
            );
            return {
              ...product,
              trPrice: 0,
            };
          }
        }),
      );

      setProducts(updatedProducts);
    } catch (error) {
      console.error("Failed to fetch products", error);
    } finally {
      setLoading(false);
    }
  };
  // Product click handler
  const handleProductClick = async (product) => {
    // Prevent duplicate additions.
    if (selectedProducts.some((p) => p.id === product.id)) {
      toast.error("Product already added to the list.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }
    // Optional: enforce same category if required.
    if (selectedCategoryId && selectedCategoryId !== product?.category?.id) {
      toast.error("You can only add products from the same category.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }
    try {
      // Use the trade price already attached to the product if available.
      let currentPrice = product.trPrice;
      if (!currentPrice) {
        currentPrice = await new SalesOrderService().getProductDailyPrice(
          product.id,
        );
      }
      // Fetch additional product details (for example, unit info).
      const { unitId, unitName } = await new ProductService().getProductById(
        product.id,
      );
      const newProduct = {
        id: product.id,
        productName: product.productName,
        categoryId: product?.category?.id || null,
        unit: unitName || "N/A",
        unitId: unitId || "",
        trPrice: currentPrice || 0,
        sPrice: "0",
        qty: 1,
        ubNo: "UB No",
        tlPrice: "0",
        stock: product.stock,
      };
      setSelectedProducts((prevProducts) => [...prevProducts, newProduct]);
    } catch (error) {
      console.error("Failed to fetch product details:", error);
      toast.error("Failed to fetch product details");
    }
  };

  // Handler to remove a product from the list
  const handleRemoveProduct = (productId) => {
    setSelectedProducts((prevProducts) =>
      prevProducts.filter((product) => product.id !== productId),
    );
  };

  // Update gross total based on VAT, discount, and fixed discount
  const updateGrossTotal = (
    total,
    vatValue,
    discountValue,
    fixedDiscountValue,
  ) => {
    if (
      parseFloat(vatValue) === 0 &&
      parseFloat(discountValue) === 0 &&
      parseFloat(fixedDiscountValue) === 0
    ) {
      setGrossTotal(total.toFixed(2));
      return;
    }
    let discountAmt = 0;
    if (discountType === "Discount") {
      discountAmt = (discountValue / 100) * total;
    } else if (discountType === "Flat Discount") {
      discountAmt = discountValue;
    }
    const vatAmt = (vatValue / 100) * total;
    const gross = total - discountAmt - fixedDiscountValue + vatAmt;
    setGrossTotal(gross > 0 ? gross.toFixed(2) : "0.00");
  };

  // Handle input changes for product details
  // const handleInputChange = (productId, field, value) => {
  //   setSelectedProducts((prevProducts) => {
  //     const updatedProducts = prevProducts.map((product) => {
  //       if (product.id === productId) {
  //         const updatedProduct = { ...product, [field]: value };
  //         const sPrice = parseFloat(updatedProduct.sPrice) || 0;
  //         const qty = parseFloat(updatedProduct.qty) || 0;
  //         updatedProduct.tlPrice = (sPrice * qty).toFixed(2);
  //         return updatedProduct;
  //       }
  //       return product;
  //     });
  //     const total = updatedProducts.reduce(
  //       (acc, curr) => acc + parseFloat(curr.tlPrice || 0),
  //       0
  //     );
  //     setInitialTotalAmount(total.toFixed(2));
  //     setTotalAmount(total.toFixed(2));
  //     // Pass the computed total to updateGrossTotal
  //     updateGrossTotal(total, vat, discount, fixedDiscount);
  //     return updatedProducts;
  //   });
  // };

  const handleInputChange = (productId, field, value) => {
    setSelectedProducts((prevProducts) => {
      const updatedProducts = prevProducts.map((product) => {
        if (product.id === productId) {
          // For sPrice, validate if employeeCheck doesn't exist
          if (field === "sPrice" && !employeeCheck) {
            const trPrice = parseFloat(product.trPrice) || 0;
            const newSPrice = parseFloat(value) || 0;

            // If new sPrice is less than trPrice, keep the previous value
            if (newSPrice < trPrice) {
              toast.error(
                "Sale price cannot be less than trade price without authorization",
              );
              return product; // return unchanged product
            }
          }

          const updatedProduct = { ...product, [field]: value };
          const sPrice = parseFloat(updatedProduct.sPrice) || 0;
          const qty = parseFloat(updatedProduct.qty) || 0;
          updatedProduct.tlPrice = (sPrice * qty).toFixed(2);
          return updatedProduct;
        }
        return product;
      });

      const total = updatedProducts.reduce(
        (acc, curr) => acc + parseFloat(curr.tlPrice || 0),
        0,
      );
      setInitialTotalAmount(total.toFixed(2));
      setTotalAmount(total.toFixed(2));
      updateGrossTotal(total, vat, discount, fixedDiscount);
      return updatedProducts;
    });
  };

  // Handle discount change
  const handleDiscountChange = (value) => {
    const discValue = parseFloat(value) || 0;
    setDiscount(discValue);
    const total = parseFloat(initialTotalAmount) || 0;
    updateGrossTotal(total, vat, discValue, fixedDiscount);
  };
  // Handle fixed discount change
  const handleFixedDiscountChange = (value) => {
    const fixValue = parseFloat(value) || 0;
    setFixedDiscount(fixValue);
    const total = parseFloat(initialTotalAmount) || 0;
    updateGrossTotal(total, vat, discount, fixValue);
  };
  // Handle VAT change
  const handleVatChange = (value) => {
    const vatValue = parseFloat(value) || 0;
    setVat(vatValue);
    // Re-read the total from initialTotalAmount state (ensure it's numeric)
    const total = parseFloat(initialTotalAmount) || 0;
    updateGrossTotal(total, vatValue, discount, fixedDiscount);
  };
  // Handle discount type change
  const handleDiscountTypeChange = (e) => {
    setDiscountType(e.target.value);
    // No need to call updateGrossTotal here; the useEffect will run automatically.
  };
  // Handle order creation
  const handleCreateOrder = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (!sector) {
        throw new Error("Please select a sales point!");
      }
      const outTransportInfo = {
        driverName,
        driverPhone,
        address,
        deliveryAddress: sameAsAddress ? address : deliveryAddress,
      };
      const overrideByValue = pOverRideBy ? employeeCheck?.label || "" : "No";
      const payload = {
        bookingId,
        saleCategoryId,
        dealerId,
        salesPointId: sector?.value,
        saleType,
        salesPerson: employee?.value || "",
        transportType,
        outTransportInfo,
        dueAmount,
        totalAmount,
        discount,
        discountType,
        fDiscount: fixedDiscount,
        vat,
        invoiceDate,
        dueDate,
        note,
        pOverRideBy: overrideByValue,
        sales_details: selectedProducts.map((product) => ({
          productId: product.id,
          unitId: product.unitId || "",
          tradePrice: product.trPrice || 0,
          salePrice: product.sPrice || 0,
          qty: product.qty || 0,
          unitBatchNo: product.ubNo || "",
        })),
      };
      await new SalesOrderService().create(payload);
      if (salesDraftId) {
        await new SalesDraftService().delete(salesDraftId);
        console.log("Draft deleted successfully");
      }
      toast.success("Order created successfully!");
      navigate("/old-egg-sales/sales-orders");
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err.message ||
          "Failed to create order!",
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Handle draft creation
  const handleCreateDraft = async () => {
    setLoading(true);
    try {
      const overrideByValue = pOverRideBy ? employeeCheck?.label || "" : "No";
      const payload = {
        bookingId,
        saleCategoryId,
        dealerId,
        salesPointId: sector?.value,
        saleType,
        salesPerson: employee?.value || "",
        transportType,
        outTransportInfo: {
          driverName,
          driverPhone,
          driverPlace,
        },
        dueAmount,
        totalAmount,
        discount,
        discountType,
        fDiscount: fixedDiscount,
        vat,
        invoiceDate,
        dueDate,
        note,
        pOverRideBy: overrideByValue,
        sales_draft_details: selectedProducts.map((product) => ({
          productId: product.id,
          unitId: product.unitId || "",
          tradePrice: product.trPrice || 0,
          salePrice: product.sPrice || 0,
          qty: product.qty || 0,
          unitBatchNo: product.ubNo || "",
        })),
      };
      await new SalesDraftService().create(payload);
      toast.success("Draft saved successfully!");
      navigate("/old-egg-sales/sales-drafts");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err.message || "Failed to save draft!",
      );
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    // Check if a dealer has been selected.
    if (!dealerId) {
      toast.error("Select the dealer first!");
      return;
    }

    const newData = {
      // Sales Order header static fields:
      bookingId, // existing state variable
      saleCategoryId, // use saleCategoryId from the Category dropdown
      dealerId, // existing state variable
      salesPointId: sector?.value, // from selected sector
      saleType, // existing state variable
      salesPerson: employee?.value || "", // existing state variable
      transportType, // existing state variable
      outTransportInfo: {
        driverName,
        driverPhone,
        address,
        deliveryAddress: sameAsAddress ? address : deliveryAddress,
      },
      sales_details: selectedProducts.map((product) => ({
        productId: product.id,
        unitId: product.unitId || "",
        tradePrice: product.trPrice || 0,
        salePrice: product.sPrice || 0,
        qty: product.qty || 0,
        unitBatchNo: product.ubNo || "",
      })),
      // Additional summary info:
      current_bal: dealerBalance, // dealer's balance state
      products: selectedProducts.map((item) => ({
        prod_name: item.productName,
        // Instead of using item.categoryId, lookup the category name using saleCategoryId:
        category:
          categories.find((cat) => cat.id == saleCategoryId)?.name || "",
        price: item.sPrice || 0,
        quantity: item.qty || 0,
        total: item.tlPrice || 0,
      })),
      sales_person: employee?.label || "N/A", // for display purposes
      gross_total: grossTotal, // gross total state
      discountInfo: {
        discountType, // from state (internal calculation)
        discount, // from state
        flatDiscount: fixedDiscount, // from state
        vat,
      },
      dealerName: dealers.find((d) => d.value === dealerId)?.label || "",
      selectedCategoryId: saleCategoryId,
      selectedCategoryName:
        categories.find((cat) => cat.id == saleCategoryId)?.name || "",
      invoiceDate: invoiceDate || new Date().toISOString().split("T")[0],
      pOverRideBy: pOverRideBy ? "Yes" : "No",
    };
    console.log(
      "Checkout button clicked. NewPosPayment will receive data:",
      newData,
    );
    setPaymentData(newData); // update state with the new data object
    setCheckoutModal(true); // open the modal
  };
  const closeModal = () => setCheckoutModal(false);

  console.log("selectedProducts", selectedProducts);

  // Handle draft selection
  const handleDraftSelect = async (e) => {
    const draftId = e.target.value;
    setSaleDraftId(draftId);
    try {
      const draft = await new SalesDraftService().getDraftById(draftId);
      console.log("draft data", draft);
      console.log("Draft Data:", draft);
      setBookingId(draft.booking?.id || "");
      setSaleCategoryId(draft.saleCategory?.id || "");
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
      setSelectedCategoryId(draft?.saleCategory?.id);
      fetchProducts(draft?.saleCategory?.id);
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
      if (draft.outTransportInfo) {
        setDriverName(draft.outTransportInfo.driverName || "");
        setDriverPhone(draft.outTransportInfo.driverPhone || "");
        setAddress(draft.outTransportInfo.driverPlace || "");
      }
      const detailOrderList = draft?.sales_draft_details?.map((order) => ({
        ...order,
        id: order?.product?.id || "",
        productName: order?.product?.productName,
        categoryId: selectedCategoryId,
        unit: order?.unit?.name || "",
        trPrice: order?.tradePrice,
        sPrice: order?.salePrice,
        qty: order?.qty,
        ubNo: order?.unitBatchNo,
        tlPrice: "",
      }));
      setSelectedProducts(detailOrderList);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to load draft!",
      );
    }
  };

  // Handle booking selection
  const handleBookingSelect = async (e) => {
    const selectedBookingId = e.target.value;
    setBookingId(selectedBookingId);
    if (!selectedBookingId) {
      toast.error("Please select a valid Sales Booking.");
      return;
    }
    try {
      const booking = await new SalesBookingService().getBookingById(
        selectedBookingId,
      );
      console.log("Booking Data receivePaymentModal:", booking);
      setSaleCategoryId(booking.saleCategory?.id || "");
      setDealerId(booking.dealer?.id || "");
      if (booking.dealer?.id) {
        fetchDealerBalance(booking.dealer.id);
      } else {
        setDealerBalance(0);
      }
      setInvoiceDate(booking?.invoiceDate);
      setDueDate(booking?.bookingDate);
      setDiscountType(booking?.discountType);
      setTotalAmount(Number(booking?.totalAmount));
      setDiscountType(booking?.discountType);
      setFDiscount(Number(booking?.fDiscount));
      setVat(Number(booking?.vat));
      setInvoiceDate(booking?.invoiceDate);
      if (booking?.discount) {
        setDiscount(Number(booking?.discount));
      }
      setSelectedCategoryId(booking?.saleCategory?.id);
      fetchProducts(booking?.saleCategory?.id);
      if (employees.length > 0) {
        const matchedEmployee = employees.find(
          (emp) => String(emp.value) === String(booking?.bookingPerson),
        );
        setEmployee(matchedEmployee || null);
      }
      const detailBookingList = booking?.sales_bookings?.map((salesorder) => ({
        ...salesorder,
        id: salesorder?.product?.id || "",
        productName: salesorder?.product?.productName,
        categoryId: selectedCategoryId,
        unit: salesorder?.unit?.name || "",
        trPrice: salesorder?.tradePrice,
        sPrice: salesorder?.bookingPrice,
        qty: salesorder?.bookingQty,
        ubNo: salesorder?.unitBatchNo,
        tlPrice: "",
      }));
      console.log("detailBookingList", detailBookingList);
      setSelectedProducts(detailBookingList);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load booking!",
      );
      console.error(err);
    }
  };

  console.log("ssector", sector);
  console.log("salesdrafts", salesdrafts);

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
        <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
          <div className="flex flex-col gap-2 rounded border p-4 md:w-[100%]">
            <h5 className="w-full text-lg font-bold">Select Sales Booking</h5>
            <div className="mt-2 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="form-label mb-0">Select Salespoint</label>
                <Select2
                  className="react-select whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  placeholder="Sales point"
                  options={sectors}
                  value={sector}
                  onChange={(selected) => {
                    setSector(selected);
                    setSelectedSalesPoint(selected?.value);
                  }}
                  isDisabled={supLoading}
                  styles={{
                    container: (provided) => ({ ...provided, width: "100%" }),
                    singleValue: (provided) => ({
                      ...provided,
                      whiteSpace: "nowrap",
                    }),
                  }}
                />
              </div>
              <div>
                <label className="form-label mb-0">Select Draft</label>
                <Select
                  placeholder="Sales Draft"
                  options={salesdrafts?.filter(
                    (d) => d?.secId === parseInt(sector?.value),
                  )}
                  value={salesDraftId}
                  onChange={handleDraftSelect}
                />
              </div>
              <div>
                <label className="form-label mb-0">Select Sales Booking</label>
                <Select
                  placeholder="Sales Booking"
                  options={salesbookings?.filter(
                    (b) => b?.secId === parseInt(sector?.value),
                  )}
                  value={bookingId}
                  onChange={handleBookingSelect}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
        <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
          <div className="flex flex-col gap-2 rounded border p-4 md:w-[60%]">
            <h5 className="w-full text-lg font-bold">Create Order</h5>
            <div className="grid grid-cols-3 gap-3">
              <div className="w-full">
                <label className="form-label mb-0">Sales Person</label>
                <Select2
                  className="react-select whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  placeholder="Sales Person"
                  options={employees}
                  value={employees.find((e) => e.value === employee?.value)}
                  onChange={setEmployee}
                  isClearable
                  isDisabled={supLoading}
                  styles={{
                    container: (provided) => ({ ...provided, width: "100%" }),
                    singleValue: (provided) => ({
                      ...provided,
                      whiteSpace: "nowrap",
                    }),
                  }}
                />
              </div>
              <div className="w-full">
                <label className="form-label mb-0">Sale Type</label>
                <Select2
                  className="react-select whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  placeholder="Sale Type"
                  options={[
                    { label: "Wholesale", value: "Wholesale" },
                    { label: "Retail", value: "Retail" },
                    { label: "Bulk Sale", value: "Bulk Sale" },
                    { label: "Online Sale", value: "Online Sale" },
                  ]}
                  value={saleType ? { label: saleType, value: saleType } : null}
                  onChange={(selectedOption) =>
                    setSaleType(selectedOption?.value)
                  }
                  isClearable
                  styles={{
                    container: (provided) => ({ ...provided, width: "100%" }),
                    singleValue: (provided) => ({
                      ...provided,
                      whiteSpace: "nowrap",
                    }),
                  }}
                />
              </div>
              <div className="w-full">
                <label className="form-label mb-0">Transport Type</label>
                <Select2
                  className="react-select whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  placeholder="Transport Type"
                  options={[
                    { label: "By Track", value: "By Track" },
                    { label: "By PickUp", value: "By PickUp" },
                    { label: "By Van", value: "By Van" },
                    { label: "By Own", value: "By Own" },
                  ]}
                  value={
                    transportType
                      ? { label: transportType, value: transportType }
                      : null
                  }
                  onChange={(selectedOption) =>
                    setTransportType(selectedOption?.value)
                  }
                  isClearable
                  styles={{
                    container: (provided) => ({ ...provided, width: "100%" }),
                    singleValue: (provided) => ({
                      ...provided,
                      whiteSpace: "nowrap",
                    }),
                  }}
                />
              </div>
              {/* <div className='w-full'>
                <Textinput
                  label={<span>Due Date</span>}
                  classLabel='mb-0.5 text-sm text-gray-600 font-medium'
                  placeholder='Due Date'
                  type='date'
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div> */}
              <div className="w-full">
                <Textinput
                  label="Invoice Date"
                  classLabel="mb-0.5 text-sm text-gray-600 font-medium"
                  placeholder="Invoice Date"
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex w-full items-start justify-between gap-3">
              <div className="w-1/2">
                <Textarea
                  label="Note"
                  classLabel="mb-0.5 text-sm text-gray-600 font-medium"
                  placeholder="Enter any additional notes"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              <div className="mt-4">
                <Renderer permissions={[permissions.newPos.saleAuthorized]}>
                  <Checkbox
                    label={<span>Checked Authorized</span>}
                    type="checkbox"
                    value={pOverRideBy}
                    onChange={() => setPOverRideBy(!pOverRideBy)}
                    activeClass="outline-1 outline-primary-500 bg-primary-500"
                  />
                  {pOverRideBy ? (
                    <div className="my-2">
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
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 rounded border p-4 md:w-[40%]">
            <h5 className="w-full text-lg font-bold">Delivery Details</h5>
            <div className="grid grid-cols-2 gap-3">
              <div className="w-full">
                <Textinput
                  label="Driver Name"
                  classLabel="mb-1 text-sm text-gray-600 font-medium"
                  placeholder="Driver Name"
                  name="driverName"
                  register={() => {}}
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                />
              </div>
              <div className="w-full">
                <Textinput
                  label="Driver Phone"
                  classLabel="mb-1 text-sm text-gray-600 font-medium"
                  placeholder="+880..."
                  type="text"
                  name="driverPhone"
                  register={() => {}}
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                />
              </div>
              <div className="w-full">
                <input
                  type="text"
                  className="form-control py-2"
                  placeholder="Driver Place"
                  name="driverPlace"
                  value={driverPlace}
                  onChange={(e) => setDriverPlace(e.target.value)}
                />
              </div>
              <div className="col-span-2 flex items-center">
                <Checkbox
                  label={<span>Delivery address is same as the address</span>}
                  value={sameAsAddress}
                  onChange={() => setSameAsAddress(!sameAsAddress)}
                  activeClass="outline-1 outline-primary-500 bg-primary-500"
                />
              </div>
              {!sameAsAddress && (
                <div className="w-full">
                  <Textinput
                    label="Delivery Address"
                    classLabel="mb-1 text-sm text-gray-600 font-medium"
                    placeholder="Delivery Address"
                    type="text"
                    name="deliveryAddress"
                    register={() => {}}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 bg-white p-4 shadow dark:bg-[#0F172A]">
        <h5 className="mb-3 w-full text-center text-lg font-bold">
          Select category, Sub-Category and Child-Category
        </h5>
        <div className="mt-4 bg-white p-4 shadow dark:bg-[#0F172A]">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Select
              label="Category"
              placeholder="Select Category"
              options={categories.map((cat) => ({
                label: cat.name,
                value: cat.id,
              }))}
              value={saleCategoryId}
              onChange={(e) => setSaleCategoryId(e.target.value)}
              required
            />
            <Select
              label="SubCategory"
              placeholder="Select SubCategory"
              options={subcategories.filter(
                (sub) => sub.cateId === parseInt(saleCategoryId),
              )}
              value={subCategoryId}
              onChange={(e) => setSubCategoryId(e.target.value)}
              required
            />
            <Select
              label="ChildCategory"
              placeholder="Select ChildCategory"
              options={childcategories.filter(
                (child) => child.subCateId === parseInt(subCategoryId),
              )}
              value={childCategoryId}
              onChange={(e) => setChildCategoryId(e.target.value)}
              required
            />
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col py-4">
        <div className="flex flex-col gap-4 md:flex-row">
          <div className="lg:w-1/10 flex-none space-y-2 bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex flex-col space-y-2 md:flex-row md:space-x-2 md:space-y-0">
              <div className="relative w-full">
                <input
                  type="text"
                  placeholder="Search Product"
                  className="w-full rounded border bg-transparent p-2 focus:outline-gray-300"
                />
                <button className="absolute right-3 top-1/2 -translate-y-1/2">
                  <FaSearch color="gray" size={14} />
                </button>
              </div>
            </div>
            {loading ? (
              <p className="w-full py-16 text-center">Loading products...</p>
            ) : (
              <div
                className="grid-container overflow-y-auto py-2"
                style={{ maxHeight: "585px" }}
              >
                {products?.length > 1 ? (
                  <div
                    className="grid grid-cols-3 gap-2 lg:grid-cols-2"
                    style={{ justifyContent: "center" }}
                  >
                    {products.map((product) => {
                      return (
                        <div
                          key={product.id}
                          data-id={product.id}
                          className="relative cursor-pointer overflow-hidden rounded"
                          style={{ width: "100px", height: "100px" }}
                          onClick={() => handleProductClick(product)}
                        >
                          {selectedProducts.find(
                            (item) => item.id === product.id,
                          ) && (
                            <TiTick
                              color="green"
                              className="absolute right-1 top-1 z-50 rounded bg-white"
                            />
                          )}
                          <img
                            src={
                              product.imageUrl ||
                              "https://img1.exportersindia.com/product_images/bc-small/dir_90/2675003/live-cock-1508323752-3404747.jpeg"
                            }
                            alt={product.productName}
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div
                            className="absolute inset-0 flex flex-col items-start justify-end p-2"
                            style={{ backgroundColor: "rgba(0,0,0,0.6)" }}
                          >
                            <span className="text-xs font-semibold text-white">
                              {product.productName}
                            </span>
                            <span className="text-xs text-green-400">
                              Stock: {product.stock}
                            </span>
                            <span className="text-xs text-yellow-400">
                              Tr Price: {product.trPrice}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex h-52 w-full items-center justify-center">
                    <p className="text-center text-2xl font-bold text-gray-500">
                      No products available for this category
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex-grow bg-white p-4 shadow dark:bg-[#0F172A] lg:w-1/6">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col items-center space-y-2 md:flex-row md:space-x-2 md:space-y-0">
                <input
                  type="text"
                  placeholder="Barcode or QR-code scan"
                  className="w-full rounded border bg-transparent p-2"
                />
                <span className="hidden text-zinc-500 md:block">OR</span>
                <input
                  type="text"
                  placeholder="Manual Input barcode"
                  className="w-full rounded border bg-transparent p-2"
                />
                <button className="rounded bg-green-500 px-4 py-2 text-white dark:bg-cyan-500">
                  +
                </button>
              </div>
              <h5 className="w-full text-center text-lg font-medium">
                Dealer Selection
              </h5>
              <div className="flex flex-col items-center gap-2 sm:flex-row">
                <Select2
                  className="react-select whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  placeholder="Dealer"
                  options={dealers}
                  value={dealers.find((d) => d.value === dealerId)}
                  onChange={(selectedOption) => {
                    const dealerId = selectedOption ? selectedOption.value : "";
                    setDealerId(dealerId);
                    if (dealerId) fetchDealerBalance(dealerId);
                    else setDealerBalance(0);
                  }}
                  isClearable
                  disabled={supLoading}
                  styles={{
                    container: (provided) => ({ ...provided, width: "100%" }),
                    singleValue: (provided) => ({
                      ...provided,
                      whiteSpace: "nowrap",
                    }),
                  }}
                />
                <div className="min-w-32">
                  <p className="font-bold">
                    Bal: <span>{dealerBalance}</span>
                  </p>
                </div>
              </div>
              <h5 className="w-full text-center text-lg font-medium">
                Add products to the order
              </h5>
              <div className="w-full overflow-x-auto lg:overflow-x-visible">
                <table className="min-w-full border-collapse text-sm lg:w-full">
                  <thead>
                    <tr className="bg-zinc-100 dark:bg-transparent">
                      <th className="border p-1">Product</th>
                      <th className="border p-1">Unit</th>
                      <th className="border p-1">Stock</th>{" "}
                      {/* New Stock column */}
                      <th className="border p-1">Tr Price</th>
                      <th className="border p-1">S Price</th>
                      <th className="border p-1">Qty</th>
                      <th className="border p-1">UB No</th>
                      <th className="border p-1">Tl Price</th>
                      <th className="border p-1">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedProducts.length > 0 ? (
                      selectedProducts.map((product) => (
                        <tr key={product.id}>
                          <td className="border p-1">{product.productName}</td>
                          <td className="border p-1">{product.unit}</td>
                          <td className="border p-1">{product.stock}</td>{" "}
                          {/* Display stock */}
                          <td className="border p-1">
                            <input
                              type="text"
                              value={product.trPrice}
                              onChange={(e) =>
                                handleInputChange(
                                  product.id,
                                  "trPrice",
                                  e.target.value,
                                )
                              }
                              className="w-full border bg-transparent p-1"
                            />
                          </td>
                          {/* <td className="border p-1">
                            <input
                              type="text"
                              value={product.sPrice}
                              onChange={(e) =>
                                handleInputChange(
                                  product.id,
                                  "sPrice",
                                  e.target.value
                                )
                              }
                              className="border p-1 w-full bg-transparent"
                            />
                          </td> */}
                          <td className="border p-1">
                            <input
                              type="text"
                              value={product.sPrice}
                              onChange={(e) =>
                                handleInputChange(
                                  product.id,
                                  "sPrice",
                                  e.target.value,
                                )
                              }
                              className={`w-full border bg-transparent p-1 ${
                                !employeeCheck &&
                                parseFloat(product.sPrice || 0) <
                                  parseFloat(product.trPrice || 0)
                                  ? "border-red-500"
                                  : ""
                              }`}
                            />
                            {!employeeCheck &&
                              parseFloat(product.sPrice || 0) <
                                parseFloat(product.trPrice || 0) && (
                                <span className="text-xs text-red-500">
                                  Must be ≥ trade price
                                </span>
                              )}
                          </td>
                          <td className="border p-1">
                            <input
                              type="number"
                              value={product.qty}
                              onChange={(e) =>
                                handleInputChange(
                                  product.id,
                                  "qty",
                                  e.target.value,
                                )
                              }
                              className="w-full border bg-transparent p-1"
                            />
                          </td>
                          <td className="border p-1">
                            <input
                              type="text"
                              value={product.ubNo}
                              onChange={(e) =>
                                handleInputChange(
                                  product.id,
                                  "ubNo",
                                  e.target.value,
                                )
                              }
                              className="w-full border bg-transparent p-1"
                            />
                          </td>
                          <td className="border p-1">
                            <input
                              type="text"
                              value={product.tlPrice}
                              onChange={(e) =>
                                handleInputChange(
                                  product.id,
                                  "tlPrice",
                                  e.target.value,
                                )
                              }
                              className="w-full border bg-transparent p-1"
                            />
                          </td>
                          <td className="border p-1">
                            <button
                              onClick={() => handleRemoveProduct(product.id)}
                              className="p-1 text-red-600 hover:text-red-800"
                            >
                              <MdDelete
                                color="red"
                                size={18}
                                className="translate-x-2"
                              />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="9" className="p-2 text-center">
                          No products selected
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 grid grid-cols-[2fr_1fr] gap-2 text-xs">
                {/* Place Total Amount first */}
                <div className="flex items-center justify-end">
                  <label className="block">Total Amount:</label>
                </div>
                <div>
                  <input
                    type="text"
                    className="w-full rounded border bg-transparent p-1 text-xs"
                    value={totalAmount}
                    readOnly
                  />
                </div>
                {/* Then VAT */}
                <div className="flex items-center justify-end">
                  <label className="block">VAT (%):</label>
                </div>
                <div>
                  <input
                    type="text"
                    className="w-full rounded border bg-transparent p-1 text-xs"
                    value={vat}
                    onChange={(e) => handleVatChange(e.target.value)}
                  />
                </div>
                {/* Then Discount Type */}
                <div className="flex items-center justify-end">
                  <label className="block">Discount Type:</label>
                </div>
                <div>
                  <select
                    className="w-full rounded border bg-transparent p-1 text-xs"
                    value={discountType}
                    onChange={handleDiscountTypeChange}
                  >
                    <option value="Discount">Discount (%)</option>
                    <option value="Flat Discount">Flat Discount</option>
                  </select>
                </div>
                {/* Then Discount */}
                <div className="flex items-center justify-end">
                  <label className="block">Discount:</label>
                </div>
                <div>
                  <input
                    type="text"
                    className="w-full rounded border bg-transparent p-1 text-xs"
                    value={discount}
                    onChange={(e) => handleDiscountChange(e.target.value)}
                  />
                </div>
                {/* Then Fixed Discount */}
                <div className="flex items-center justify-end">
                  <label className="block">Fixed Discount:</label>
                </div>
                <div>
                  <input
                    type="text"
                    className="w-full rounded border bg-transparent p-1 text-xs"
                    value={fixedDiscount}
                    onChange={(e) => handleFixedDiscountChange(e.target.value)}
                  />
                </div>
                {/* Then Gross Total */}
                <div className="flex items-center justify-end">
                  <label className="block">Gross Total:</label>
                </div>
                <div>
                  <input
                    type="text"
                    className="w-full rounded border bg-transparent p-1 text-xs"
                    value={grossTotal}
                    readOnly
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <button
                  className="rounded bg-cyan-500 px-4 py-2 text-white"
                  onClick={handleCreateDraft}
                >
                  Create Draft
                </button>
                <button
                  className="rounded bg-green-500 px-4 py-2 text-white dark:bg-cyan-500"
                  onClick={openModal}
                >
                  Checkout
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {checkoutModal && (
        <Modal
          centered={true}
          activeModal={true}
          disableBackdrop={false}
          onClose={() => setCheckoutModal(false)}
          title="Payment Details"
          fullScreen={true}
        >
          <NewPosPayment data={paymentData} />
        </Modal>
      )}
    </div>
  );
};

export default NewPOS;
