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
import { Link, useNavigate, useParams } from "react-router-dom";
// Services
import ProductService from "@/services/ProductService";
import UnitService from "@/services/UnitService";
import DealerService from "@/services/DealerService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LbSalesReturnService from "@/services/LbSalesReturnService";
import LbOrderService from "@/services/LbOrderService";
import Loading from "../../components/Loading";
import { getErrorMessage } from "@/lib/errorEnvelope";

const LbSalesReturnUpdate = () => {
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
  const [categoryId, setCategoryId] = useState("");
  const [returnPurpose, setReturnPurpose] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [totalReturnAmount, setTotalReturnAmount] = useState("");
  const [discount, setDiscount] = useState("");
  const [note, setNote] = useState("");
  const [isLabourBill, setIsLabourBill] = useState("");
  // NEW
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
      rBagQty: "",
      note: "",
    },
  ]);

  // useEffect(() => {
  //   let localTotal = returnList.reduce(
  //     (acc, curr) => acc + parseFloat(curr?.rQty) * parseFloat(curr?.salePrice),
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

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const uniData = await new UnitService().getAll();
      const orderData = await new LbOrderService().getFReOrderList();
      const dealData = await new DealerService().getLiveBirdDealList();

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
      categoryId,
      saleId,
      dealerId,
      returnPurpose,
      totalReturnAmount,
      discount,
      invoiceDate: dayjs(invoiceDate).format("YYYY-MM-DD"),
      returnDate: dayjs(returnDate).format("YYYY-MM-DD"),
      note,
      isLabourBill,
      isKgSalable,
      status,
      // sales_return_details: returnList
      //   ?.filter((item) => item?.rQty && item.salePrice)
      //   ?.map((item) => ({
      //     productId: item?.productId || "",
      //     unitId: item?.unitId || "",
      //     unitName: item?.unit?.name || "",
      //     tradePrice: item?.tradePrice || 0,
      //     salePrice: item?.salePrice || 0,
      //     qty: item?.qty || 0,
      //     pcsQty: item?.pcsQty || 0,
      //     // rQty: item?.rQty || 0,
      //     // false হলে KG return 0
      //     rQty: isKgSalable ? Number(item?.rQty || 0) : 0,
      //     rPcsQty: item?.rPcsQty || 0,
      //     discount: item?.discount || "",
      //     note: item?.note || "",
      //   })),
      sales_return_details: returnList
        ?.filter((item) => {
          if (!item?.salePrice) return false;

          return isKgSalable
            ? Number(item?.rQty || 0) > 0
            : Number(item?.rPcsQty || 0) > 0;
        })
        ?.map((item) => ({
          productId: item?.productId || "",
          unitId: item?.unitId || "",
          unitName: item?.unit?.name || "",
          tradePrice: item?.tradePrice || 0,
          salePrice: item?.salePrice || 0,
          qty: item?.qty || 0,
          pcsQty: item?.pcsQty || 0,

          rQty: isKgSalable ? Number(item?.rQty || 0) : 0,

          rPcsQty: item?.rPcsQty || 0,

          discount: item?.discount || "",
          note: item?.note || "",
        })),
      _method: "PUT",
    };

    console.log(payload);

    try {
      await new LbSalesReturnService().update(id, payload);

      const msg = "Bird Sales Return Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/lb-sales-returns");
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
      const data = await new LbSalesReturnService().getOne(id);

      setDetails(data);

      setSaleId(data?.feed?.id);
      setDealerId(data?.dealer?.id);
      setCategoryId(data?.category?.id);
      setReturnPurpose(data?.returnPurpose);
      setInvoiceDate(data?.invoiceDate);
      setReturnDate(data?.returnDate);
      setTotalReturnAmount(data?.totalReturnAmount);
      setDiscount(data?.discount);
      setNote(data?.note || "");
      setIsLabourBill(data?.isLabourBill);
      setStatus(data?.status);

      // NEW
      const rawIsKgSalable = data?.isKgSalable ?? data?.feed?.isKgSalable;

      const orderIsKgSalable =
        rawIsKgSalable === undefined || rawIsKgSalable === null
          ? true
          : typeof rawIsKgSalable === "string"
            ? ["true", "1"].includes(rawIsKgSalable.toLowerCase())
            : Boolean(rawIsKgSalable);

      setIsKgSalable(orderIsKgSalable);

      // Map through sales_orders to set productId and unitId for each booking item
      const updatedReturnList = data?.sales_return_details?.map(
        (orderreturn) => ({
          ...orderreturn,
          productId: orderreturn?.product?.id || "",
          unitId: orderreturn?.unit?.id || "",
          unitName: orderreturn?.unit?.name || "",
          qty: orderreturn?.qty || 0,
          // rQty: orderreturn?.rQty || 0,
          // KG Salable false হলে always 0
          rQty: orderIsKgSalable ? orderreturn?.rQty || 0 : 0,

          // PCS same
          rPcsQty: orderreturn?.rPcsQty || 0,
        }),
      );
      setReturnList(updatedReturnList || []);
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

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    const newList = returnList.map((item, i) => {
      if (i === index) {
        let updatedItem = { ...item, [name]: value };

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
        <Link to="/lb-sales-returns">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Sales Returns </h4>

      <div className="my-4 grid grid-cols-6 gap-2 rounded-xl border-[1px] border-primary-500 p-4 shadow-neutral-400">
        <div>
          <Select
            label="Select O ID"
            placeholder="Sales Order"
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
      <h5 className="my-2">Update Return Items</h5>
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
              <p>({item?.pcsQty} pcs)</p>
            </div>

            <div>
              <Textinput
                placeholder="R Qty(KG)"
                type="number"
                name="rQty"
                register={() => {}}
                value={item.rQty}
                dataIndex={i}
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
                dataIndex={i}
                value={item.rPcsQty}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>
            <div>
              <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                // value={item?.salePrice * item?.rQty}
                value={
                  isKgSalable
                    ? (Number(item?.salePrice) || 0) * (Number(item?.rQty) || 0)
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
        <Button className="btn-primary my-2" type="submit" isLoading={loading}>
          Update
        </Button>
      </div>
    </form>
  );
};

export default LbSalesReturnUpdate;
