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
import { Link, useNavigate, useParams } from "react-router-dom";
// Services
import ProductService from "@/services/ProductService.js";
import UnitService from "@/services/UnitService.js";
import DealerService from "@/services/DealerService.js";
// Redux
import { handleSidebarCollapsed } from "@/store/layout.js";
import { useDispatch } from "react-redux";
import FeedSalesReturnService from "@/services/FeedSalesReturnService.js";
import FeedOrderService from "@/services/FeedOrderService.js";
import Loading from "@/old/components/Loading.jsx";
import { getErrorMessage } from "@/lib/errorEnvelope";

const FeedSalesReturnUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;
  // Supplementary states
  const [saleOrders, setSaleOrders] = useState([]);
  const [saleOrder, setSaleOrder] = useState(null);
  const [dealers, setDealers] = useState([]);

  //saleReturnDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [units, setUnits] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [details, setDetails] = useState(null);

  // Form States
  const [saleId, setSaleId] = useState("");
  const [dealerId, setDealerId] = useState("");
  const [returnPurpose, setReturnPurpose] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [totalReturnAmount, setTotalReturnAmount] = useState("");
  const [discount, setDiscount] = useState("");
  const [note, setNote] = useState("");
  const [isLabourBill, setIsLabourBill] = useState("");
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
      rBagQty: "",
      note: "",
    },
  ]);

  useEffect(() => {
    let localTotal = returnList.reduce(
      (acc, curr) =>
        acc + parseFloat(curr?.rBagQty) * parseFloat(curr?.salePrice),
      0,
    );
    if (!isNaN(localTotal)) {
      localTotal = Number(localTotal) - Number(discount);
      //setTotalReturnAmount(localTotal); // without round
      setTotalReturnAmount(Math.round(localTotal)); // round
    }
  }, [returnList, discount]);

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const uniData = await new UnitService().getAll();
      const orderData = await new FeedOrderService().getFeedOrderList();
      const dealData = await new DealerService().getFeedDealList();

      const optProducts = proData?.map((item, i) => ({
        //label: item?.productName,
        label: item?.shortName,
        value: item?.id || i,
        cateId: item?.category?.id,
        sizeOrWeight: item?.sizeOrWeight,
      }));

      const unis = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const orders = orderData?.map((sr) => ({
        label: `(${sr?.feedId}) (${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}-${sr?.dealer?.phone}-${sr?.dealer?.zoneName} `,
        value: sr?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      setProducts(optProducts);
      setUnits(unis);
      setSaleOrders(orders);
      setDealers(deals);
    } catch (err) {
      console.log(err);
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

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    const payload = {
      // saleId: saleOrder?.value,
      categoryId: 5,
      saleId,
      dealerId,
      returnPurpose,
      totalReturnAmount,
      discount,
      invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
      returnDate: dayjs(returnDate).format("YYYY-MM-DD"),
      note,
      isLabourBill,
      status,
      sales_return_details: returnList
        ?.filter((item) => item?.rQty && item.salePrice)
        ?.map((item) => ({
          productId: item?.productId || "",
          unitId: item?.unitId || "",
          unitName: item?.unit?.name || "",
          tradePrice: item?.tradePrice || 0,
          salePrice: item?.salePrice || 0,
          qty: item?.qty || 0,
          rQty: item?.rQty || 0,
          discount: item?.discount || "",
          note: item?.note || "",
        })),
      _method: "PUT",
    };

    console.log(payload);

    try {
      await new FeedSalesReturnService().update(id, payload);

      const msg = "Feed Sales Return Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-feed-sales/feed-sales-returns");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false); // Stop loading regardless of success or failure
    }
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new FeedSalesReturnService().getOne(id);

      setDetails(data);

      setSaleId(data?.feed?.id);
      setDealerId(data?.dealer?.id);
      setReturnPurpose(data?.returnPurpose);
      setInvoiceDate(data?.invoiceDate);
      setReturnDate(data?.returnDate);
      setTotalReturnAmount(data?.totalReturnAmount);
      setDiscount(data?.discount);
      setNote(data?.note || "");
      setIsLabourBill(data?.isLabourBill);
      setStatus(data?.status);

      // Map through sales_orders to set productId and unitId for each booking item
      const updatedReturnList = data?.sales_return_details?.map(
        (orderreturn) => ({
          ...orderreturn,
          productId: orderreturn?.product?.id || "",
          unitId: orderreturn?.unit?.id || "",
          unitName: orderreturn?.unit?.name || "",
          bagQty: orderreturn?.bagQty || 0,
          rBagQty: orderreturn?.rBagQty || 0,
        }),
      );
      setReturnList(updatedReturnList || []);
      //setReturnList(data?.sales_return_details || []);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  function isDisabled(details, totalReturnAmount) {
    if (details) {
      return totalReturnAmount;
    }
    return false;
  }

  //with validation
  // const handleFieldChange = (e, index) => {
  //   const { name, value } = e.target;
  //   const newList = returnList.map((item, i) => {
  //     if (i === index) {
  //       if (name === 'rQty' && parseFloat(value) > parseFloat(item.qty)) {
  //         toast.error('Return quantity cannot be greater than sold quantity!');
  //         return { ...item, [name]: item.qty }; // Keep rQty as qty if exceeded
  //       }
  //       return { ...item, [name]: value };
  //     }
  //     return item;
  //   });
  //   setReturnList(newList);
  // };

  //rQtyBag to rQty with validation
  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    const newList = returnList.map((item, i) => {
      if (i === index) {
        let updatedItem = { ...item, [name]: value };

        if (name === "rBagQty") {
          const productData = products.find((p) => p.value === item.productId);
          const sizeOrWeight = productData?.sizeOrWeight || 1;
          updatedItem.rQty = (value * sizeOrWeight).toFixed(2);

          // Validate that rQty does not exceed qty
          if (parseFloat(updatedItem.rQty) > parseFloat(item.qty)) {
            toast.error("Return quantity cannot exceed sold quantity!");
            updatedItem.rBagQty = "";
            updatedItem.rQty = "";
          }
        }

        return updatedItem;
      }
      return item;
    });

    setReturnList(newList);
  };

  useEffect(() => {
    getOne(id);
  }, []);

  if (readLoading) return <Loading />;

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleUpdate}
    >
      <div className="flex justify-end">
        <Link to="/old-feed-sales/feed-sales-returns">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Feed Sales Returns </h4>

      <div className="my-4 grid grid-cols-7 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400">
        <div>
          <Select
            label="Select O ID"
            placeholder="Feed Order"
            options={saleOrders}
            value={saleId}
            onChange={(e) => setSaleId(e.target.value)}
            required
            disabled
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
          onChange={(e) => setReturnDate(e.target.value)}
          required
          disabled
        />
        <Select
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
        />
        <Textarea
          label="Note"
          placeholder="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <h4 className="my-2">Add Return Items</h4>
      <div>
        <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-11">
          <div className="col-span-2">Product</div>
          <div className="">Unit</div>
          <div className="">Tr Price</div>
          <div className="">S Price</div>
          <div className="">S Qty(KG)</div>
          <div className="">S Qty(Bag)</div>
          <div className="">R Qty(Bag)</div>
          <div className="">R Qty(KG)</div>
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
                value={products.find((p) => p.value === item.productId) || null}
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
                //value={item.unitId}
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
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
                readonly
              />
            </div>
            <div className="text-center text-sm">
              <p>({item?.bagQty} bags)</p>
            </div>
            {/* <div>
              <Textinput
                placeholder='R Qty'
                type='number'
                name='rQty'
                register={() => {}}
                value={item.rQty}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
              />
            </div>
            <div className='text-center text-sm'>
              <p>({item?.rBagQty} bags)</p>
            </div> */}
            <div>
              <Textinput
                placeholder="R Qty"
                type="number"
                name="rBagQty"
                register={() => {}}
                value={item.rBagQty}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
              />
            </div>
            <div className="text-center text-sm">
              <p>({item?.rQty} kg)</p>
            </div>
            <div>
              <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                value={item?.salePrice * item?.rBagQty}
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
        <Button className="btn-primary my-2" type="submit" isLoading={loading}>
          Update
        </Button>
      </div>
    </form>
  );
};

export default FeedSalesReturnUpdate;
