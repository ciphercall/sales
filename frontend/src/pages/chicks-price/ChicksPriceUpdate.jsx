import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
// For alert
import { toast } from "react-toastify";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";

import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";

// Services
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import ChicksPriceService from "@/services/ChicksPriceService";
import DealerService from "@/services/DealerService";

import { Link, useNavigate, useParams } from "react-router-dom";
import Loading from "../../components/Loading";
import { getErrorMessage } from "@/lib/errorEnvelope";

const ChicksPriceUpdate = () => {
  const navigate = useNavigate();
  // Route params
  const params = useParams();
  const id = params.id;
  const dispatch = useDispatch();
  const [details, setDetails] = useState(null);

  // Supplementary states
  const [dealers, setDealers] = useState([]);

  //priceDetails
  const [products, setProducts] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  // State declarations
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form fields
  const [dealerId, setDealerId] = useState("");
  const [outDealerName, setOutDealerName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [validityDate, setValidityDate] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const [totalAQty, setTotalAQty] = useState(0);
  const [totalFQty, setTotalFQty] = useState(0);

  const [chicksPriceList, setChicksPriceList] = useState([
    {
      productId: "",
      qty: "",
      dailyPriceId: "",
      dPrice: "",
      cPrice: "",
    },
  ]);

  // Load supplements
  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const proData = await new ProductService().getApproveChicksProducts();
      const chiData = await new ChildCategoryService().getChicksChildCateList();
      console.log("proData:", proData); // ✅ debug
      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
      }));

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setDealers(deals);
      setProducts(pros);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    const init = async () => {
      await getSupplements();
      await getOne(id);
    };
    init();

    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError("");
    setValMsgs({});

    setLoading(true);

    const payload = {
      dealerId,
      outDealerName,
      phone,
      date,
      validityDate,
      note,
      status,
      price_details: chicksPriceList?.map((item) => ({
        productId: item?.productId || "",
        qty: item?.qty || 0,
        dailyPriceId: item?.dailyPriceId || "",
        dPrice: item?.dPrice || 0,
        cPrice: item?.cPrice || 0,
      })),
      _method: "PUT",
    };

    console.log(payload);
    try {
      await new ChicksPriceService().update(id, payload);
      const msg = "Chicks Price Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/chicks-price");
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false);
    }
  };

  async function getOne(id) {
    setReadLoading(true);

    try {
      const data = await new ChicksPriceService().getOne(id);

      setDetails(data);

      setDealerId(data?.dealer?.id);
      setDate(data?.date);
      setValidityDate(data?.validityDate);
      setOutDealerName(data?.outDealerName);
      setPhone(data?.phone);
      setNote(data?.note);
      setStatus(data?.status);
      const updatedProList = data?.price_details?.map((price) => ({
        ...price,
        productId: price?.product?.id || "",
        qty: price?.qty || "",
        dailyPriceId: price?.dailyPriceId || "",
        dPrice: price?.dPrice || "",
        cPrice: price?.cPrice || "",
      }));
      setChicksPriceList(updatedProList || []);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  const addNewField = () => {
    setChicksPriceList([
      ...chicksPriceList,
      {
        productId: "",
        qty: "",
        dailyPriceId: "",
        dPrice: "",
        cPrice: "",
      },
    ]);
  };

  const removeField = (index) => {
    const updatedList = [...chicksPriceList];
    updatedList.splice(index, 1);
    setChicksPriceList(updatedList);
  };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    // Prevent selecting duplicate productId
    if (name === "productId" && value) {
      const isDuplicate = chicksPriceList.some(
        (item, idx) => idx !== index && item.productId === value,
      );

      if (isDuplicate) {
        toast.error("This product has already been selected.");
        return; // stop update if duplicate
      }
    }

    // Update the field value
    const updatedList = chicksPriceList.map((item, i) => {
      if (i === index) {
        return {
          ...item,
          [name]: value || "",
        };
      }
      return item;
    });

    setChicksPriceList(updatedList);
  };

  if (readLoading) return <Loading />;

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleUpdate}
    >
      <div className="flex justify-end">
        <Link to="/chicks-price">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Chicks Price </h4>
      <div className="my-4 grid grid-cols-1 gap-2 rounded-xl border-[1px] border-primary-500 p-4 text-center shadow-neutral-400 sm:grid-cols-2 md:grid-cols-5 lg:grid-cols-5 xl:grid-cols-5">
        <div className="">
          <label className="form-label">Dealer</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            placeholder="Select Dealer"
            options={dealers}
            value={dealers.find((d) => d.value === dealerId)}
            onChange={(option) => setDealerId(option ? option.value : "")}
            isClearable
          />
        </div>

        <Textinput
          label="Out Dealer Name"
          placeholder="Out Dealer Name"
          type="text"
          value={outDealerName}
          onChange={(e) => setOutDealerName(e.target.value)}
        />
        <Textinput
          label="phone"
          placeholder="Phone"
          type="text"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Textinput
          label="Date"
          placeholder="Date"
          type="date"
          value={date}
          required
          onChange={(e) => setDate(e.target.value)}
        />
        {/* <Textinput
          label='Validity Date'
          placeholder='Validity Date'
          type='date'
          value={validityDate}
          required
          onChange={(e) => setValidityDate(e.target.value)}
        /> */}
        <Textarea
          label="Note"
          placeholder="Enter any note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="flex w-full flex-col gap-1 rounded border border-primary-500 p-3 md:w-[100%]">
        <h5 className="my-2">Add Items</h5>

        {/* Header */}
        <div>
          {/* <div className='p-4 border-[1px] border-primary-500 grid grid-cols-2 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-8 gap-2 text-white text-center bg-primary-500'> */}
          <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-7 md:grid-cols-7 lg:grid-cols-7">
            {" "}
            <div className="col-span-2">Product</div>
            {/* <div>DailyPriceId</div> */}
            <div>D Price</div>
            <div>Qty</div>
            <div>C Price</div>
          </div>

          {/* Rows */}
          {chicksPriceList.map((item, i) => (
            <div
              key={i}
              // className='p-2 grid grid-cols-2 sm:grid-cols-7 md:grid-cols-9 lg:grid-cols-8 gap-4 border-b-[1px] border-primary-500'
              className="grid grid-cols-2 gap-4 border-b-[1px] border-primary-500 p-2 sm:grid-cols-7 md:grid-cols-7 lg:grid-cols-7"
            >
              {/* Product Select */}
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
                    const updatedList = [...chicksPriceList];
                    updatedList[i] = {
                      ...updatedList[i],
                      productId: selectedOption ? selectedOption.value : "",
                    };
                    setChicksPriceList(updatedList);
                  }}
                  isClearable
                  isDisabled
                />
              </div>
              {/* <div>
                <Textinput
                  placeholder="dailyPriceId"
                  type="text"
                  name="dailyPriceId"
                  register={() => {}}
                  value={item.dailyPriceId}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div> */}
              <div>
                <Textinput
                  placeholder="D Price"
                  type="number"
                  name="dPrice"
                  register={() => {}}
                  value={item.dPrice}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                  readonly
                />
              </div>
              <div>
                <Textinput
                  placeholder="Qty"
                  type="number"
                  name="qty"
                  register={() => {}}
                  value={item.qty}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>
              <div>
                <Textinput
                  placeholder="C Price"
                  type="number"
                  name="cPrice"
                  register={() => {}}
                  value={item.cPrice}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                />
              </div>
              <div className="pt-1">
                <Button
                  onClick={() => removeField(i)}
                  className="btn-xs btn-center rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                  icon="heroicons-outline:trash"
                />
              </div>
            </div>
          ))}
          <Button
            className="btn-sm btn-success-500 mt-2 bg-success-500"
            text="Add Item"
            onClick={() => addNewField()}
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

export default ChicksPriceUpdate;
