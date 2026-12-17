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
import Td from "@/old/components/ui/print-table/Td.jsx";

// Services
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductService from "@/services/ProductService.js";
import EggTransferService from "@/services/EggTransferService.js";
import SectorService from "@/services/SectorService.js";
import CategoryService from "@/services/CategoryService.js";
import SubCategoryService from "@/services/SubCategoryService.js";
import ChildCategoryService from "@/services/ChildCategoryService.js";
import EggStockService from "@/services/EggStockService.js";
import Loading from "@/old/components/Loading.jsx";
import { sectorLabel } from "@/services/SectorService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const EggTransferUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;

  // Supplementary states
  const [toStores, setToStores] = useState([]);

  //transferDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);

  //transferHead to fromStore state
  const [sectors, setSectors] = useState([]);
  const [fromStoreOptions, setFromStoreOptions] = useState([]);
  const [toStoreOptions, setToStoreOptions] = useState([]);

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");

  const [stockData, setStockData] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [details, setDetails] = useState(null);

  // Form States
  const [transferHead, setTransferHead] = useState("");
  const [trType, setTrType] = useState("");
  const [fromStore, setFromStore] = useState("");
  const [toStore, setToStore] = useState("");
  const [transportType, setTransportType] = useState("");
  const [driverName, setDriverName] = useState("");
  const [mobile, setMobile] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [date, setDate] = useState("");
  const [loadBy, setLoadBy] = useState("");
  const [note, setNote] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const [transferList, setTransferList] = useState([
    {
      productId: "",
      qty: "",
      transferFor: "",
      note: "",
    },
  ]);

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const secData = await new SectorService().getSecList();
      const secFData = await new SectorService().getSecList();

      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();

      //console.log('sectors receivePaymentModal:', secFData);
      secFData.forEach((secf, index) => {
        console.log(`Sector ${index}:`, secf);
      });

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
        childCateId: item?.childCategory?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      const secsF = secFData?.map((secf) => ({
        label: `${sectorLabel(secf)} (${!!Number(secf?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: secf.id,
        isSalesPoint: secf.isSalesPoint,
        isFarm: secf.isFarm,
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

      setProducts(optProducts);
      setToStores(secs);
      setSectors(secsF);
      setCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
  }, []);

  // transferHead to fromStore
  useEffect(() => {
    if (!sectors || !transferHead) return;

    let filteredSectors = [];
    if (transferHead === "Sales Point From") {
      filteredSectors = sectors.filter((sector) => sector.isSalesPoint === 1);
    } else if (transferHead === "Farm From") {
      filteredSectors = sectors.filter((sector) => sector.isSalesPoint === 0);
    }

    const options = filteredSectors.map((sector) => ({
      value: String(sector.value) || "undefined",
      label: sector.label || "Unknown Sector",
    }));

    setFromStoreOptions(options);
    console.log("From Store Options:", options);
  }, [transferHead, sectors]);

  // transferType to toStore
  useEffect(() => {
    if (!sectors || !trType) return;

    let filteredToSectors = [];
    if (trType === "Sales Point") {
      filteredToSectors = sectors.filter((sector) => sector.isSalesPoint === 1);
    } else if (trType === "Farm") {
      filteredToSectors = sectors.filter((sector) => sector.isSalesPoint === 0);
    }

    const options = filteredToSectors.map((sector) => ({
      value: String(sector.value) || "undefined",
      label: sector.label || "Unknown Sector",
    }));

    setToStoreOptions(options);
    console.log("To Store Options:", options);
  }, [trType, sectors]);

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    const payload = {
      transferHead,
      trType,
      fromStore,
      toStore,
      transportType,
      driverName,
      mobile,
      vehicleNo,
      date: dayjs(date).format("YYYY-MM-DD"),
      loadBy,
      note,
      status,
      details: transferList?.map((item) => ({
        productId: item?.productId || "",
        qty: item?.qty || 0,
        transferFor: item?.transferFor || "",
        note: item?.note || "",
      })),
      _method: "PUT",
    };

    console.log(payload);

    try {
      await new EggTransferService().update(id, payload);

      const msg = "Egg Transfer Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/old-egg-inventory/egg-transfers");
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
      const data = await new EggTransferService().getOne(id);

      setDetails(data);

      setTransferHead(data?.transferHead);
      setTrType(data?.trType);
      // setFromStore(data?.fromStore?.id || '');
      // setToStore(data.tStore?.id || '');
      setFromStore(data?.fromStore?.id ? String(data.fromStore.id) : "");
      setToStore(data?.tStore?.id ? String(data.tStore.id) : "");
      setTransportType(data?.transportType);
      setDriverName(data?.driverName);
      setMobile(data?.mobile);
      setVehicleNo(data?.vehicleNo);
      setDate(data?.date);
      setLoadBy(data?.loadBy);
      setNote(data?.note || "");
      setStatus(data?.status);
      const updatedTransferList = data?.details?.map((transfer) => ({
        ...transfer,
        productId: transfer?.product?.id || "",
      }));

      setTransferList(updatedTransferList || []);
      //setTransferList(data?.details || []);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  const addNewField = () => {
    setTransferList([
      ...transferList,
      {
        productId: "",
        qty: "",
        transferFor: "",
        note: "",
      },
    ]);
  };

  const removeField = (index) => {
    const newList = transferList.filter((item, i) => i !== index);
    setTransferList(newList);
  };

  // const handleFieldChange = (e, index) => {
  //   const { name, value } = e.target;
  //   const newList = transferList.map((item, i) => {
  //     if (i === index) {
  //       return { ...item, [name]: value };
  //     }
  //     return item;
  //   });
  //   setTransferList(newList);
  // };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    // Create a copy of the transferList array
    const newList = transferList.map((item, i) => {
      if (i === index) {
        // Update the specific field
        return { ...item, [name]: value || "" };
      }
      return item;
    });

    if (name === "productId") {
      // Find the selected product
      const selectedProduct = stockData.find(
        (item) => String(item.productId) === String(value),
      );

      // Update the stock field for the selected item
      newList[index].stock = selectedProduct?.closingBalance || 0;
    }

    // Update the state with the modified list
    setTransferList(newList);
  };

  //
  const handleQtyChange = (e, index) => {
    const { value } = e.target;
    const newList = [...transferList];

    // Retrieve stock for the selected product
    const selectedProduct = stockData.find(
      (item) => String(item.productId) === String(newList[index].productId),
    );
    const stock = selectedProduct?.closingBalance || 0;

    // Allow the input to be empty
    if (value === "") {
      newList[index].qty = ""; // Keep the field empty
    } else {
      // Parse value to a number for comparison
      const qty = parseFloat(value) || 0;

      // Validation: Ensure qty does not exceed stock
      if (qty > stock) {
        toast.error("Quantity cannot exceed stock!");
        newList[index].qty = stock; // Reset qty to stock value
      } else {
        newList[index].qty = qty; // Allow any valid quantity
      }
    }

    setTransferList(newList);
  };

  useEffect(() => {
    getOne(id);
  }, []);

  // Calculate total quantity
  const totalQty = transferList.reduce((sum, item) => {
    return sum + (parseFloat(item.qty) || 0);
  }, 0);

  //
  // Fetch stock data using selected sectorId (fromStore) and childCategoryId
  const fetchStockData = async () => {
    try {
      const data = await new EggStockService().getProductStocksByChildCategory({
        sectorId: fromStore,
        childCategoryId: childCategoryId,
      });
      if (data.length > 0) {
        setStockData(data);
        setError("");
      } else {
        setStockData([]);
        //setError('Stock Not Shown');
      }
    } catch (err) {
      setError("Error fetching data");
    }
  };

  useEffect(() => {
    if (fromStore && childCategoryId) {
      fetchStockData();
    }
  }, [fromStore, childCategoryId]);

  if (readLoading) return <Loading />;

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleUpdate}
    >
      <div className="flex justify-end">
        <Link to="/old-egg-inventory/egg-transfers">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Egg Transfer </h4>

      <div className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
          <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
            <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[70%]">
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-2">
                  <label className="form-label mb-0">Transfer Head</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Transfer Head"
                    options={[
                      { label: "Sales Point", value: "Sales Point From" },
                      { label: "Farm", value: "Farm From" },
                    ]}
                    value={transferHead}
                    onChange={(e) => setTransferHead(e.target.value)}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div className="col-span-4">
                  <label className="form-label mb-0">Transfer From</label>
                  <Select2
                    className="react-select whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Transfer From"
                    options={fromStoreOptions}
                    value={
                      fromStoreOptions.find(
                        (opt) => String(opt.value) === String(fromStore),
                      ) || null
                    }
                    onChange={(selectedOption) => {
                      if (selectedOption) {
                        setFromStore(selectedOption.value);
                      } else {
                        setFromStore(null);
                      }
                    }}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div className="col-span-2">
                  <label className="form-label mb-0">Transfer Type</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Transfer Type"
                    options={[
                      {
                        label: "Sales Point Transfer",
                        value: "Sales Point",
                      },
                      { label: "Farm Transfer", value: "Farm" },
                    ]}
                    value={trType}
                    onChange={(e) => setTrType(e.target.value)}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div className="col-span-4">
                  <label className="form-label mb-0">Transfer To</label>
                  <Select2
                    className="react-select whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Transfer To"
                    options={toStoreOptions}
                    value={
                      toStoreOptions.find(
                        (opt) => String(opt.value) === String(toStore),
                      ) || null
                    }
                    onChange={(selectedOption) => {
                      if (selectedOption) {
                        setToStore(selectedOption.value);
                      } else {
                        setToStore(null);
                      }
                    }}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="w-full">
                  <label className="form-label mb-0">Category</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Category"
                    options={categories}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div className="w-full">
                  <label className="form-label mb-0">SubCategory</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="SubCategory"
                    options={subcategories?.filter(
                      (sub) => sub?.cateId === parseInt(categoryId),
                    )}
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div className="w-full">
                  <label className="form-label mb-0">ChildCategory</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="ChildCategory"
                    options={childcategories?.filter(
                      (chi) => chi?.subCateId === parseInt(subCategoryId),
                    )}
                    value={childCategoryId}
                    onChange={(e) => setChildCategoryId(e.target.value)}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="form-label mb-0">Transfer Date</label>
                  <Textinput
                    className="whitespace-nowrap text-xs"
                    placeholder="Transfer Date"
                    classLabel="mb-1 text-sm text-gray-600 font-medium"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    disabled
                  />
                </div>
                <div className="w-full">
                  <label className="form-label mb-0">Transport Type</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Transport Type"
                    options={[
                      {
                        label: "By Track",
                        value: "By Track",
                      },
                      { label: "By PickUp", value: "By PickUp" },
                      { label: "By Van", value: "By Van" },
                      { label: "By Own", value: "By Own" },
                    ]}
                    value={transportType}
                    onChange={(e) => setTransportType(e.target.value)}
                    required
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div>
                  <label className="form-label mb-0">Driver Name</label>
                  <Textinput
                    className="whitespace-nowrap text-xs"
                    placeholder="Driver Name"
                    classLabel="mb-1 text-sm text-gray-600 font-medium"
                    type="text"
                    value={driverName}
                    onChange={(e) => setDriverName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="form-label mb-0">Mobile</label>
                  <Textinput
                    className="whitespace-nowrap text-xs"
                    placeholder="Mobile"
                    classLabel="mb-1 text-sm text-gray-600 font-medium"
                    type="text"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="form-label mb-0">Vehicle No</label>
                  <Textinput
                    className="whitespace-nowrap text-xs"
                    placeholder="Vehicle No"
                    classLabel="mb-1 text-sm text-gray-600 font-medium"
                    type="text"
                    value={vehicleNo}
                    onChange={(e) => setVehicleNo(e.target.value)}
                  />
                </div>
                <div className="w-full">
                  <label className="form-label mb-0">Load By</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Load By"
                    options={[
                      { label: "LoadBy Employee", value: "LoadBy Employee" },
                      {
                        label: "Contractor",
                        value: "Contractor",
                      },
                      { label: "Labour", value: "Labour" },
                      {
                        label: "Local Contractor",
                        value: "Local Contractor",
                      },
                      { label: "Local Labour", value: "Local Labour" },
                    ]}
                    value={loadBy}
                    onChange={(e) => setLoadBy(e.target.value)}
                    styles={{
                      container: (provided) => ({
                        ...provided,
                        width: "100%",
                      }),
                      singleValue: (provided) => ({
                        ...provided,
                        whiteSpace: "nowrap",
                      }),
                    }}
                  />
                </div>
                <div className="w-full">
                  <label className="form-label mb-0">Note</label>
                  <Textarea
                    classLabel="mb-0.5 text-sm text-gray-600 font-medium"
                    placeholder="Add any extra note here..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[30%]">
              <div className="w-full text-center text-gray-500" disabled>
                {/* {stockData.length > 0 && ( */}
                {stockData.length > 0 ? (
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className="text-primary-600">Product Name</th>
                        <th className="text-primary-600">Stock Qty</th>
                        <th className="text-primary-600">Lock Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stockData.map((item, index) => (
                        <tr key={index}>
                          {/* <Td>{item.productName}</Td>
                          <Td>{item.closingBalance}</Td>
                          <Td>{item.lockquantity}</Td> */}
                          <Td>
                            <span className="font-bold">
                              {item.productName}
                            </span>
                          </Td>
                          <Td>
                            <span className="font-bold">
                              {item.closingBalance}
                            </span>
                          </Td>
                          <Td>
                            <span className="font-bold">
                              {item.lockquantity}
                            </span>
                          </Td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-red-500">Stock Not Shown</p>
                )}
              </div>
            </div>
          </div>
        </div>
        <h4 className="my-2">Add Items</h4>
        <div>
          <div className="grid grid-cols-2 gap-2 border-[1px] border-primary-500 bg-primary-500 p-4 text-center text-white sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-7">
            <div className="col-span-2">Product</div>
            <div>Stock</div>
            <div>Qty</div>
            <div>Transfer For</div>
            <div>Note</div>
          </div>
          {transferList.map((item, i) => (
            <div
              className="grid grid-cols-2 gap-2 border-b-[1px] border-primary-500 p-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-7"
              key={i}
            >
              <div className="col-span-2">
                <Select2
                  className="react-select"
                  classNamePrefix="select"
                  // options={products?.filter(
                  //   (p) => p?.cateId === parseInt(categoryId)
                  // )}
                  options={products?.filter(
                    (p) => p?.childCateId === parseInt(childCategoryId),
                  )}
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
              {/* Stock Field */}
              <div>
                <Textinput
                  placeholder="Stock"
                  name="stock"
                  register={() => {}}
                  value={item?.stock || ""}
                  dataIndex={i}
                  readOnly
                  disabled
                />
              </div>
              {/* Quantity Field with Validation */}
              <div>
                <Textinput
                  placeholder="Qty"
                  type="number"
                  name="qty"
                  register={() => {}}
                  value={item.qty}
                  dataIndex={i}
                  onChange={(e) => handleQtyChange(e, i)} // Call new qty handler
                />
              </div>
              <div>
                <Select
                  placeholder="Transfer For"
                  value={item?.transferFor}
                  options={[
                    { label: "Production", value: "Production" },
                    { label: "Sale", value: "Sale" },
                  ]}
                  name="transferFor"
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                  register={() => {}}
                />
              </div>
              <div>
                <Textinput
                  placeholder="Note details here..."
                  type="text"
                  name="note"
                  register={() => {}}
                  value={item.note}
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
        <div className="flex justify-end gap-4">
          <div className="">
            <Textinput
              label="Total Qty"
              placeholder="Total Qty"
              type="text"
              className="text-xl font-bold"
              value={totalQty}
              readOnly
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
            Update
          </Button>
        </div>
      </div>
    </form>
  );
};

export default EggTransferUpdate;
