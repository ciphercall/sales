import React, { useState, useMemo, useEffect } from "react";
import Select2 from "react-select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { toast } from "react-toastify";

// Services
import DealerService from "@/services/DealerService";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import ChicksPriceService from "@/services/ChicksPriceService";
import ChicksDailyPriceService from "@/services/ChicksDailyPriceService";
import dayjs from "dayjs";

const FormChicksPrice = ({ onSuccess, onClose }) => {
  // Supplementary states
  const [dealers, setDealers] = useState([]);
  const [products, setProducts] = useState([]);
  const [cDPrices, setCDPrices] = useState([]);
  const [latestByProduct, setLatestByProduct] = useState({});
  // Form States
  const [dealerId, setDealerId] = useState("");
  const [outDealerName, setOutDealerName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [note, setNote] = useState("");
  const [isOutsideDealer, setIsOutsideDealer] = useState(false);

  const [chicksPriceList, setChicksPriceList] = useState([
    {
      productId: "",
      qty: "",
      dailyPriceId: "",
      dailyPriceDate: "",
      dPrice: "",
      cPrice: "",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  // Fetch dropdown data
  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const proData = await new ProductService().getApproveChicksProducts();

      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
      }));

      setDealers(deals);
      setProducts(pros);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load data");
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  const selectedProductIds = useMemo(
    () => chicksPriceList.map((item) => item.productId).filter(Boolean),
    [chicksPriceList],
  );

  // const handleFieldChange = (e, index) => {
  //   const { name, value } = e.target;

  //   // Prevent duplicate product selection
  //   if (name === "productId" && value) {
  //     const isDuplicate = chicksPriceList.some(
  //       (item, idx) => idx !== index && item.productId === value,
  //     );
  //     if (isDuplicate) {
  //       toast.error("This product has already been selected.");
  //       return;
  //     }
  //   }

  //   const updatedList = chicksPriceList.map((item, i) =>
  //     i === index ? { ...item, [name]: value } : item,
  //   );
  //   setChicksPriceList(updatedList);
  // };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    if (name === "productId" && value) {
      const isDuplicate = chicksPriceList.some(
        (item, idx) => idx !== index && item.productId === value,
      );
      if (isDuplicate) {
        toast.error("This product has already been selected.");
        return;
      }
    }

    const updatedList = chicksPriceList.map((item, i) => {
      if (i !== index) return item;

      const next = { ...item, [name]: value };

      if (name === "productId") {
        const info = latestByProduct[String(value)];
        if (info) {
          next.dailyPriceId = info.dailyPriceId || "";
          next.dailyPriceDate = info.date || "";
          next.dPrice = info.salePrice || "";
        } else {
          next.dailyPriceId = "";
          next.dailyPriceDate = "";
          next.dPrice = "";
          toast.warn("No latest approved price found for this product.");
        }
      }

      return next;
    });

    setChicksPriceList(updatedList);
  };

  const addNewField = () => {
    setChicksPriceList([
      ...chicksPriceList,
      {
        productId: "",
        qty: "",
        dailyPriceId: "",
        dailyPriceDate: "",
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

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        //dealerId,
        dealerId: isOutsideDealer ? null : dealerId,
        //outDealerName,
        //phone,
        outDealerName: isOutsideDealer ? outDealerName : null,
        phone: isOutsideDealer ? phone : null,
        date,
        note,
        price_details: chicksPriceList,
      };

      await new ChicksPriceService().create(payload);
      const msg = "Chicks Price created successfully!";
      setSuccess(msg);
      toast.success(msg);
      if (onSuccess) onSuccess(); // Refresh parent list
      //if (onClose) onClose(); // Close modal
      // ✅ Reset form for new entry
      resetForm();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Something went wrong!");
      setError(err?.response?.data?.message || "Something went wrong!");
    }
    setLoading(false);
  }

  // ✅ Reset the form fields
  function resetForm() {
    setDealerId("");
    setOutDealerName("");
    setPhone("");
    setNote("");
    setIsOutsideDealer(false);
    setChicksPriceList([
      {
        productId: "",
        qty: "",
        dailyPriceId: "",
        dPrice: "",
        cPrice: "",
      },
    ]);
    setSuccess(""); // ✅ Clear success message
    setError(""); // ✅ Clear error message
  }

  useEffect(() => {
    if (isOutsideDealer) {
      setDealerId("");
    } else {
      setOutDealerName("");
      setPhone("");
    }
  }, [isOutsideDealer]);

  useEffect(() => {
    (async () => {
      try {
        const rows =
          await new ChicksDailyPriceService().getLatestApprovedPrices();
        const m = {};
        rows.forEach((r) => {
          const key = String(r.pId);
          m[key] = {
            dailyPriceId: r.dailyPriceId ?? null,
            salePrice: r.salePrice ?? "",
            date: r.date ?? null,
          };
        });
        setLatestByProduct(m);
      } catch (e) {
        console.error(e);
        toast.error("Failed to load latest daily prices");
      }
    })();
  }, []);

  return (
    <form onSubmit={handleSubmit}>
      {/* <h4 className='mb-4'>Add Chicks Price</h4> */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        {/* Outside Dealer Checkbox (full width) */}
        <div className="col-span-1 flex items-center gap-2 md:col-span-4">
          <input
            type="checkbox"
            id="outsideDealer"
            checked={isOutsideDealer}
            onChange={(e) => setIsOutsideDealer(e.target.checked)}
          />
          <label htmlFor="outsideDealer" className="text-sm font-medium">
            Outside Dealer
          </label>
        </div>

        {/* Conditional Fields Based on Outside Dealer */}
        {!isOutsideDealer ? (
          <div className="col-span-1 md:col-span-2">
            <label className="form-label">Dealer</label>
            {/* <Select2
              className='react-select'
              classNamePrefix='select'
              placeholder='Select Dealer'
              options={dealers}
              value={dealers.find((d) => d.value === dealerId || null)}
              onChange={(option) => setDealerId(option?.value || '')}
              isClearable
              required
            /> */}

            <Select2
              className="react-select"
              classNamePrefix="select"
              placeholder="Select Dealer"
              options={dealers}
              value={
                dealerId ? dealers.find((d) => d.value === dealerId) : null
              } // ✅ force null if empty
              onChange={(option) => setDealerId(option ? option.value : "")}
              isClearable
              required
            />
          </div>
        ) : (
          <>
            <Textinput
              label="Out Dealer Name"
              placeholder="Out Dealer Name"
              type="text"
              value={outDealerName}
              onChange={(e) => setOutDealerName(e.target.value)}
              required
              className="col-span-1 md:col-span-2"
            />
            <Textinput
              label="Phone"
              placeholder="Phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="col-span-1 md:col-span-2"
            />
          </>
        )}

        {/* Date Fields */}
        <Textinput
          label="Date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="col-span-1 md:col-span-2"
        />

        {/* Note Field */}
        <Textarea
          label="Note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Enter notes..."
          className="col-span-1 md:col-span-4"
        />
      </div>

      <div className="my-4">
        <h5 className="mb-2 text-lg font-semibold">Add Items</h5>

        {/* Header Row */}
        {/* <div className='hidden md:grid grid-cols-7 gap-2 font-medium text-sm text-center mb-1 px-2'> */}
        <div className="mb-1 hidden grid-cols-7 gap-2 px-2 text-center text-sm font-medium md:grid">
          <div className="col-span-2">Product</div>
          <div>D Price Date</div>
          <div>D Price</div>
          <div>Qty</div>
          <div>C Price</div>
        </div>

        {chicksPriceList.map((item, i) => (
          <div
            key={i}
            // className='grid grid-cols-1 md:grid-cols-7 gap-2 items-center mb-2 border p-2 rounded'
            className="mb-2 grid grid-cols-1 items-center gap-2 px-2 md:grid-cols-7"
          >
            <div className="md:col-span-2">
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={products.filter(
                  (p) =>
                    !selectedProductIds.includes(p.value) ||
                    p.value === item.productId,
                )}
                name="productId"
                value={products.find((p) => p.value === item.productId) || null}
                onChange={(selectedOption) =>
                  handleFieldChange(
                    {
                      target: {
                        name: "productId",
                        value: selectedOption?.value || "",
                      },
                    },
                    i,
                  )
                }
                placeholder="Select Product"
              />
            </div>

            {/* <Textinput
              name="dailyPriceId"
              placeholder="Daily Price ID"
              value={item.dailyPriceId}
              onChange={(e) => handleFieldChange(e, i)}
              register={() => {}}
              disabled
            /> */}
            <Textinput
              name="dailyPriceDate"
              placeholder="Daily Price (Date)"
              value={item.dailyPriceDate}
              // onChange={(e) => handleFieldChange(e, i)}
              register={() => {}}
              disabled
              title="Latest approved daily price date"
            />
            <Textinput
              name="dPrice"
              placeholder="D Price"
              value={item.dPrice}
              onChange={(e) => handleFieldChange(e, i)}
              register={() => {}}
              disabled
              title="Auto-filled from latest approved daily price"
            />

            <Textinput
              name="qty"
              placeholder="Qty"
              value={item.qty}
              onChange={(e) => handleFieldChange(e, i)}
              register={() => {}}
            />
            <Textinput
              name="cPrice"
              placeholder="C Price"
              value={item.cPrice}
              onChange={(e) => handleFieldChange(e, i)}
              register={() => {}}
            />

            {/* Centered Delete Button */}
            <div className="flex justify-center">
              <Button
                onClick={() => removeField(i)}
                className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                icon="heroicons-outline:trash"
              />
            </div>
          </div>
        ))}

        <Button
          type="button"
          className="btn-sm mt-2 bg-green-600 text-white"
          text="Add Item"
          onClick={addNewField}
        />
      </div>

      {success && <Alert label={success} className="alert-success" />}
      {error && <Alert label={error} className="alert-danger" />}

      <div className="mt-4 flex justify-end gap-2">
        <Button
          type="button"
          className="btn-secondary"
          text="Cancel"
          onClick={onClose}
        />
        <Button
          type="submit"
          className="btn-primary"
          text="Save"
          isLoading={loading}
        />
      </div>
    </form>
  );
};

export default FormChicksPrice;
