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

// Services

import { Link, useNavigate } from "react-router-dom";
import ProductService from "@/services/ProductService.js";
import CategoryService from "@/services/CategoryService.js";
import DealerService from "@/services/DealerService.js";
import UnitService from "@/services/UnitService.js";
import SalesBookingService from "@/services/SalesBookingService.js";
import SectorService from "@/services/SectorService.js";
import { sectorLabel } from "@/services/SectorService.js";
import EmployeeService from "@/services/EmployeeService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import SubCategoryService from "@/services/SubCategoryService.js";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import EggStockService from "@/services/EggStockService.js";
import SalesOrderService from "@/services/SalesOrderService.js";

const SalesBookingForm = () => {
  // Supplementary states
  const [dealers, setDealers] = useState([]);
  const [dealerId, setDealerId] = useState("");

  const [salescategories, setSalesCategories] = useState([]);

  const [bookingpoints, setBookingPoints] = useState([]);
  const [bookingpoint, setBookingPoint] = useState(null);

  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState("");
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState("");
  const [receiverBalance, setReceiverBalance] = useState(0);

  // booking Persons
  const [employees, setEmployees] = useState([]);
  const [bookingPerson, setBookingPerson] = useState("");

  //saleBookingDetails
  const [products, setProducts] = useState([]);
  const [units, setUnits] = useState([]);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form States
  const [saleCategoryId, setSaleCategoryId] = useState("");
  const [bookingPointId, setBookingPointId] = useState("");
  const [bookingType, setBookingType] = useState("");
  const [isBookingMoney, setIsBookingMoney] = useState(false);
  const [discount, setDiscount] = useState("");
  const [discountType, setDiscountType] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  // Select2 states
  // Removed unused 'bookingpoint' state

  const [bookingList, setBookingList] = useState([
    {
      productId: "",
      stock: "",
      unitId: "",
      bookingQty: "",
      tradePrice: "",
      bookingPrice: "",
      noteDetails: "",
    },
  ]);

  const navigate = useNavigate();

  useEffect(() => {
    let localTotal = bookingList.reduce(
      (acc, curr) =>
        acc +
        parseFloat(curr?.bookingQty || 0) * parseFloat(curr?.bookingPrice || 0),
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

  //
  useEffect(() => {
    try {
      const getProductData = async () => {
        // const proData = await new ProductService().getApproveProList();
        const productWithStock =
          await new ProductService().getProductsWithStock(
            parseInt(childCategoryId),
            bookingpoint.value,
          );

        const productOptions = productWithStock?.data?.map((item) => ({
          label: `${item.productName} (${item.closingBalance})`,
          value: item?.id,
          stock: item.closingBalance,
        }));

        setProducts(productOptions);
      };
      if ((childCategoryId, bookingpoint)) {
        getProductData();
      }
    } catch (error) {}
  }, [childCategoryId, bookingpoint]);

  async function getSupplements() {
    try {
      //const proData = await new ProductService().getApproveProList();
      const cateData = await new CategoryService().getCateList();
      //const dealData = await new DealerService().getDealList();
      const dealData = await new DealerService().getEggDealList();
      const secData = await new SectorService().getSalesPointList();
      const uniData = await new UnitService().getAll();
      const empData = await new EmployeeService().getSalesEmpList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();

      // const optProducts = proData?.map((item, i) => ({
      //   label: item?.productName,
      //   value: item?.id || i,
      //   childCateId: item?.childCategory?.id,
      // }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `(${del?.dealerCode}) ${del?.tradeName}-${del?.contactPerson}-${del?.phone}-${del?.zoneName}`,
        value: del?.id,
      }));

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const unis = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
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

      //setProducts(optProducts);
      setSalesCategories(cates);
      setDealers(deals);
      setBookingPoints(secs);
      setUnits(unis);
      setEmployees(emps);
      setSubCategories(subs);
      setChildCategories(chils);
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

  async function handleCreate(e) {
    e.preventDefault();

    // Validate order details before proceeding
    const invalidOrder = bookingList.some((item) => {
      const stock = parseFloat(item.stock || 0);
      const bookingQty = parseFloat(item.bookingQty || 0);

      // Check if qty exceeds stock
      if (bookingQty > stock) {
        toast.error("Quantity exceeds available stock!");
        return true; // Exit early if validation fails
      }

      // Validate invoiceDate >= bookingDate
      if (dayjs(invoiceDate).isBefore(dayjs(bookingDate))) {
        toast.error("Invoice Date cannot be earlier than Booking Date!");
        return true; // corrected
      }

      // Check if bookingPrice is less than tradePrice
      if (item.priceError) {
        toast.error("Booking price cannot be less than trade price!");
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
        dealerId, // Now a scalar value
        saleCategoryId,
        bookingPointId: bookingpoint?.value,
        bookingPerson, // Now a scalar value
        bookingType,
        isBookingMoney,
        discount,
        discountType,
        advanceAmount,
        totalAmount,
        bookingDate: dayjs(bookingDate).format("YYYY-MM-DD"),
        invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
        note,
        sales_bookings: bookingList?.filter(
          (item) => item?.bookingQty && item.bookingPrice,
        ),
      };

      // Sanitize sales_bookings to ensure productId and unitId are scalar values
      const sanitizedBookingList = payload.sales_bookings.map((item) => ({
        productId: item.productId, // Now a scalar value
        unitId: item.unitId, // Ensure unitId is also a scalar
        bookingQty: item.bookingQty,
        bookingPrice: item.bookingPrice,
        noteDetails: item.noteDetails || null, // Optional: set to null if empty
      }));

      // Replace with sanitized list
      payload.sales_bookings = sanitizedBookingList;

      // Conditionally add advanceAmount if isBookingMoney is true
      if (isBookingMoney && advanceAmount) {
        payload.advanceAmount = advanceAmount;
      }
      //console.log('Booking List:', bookingList);
      //console.log('Payload:', payload);

      await new SalesBookingService().create(payload);
      const msg = "Sales Booking created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-egg-sales/sales-bookings");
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
        productId: "",
        unitId: "",
        bookingQty: "",
        bookingPrice: "",
        noteDetails: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = bookingList.filter((item, i) => i !== index);
    setBookingList(newList);
  };

  // const handleFieldChange = (e, index) => {
  //   // Ensure e and e.target are defined
  //   const { name, value } = e?.target || {};
  //   if (name === undefined) return; // Early exit if name is not defined

  //   console.log('Field name:', name);
  //   console.log('Field value:', value); // Inspect value

  //   const newList = bookingList.map((item, i) => {
  //     if (i === index) {
  //       return { ...item, [name]: value || '' };
  //     }
  //     return item;
  //   });

  //   setBookingList(newList);
  // };

  // Inside your SalesBookingForm  productId to unitId & Name

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;

    const newList = [...bookingList];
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

        newList[index].unitId = unitId;
        newList[index].unitName = unitName;
        newList[index].stock = productDefaultStock;
      } catch (error) {
        console.error("Failed to fetch unit data", error);

        newList[index].tradePrice = 0;
        newList[index].unitId = "";
        newList[index].unitName = "";
      }
    }

    if (name === "bookingQty") {
      const stock = parseFloat(newList[index]?.stock || 0);
      const bookingQty = parseFloat(value);

      if (bookingQty > stock) {
        newList[index].qtyError = true;
      } else {
        newList[index].qtyError = false;
      }
    }

    if (name === "bookingPrice") {
      const bookingPrice = parseFloat(value || 0);
      const tradePrice = parseFloat(newList[index]?.tradePrice || 0);

      if (bookingPrice < tradePrice) {
        if (!newList[index].priceErrorShown) {
          // Show the error toast only once
          toast.error("Insert a base price!");
          newList[index].priceErrorShown = true;
        }
        newList[index].priceError = true;
      } else {
        newList[index].priceError = false;
        newList[index].priceErrorShown = false;
      }
    }
    setBookingList(newList);
    console.log("Updated bookingList:", newList);
  };

  useEffect(() => {
    setSubCategoryId("");
    setChildCategoryId("");
  }, [saleCategoryId]);

  useEffect(() => {
    setChildCategoryId("");
  }, [subCategoryId]);

  return (
    <div className="content-box">
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleCreate}
      >
        <div className="flex justify-end">
          <Link to="/old-egg-sales/sales-bookings">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>
        <h4 className="">Create Booking</h4>
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
            <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                <div className="grid grid-cols-2 gap-2">
                  <div className="">
                    <label className="form-label">
                      <span className="text-white-500 text-base">
                        Booking Point
                      </span>
                    </label>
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

                  <div className="">
                    <label className="form-label">Sales Person</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Sales Person"
                      options={employees}
                      value={employees.find((e) => e.value === bookingPerson)}
                      onChange={(selectedOption) => {
                        setBookingPerson(
                          selectedOption ? selectedOption.value : "",
                        );
                      }}
                      isClearable
                      disabled={supLoading}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Select
                    label="Sale Category"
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
                </div>
              </div>
              <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
                <div className="grid grid-cols-4 items-end gap-2">
                  <div className="col-span-3">
                    <label className="form-label">Dealer</label>
                    <Select2
                      className="react-select"
                      classNamePrefix="select"
                      placeholder="Dealer"
                      options={dealers}
                      value={dealers.find((d) => d.value === dealerId)}
                      onChange={(selectedOption) => {
                        setDealerId(selectedOption ? selectedOption.value : "");
                      }}
                      isClearable
                      disabled={supLoading}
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
                <div className="grid grid-cols-2 gap-2">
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
              </div>
            </div>
          </div>
          {/* Add Items Section */}
          <h5 className="my-2">Add Items</h5>
          <div>
            {/* Header */}
            <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-9 lg:grid-cols-10">
              <div className="col-span-2">Product</div>
              <div className="">Stock</div>
              <div className="">Unit</div>
              <div className="">Tr Price</div>
              <div className="">B Price</div>
              <div className="">B Qty</div>
              <div className="">Tl Price</div>
              <div className="">Note</div>
            </div>

            {/* Booking Items */}
            {bookingList.map((item, i) => (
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
                    disabled={supLoading}
                  />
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
                {/* Booking Price */}
                <div>
                  <Textinput
                    placeholder="B Price"
                    type="number"
                    name="bookingPrice"
                    register={() => {}}
                    value={item.bookingPrice}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                  />
                  {item.priceError && (
                    <p style={{ color: "red", fontSize: "12px" }}>
                      Insert a base price.
                    </p>
                  )}
                </div>
                {/* Booking Quantity */}
                <div>
                  <Textinput
                    placeholder="B Qty"
                    type="number"
                    name="bookingQty"
                    register={() => {}}
                    value={item.bookingQty}
                    dataIndex={i}
                    onChange={(e) => handleFieldChange(e, i)}
                    className={item.qtyError ? "border-red-500" : ""}
                  />
                  {item.qtyError && (
                    <span className="text-sm text-red-500">exceed stock!</span>
                  )}
                </div>
                {/* Total Price (Read-Only) */}
                <Textinput
                  placeholder="Tl Price"
                  name="totalPrice"
                  register={() => {}}
                  value={item?.bookingPrice * item?.bookingQty || ""}
                  dataIndex={i}
                  readOnly
                />

                {/* Note Details */}
                <Textinput
                  placeholder="Note"
                  type="text"
                  name="noteDetails"
                  register={() => {}}
                  value={item.noteDetails}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />

                {/* Delete Button */}
                <div className="pt-1">
                  <Button
                    onClick={() => removeField(i)}
                    className="btn-xs btn-center rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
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
                type="text"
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
    </div>
  );
};

export default SalesBookingForm;
