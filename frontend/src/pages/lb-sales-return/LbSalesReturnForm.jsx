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

import { Link, useNavigate } from "react-router-dom";
// Services

import ProductService from "@/services/ProductService";
import UnitService from "@/services/UnitService";
import DealerService from "@/services/DealerService";
import CategoryService from "@/services/CategoryService";

// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LbSalesReturnService from "@/services/LbSalesReturnService";
import LbOrderService from "@/services/LbOrderService";

import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

const BIRD_OPTION_ALL = { value: "all", label: "All", order: 1 };
const BIRD_OPTION_LIVE = { value: "2", label: "Live Bird", order: 2 };
const BIRD_OPTION_CULL = { value: "3", label: "Cull Bird", order: 3 };

const PermissionOptionRegister = ({ option, setOptions }) => {
  useEffect(() => {
    setOptions((prev) => {
      const exists = prev.some((item) => item.value === option.value);

      if (exists) return prev;

      return [...prev, option].sort((a, b) => a.order - b.order);
    });

    return () => {
      setOptions((prev) => prev.filter((item) => item.value !== option.value));
    };
  }, [option, setOptions]);

  return null;
};

const LbSalesReturnForm = () => {
  // Supplementary states
  const [saleOrders, setSaleOrders] = useState([]);
  const [saleOrder, setSaleOrder] = useState(null);

  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState(null);

  const [dealers, setDealers] = useState([]);

  //saleReturnDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [units, setUnits] = useState([]);

  const [allProduct, setAllProduct] = useState(null);
  console.log("allProduct", allProduct);
  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form States
  const [saleId, setSaleId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [returnPurpose, setReturnPurpose] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  // const [returnDate, setReturnDate] = useState('');
  const [returnDate, setReturnDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [totalReturnAmount, setTotalReturnAmount] = useState("");
  const [discount, setDiscount] = useState("");
  const [note, setNote] = useState("");
  const [isLabourBill, setIsLabourBill] = useState("");
  const [isKgSalable, setIsKgSalable] = useState(true);

  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [returnList, setReturnList] = useState([
    {
      productId: "",
      unitId: "",
      tradePrice: "",
      salePrice: "",
      qty: "",
      rQty: "",
      note: "",
    },
  ]);
  console.log("returnList", returnList);

  const navigate = useNavigate();

  // useEffect(() => {
  //   let localTotal = returnList.reduce(
  //     (acc, curr) =>
  //       acc + (Number(curr?.rQty) || 0) * (Number(curr?.salePrice) || 0),
  //     0,
  //   );
  //   if (!isNaN(localTotal)) {
  //     localTotal = Number(localTotal) - Number(discount);
  //     //setTotalReturnAmount(localTotal); // without round
  //     setTotalReturnAmount(Math.round(localTotal)); // round
  //   }
  // }, [returnList, discount]);

  useEffect(() => {
    let localTotal = returnList.reduce((acc, curr) => {
      const salePrice = Number(curr?.salePrice) || 0;

      // KG Salable previous calculation same
      const returnQty = isKgSalable
        ? Number(curr?.rQty) || 0
        : Number(curr?.rPcsQty) || 0;

      return acc + returnQty * salePrice;
    }, 0);

    if (!isNaN(localTotal)) {
      localTotal = Number(localTotal) - Number(discount);
      setTotalReturnAmount(Math.round(localTotal));
    }
  }, [returnList, discount, isKgSalable]);

  async function getSupplements(selectedCategoryId = "all") {
    try {
      const sendCategoryId =
        selectedCategoryId && selectedCategoryId !== "all"
          ? selectedCategoryId
          : "";

      const proData = await new ProductService().getApproveProList();
      const uniData = await new UnitService().getAll();

      const orderData = await new LbOrderService().getFReOrderList(
        sendCategoryId,
      );

      const dealData = await new DealerService().getLiveBirdDealList(
        sendCategoryId,
      );

      const optProducts = proData?.map((item, i) => ({
        label: item?.shortName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const unis = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const orders = orderData?.map((sr) => ({
        value: sr?.id,
        saleCategoryId: String(sr?.saleCategoryId || ""),
        label: sr?.hasApprovedReturn
          ? `❌ (Approved Return) (${sr?.feedId}-${sr?.invoiceDate}) ${sr?.dealer?.tradeName}(${sr?.dealer?.dealerCode})-${sr?.dealer?.phone}-${sr?.dealer?.zoneName}`
          : `(${sr?.feedId}-${sr?.invoiceDate}) ${sr?.dealer?.tradeName}(${sr?.dealer?.dealerCode})-${sr?.dealer?.phone}-${sr?.dealer?.zoneName}`,
        isDisabled: sr?.hasApprovedReturn,
        customColor: sr?.hasApprovedReturn ? "red" : "black",
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      setProducts(optProducts || []);
      setAllProduct(proData || []);
      setUnits(unis || []);
      setSaleOrders(orders || []);
      setDealers(deals || []);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    // getSupplements();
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
    if (!categories.length) {
      setCategoryId("");
      return;
    }

    const selectedExists = categories.some((cat) => cat.value === categoryId);

    if (!selectedExists) {
      setCategoryId(categories[0].value);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (!categoryId) return;

    getSupplements(categoryId);
  }, [categoryId]);

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      const payload = {
        categoryId,
        saleId,
        dealerId,
        returnPurpose,
        totalReturnAmount,
        discount,
        invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
        // returnDate: dayjs(returnDate).format('YYYY-MM-DD'),
        returnDate,
        note,
        isLabourBill,
        isKgSalable,
        // sales_return_details: returnList?.filter(
        //   (item) => Number(item?.rQty) > 0 && item.salePrice,
        // ),
        sales_return_details: returnList?.filter((item) => {
          if (!item.salePrice) return false;

          return isKgSalable
            ? Number(item?.rQty || 0) > 0
            : Number(item?.rPcsQty || 0) > 0;
        }),
      };

      //console.log('return List:', returnList);
      //console.log('Payload:', payload);

      await new LbSalesReturnService().create(payload);
      const msg = "Lb Sales Return created!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/lb-sales-returns");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Something went wrong!",
      );
      console.log(err);
    }
    setLoading(false);
  }

  //order data save to get return page
  const handleOrderSelect = async (e) => {
    const selectedSaleId = e.target.value;
    setSaleId(selectedSaleId);

    if (!selectedSaleId) {
      toast.error("Please select a valid Sales Order.");
      return;
    }

    try {
      const sale = await new LbOrderService().getFeedOrderById(selectedSaleId);
      console.log("Order Data:", sale);

      setDealerId(sale.dealer?.id || "");
      setInvoiceDate(sale?.invoiceDate);

      const rawIsKgSalable = sale?.isKgSalable;

      const orderIsKgSalable =
        rawIsKgSalable === undefined || rawIsKgSalable === null
          ? true
          : typeof rawIsKgSalable === "string"
            ? ["true", "1"].includes(rawIsKgSalable.toLowerCase())
            : Boolean(rawIsKgSalable);

      setIsKgSalable(orderIsKgSalable);

      // Map order details to lbReturnList
      const detailOrderList = sale?.feed_details?.map((orderreturn) => {
        // Find the product in allProduct state using productId
        const product = allProduct.find(
          (p) => p.id === orderreturn?.product?.id,
        );
        // const sizeOrWeight = product?.sizeOrWeight || 1; // Default to 1 to avoid division by zero

        return {
          productId: orderreturn?.product?.id || "",
          unitId: orderreturn?.unit?.id || "",
          unitName: orderreturn?.unit?.name || "",
          tradePrice: orderreturn?.tradePrice || "",
          salePrice: orderreturn?.salePrice || "",
          qty: orderreturn?.qty || "",
          pcsQty: orderreturn?.pcsQty || "",
          // numOfBag: orderreturn?.qty ? orderreturn?.qty / sizeOrWeight : "",
          //rQty: "",
          rQty: orderIsKgSalable ? "" : 0,
          rPcsQty: "",
          note: "",
        };
      });

      setReturnList(detailOrderList || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Failed to load order!",
      );
      console.error(err);
    }
  };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    const newList = returnList.map((item, i) => {
      if (i === index) {
        const updatedItem = { ...item, [name]: value };

        if (name === "rQty") {
          if (Number(value) > Number(item.qty)) {
            toast.error("Return KG cannot exceed sold KG!");
            updatedItem.rQty = item.qty || "";
          }
        }

        if (name === "rPcsQty") {
          if (Number(value) > Number(item.pcsQty)) {
            toast.error("Return PCS cannot exceed sold PCS!");
            updatedItem.rPcsQty = item.pcsQty || "";
          }
        }

        return updatedItem;
      }

      return item;
    });

    setReturnList(newList);
  };

  return (
    <>
      <Renderer permissions={[permissions.liveBirdSalesReturn.all]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_ALL}
          setOptions={setCategories}
        />
      </Renderer>

      <Renderer permissions={[permissions.liveBirdSalesReturn.live]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_LIVE}
          setOptions={setCategories}
        />
      </Renderer>

      <Renderer permissions={[permissions.liveBirdSalesReturn.cull]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_CULL}
          setOptions={setCategories}
        />
      </Renderer>
      <form
        className="text-base text-slate-600 dark:text-slate-300"
        onSubmit={handleCreate}
      >
        <div className="flex justify-end">
          <Link to="/lb-sales-returns">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500"
            />
          </Link>
        </div>
        <h4 className="">Create Lb Sales Return</h4>
        <div className="my-4 grid grid-cols-7 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400">
          <div className="">
            <label className="form-label">Category</label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              placeholder="Category"
              options={categories}
              value={
                categories.find((c) => c.value === String(categoryId)) || null
              }
              onChange={(selectedOption) => {
                const value = selectedOption ? selectedOption.value : "";

                setCategoryId(value);
                setSaleId("");
                setSaleOrder(null);
                setDealerId("");
                setInvoiceDate("");
                if (sale?.saleCategoryId) {
                  setCategoryId(String(sale.saleCategoryId));
                }
                setReturnList([]);
              }}
              isClearable={false}
              isDisabled={!categories.length}
              required
            />
          </div>
          <div className="">
            <label className="form-label">Select Order ID</label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              placeholder="Select O ID"
              options={saleOrders}
              value={saleOrders.find((item) => item.value === saleId) || null}
              onChange={(selectedOption) => {
                setSaleOrder(selectedOption);

                if (selectedOption?.saleCategoryId && categoryId === "all") {
                  setCategoryId(String(selectedOption.saleCategoryId));
                }
                handleOrderSelect({
                  target: { value: selectedOption?.value },
                });
              }}
              isSearchable={true}
            />
          </div>
          <div className="">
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
              //disabled={supLoading}
              isDisabled={true}
              required
            />
          </div>
          <Textinput
            label="Return Purpose"
            placeholder="Return Purpose"
            type="text"
            value={returnPurpose}
            onChange={(e) => setReturnPurpose(e.target.value)}
            required
          />
          <Textinput
            label="Invoice Date"
            placeholder="Invoice Date"
            type="date"
            value={invoiceDate}
            onChange={(e) => setInvoiceDate(e.target.value)}
            required
            readonly
          />
          <Textinput
            label="Return Date"
            placeholder="Return Date"
            type="date"
            value={returnDate}
            // onChange={(e) => setReturnDate(e.target.value)}
            required
          />
          {/* <Select
          label="Is Labour Bill"
          placeholder="select Option"
          options={[
            {
              label: "Company",
              value: "Company",
            },
            { label: "Dealer", value: "Dealer" },
            { label: "Wrong Posting", value: "Wrong Posting" },
            {
              label: "None of Above",
              value: "None of Above",
            },
          ]}
          value={isLabourBill}
          onChange={(e) => setIsLabourBill(e.target.value)}
          required
        /> */}
          <Textarea
            label="Note"
            placeholder="Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="mb-3 flex items-center">
            <Checkbox
              label="KG Salable"
              type="checkbox"
              value={isKgSalable}
              onChange={() => {}}
              activeClass="outline-1 outline-primary-500 bg-primary-500"
              disabled
            />
          </div>
        </div>

        <h4 className="my-2">Add Return Items</h4>
        <div>
          <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-11">
            <div className="col-span-2">Product</div>
            <div className="">Unit</div>
            <div className="">Tr Price</div>
            <div className="">S Price</div>
            <div className="">S Qty(KG)</div>
            <div className="">S Qty(Pcs)</div>
            <div className="">R Qty(KG)</div>
            <div className="">R Qty(Pcs)</div>
            <div className="">Tl Price</div>
            <div className="">Note</div>
          </div>

          {returnList.map((item, i) => (
            <div
              className="grid grid-cols-2 gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-11"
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
                    const updatedList = [...returnList];
                    updatedList[i] = {
                      ...updatedList[i],
                      productId: selectedOption ? selectedOption.value : "",
                    };
                    setReturnList(updatedList);
                  }}
                  isClearable
                  //disabled={supLoading}
                  isDisabled={true}
                  required
                />
              </div>
              <div>
                <Textinput
                  placeholder="Unit"
                  type="text"
                  //name='unitId'
                  name="unitName"
                  register={() => {}}
                  dataIndex={i}
                  // value={item.unitId}
                  value={item?.unitName}
                  onChange={(e) => handleFieldChange(e, i)}
                  required
                  readonly
                />
              </div>
              <div>
                <Textinput
                  placeholder="Tr Price"
                  type="number"
                  name="tradePrice"
                  register={() => {}}
                  value={item.tradePrice}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                  readonly
                  required
                />
              </div>
              <div>
                <Textinput
                  placeholder="S Price"
                  type="number"
                  name="salePrice"
                  register={() => {}}
                  value={item.salePrice}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                  readonly
                  required
                />
              </div>
              <div>
                <Textinput
                  placeholder="S Qty"
                  type="number"
                  name="qty"
                  register={() => {}}
                  value={item.qty}
                  kg
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                  required
                  readonly
                />
              </div>
              <div>
                <Textinput
                  placeholder="S Qty(Pcs)"
                  type="number"
                  name="pcsQty"
                  register={() => {}}
                  value={item.pcsQty}
                  dataIndex={i}
                  required
                  readonly
                />
              </div>

              <div>
                <Textinput
                  placeholder="R Qty(KG)"
                  type="number"
                  name="rQty"
                  register={() => {}}
                  value={item.rQty}
                  onChange={(e) => handleFieldChange(e, i)}
                  required
                />
              </div>
              <div>
                <Textinput
                  placeholder="R Qty(Pcs)"
                  type="number"
                  name="rPcsQty"
                  register={() => {}}
                  value={item.rPcsQty}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>

              <div>
                <Textinput
                  placeholder="Tl Price"
                  name="totalPrice"
                  register={() => {}}
                  // value={
                  //   (Number(item?.salePrice) || 0) * (Number(item?.rQty) || 0)
                  // }
                  value={
                    isKgSalable
                      ? (Number(item?.salePrice) || 0) *
                        (Number(item?.rQty) || 0)
                      : (Number(item?.salePrice) || 0) *
                        (Number(item?.rPcsQty) || 0)
                  }
                  dataIndex={i}
                />
              </div>

              <div>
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
            </div>
          ))}
        </div>
        <br></br>
        <div className="flex justify-end gap-4">
          <div className="">
            <Textinput
              label="Discount(Received)"
              placeholder="Discount"
              type="text"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              //required
            />
            <Textinput
              label="Total Return Amount"
              placeholder="Total Return Amount"
              type="text"
              className="text-xl font-bold"
              value={totalReturnAmount}
              readonly
            />
          </div>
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
            Create Lb Sales Return
          </Button>
        </div>
      </form>
    </>
  );
};

export default LbSalesReturnForm;
