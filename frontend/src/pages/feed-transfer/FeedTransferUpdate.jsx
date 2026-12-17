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
import Td from "@/components/ui/print-table/Td";

// Services
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductService from "@/services/ProductService";
import SectorService from "@/services/SectorService";
import CategoryService from "@/services/CategoryService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
import FeedTransferService from "@/services/FeedTransferService";
import FeedStockService from "@/services/FeedStockService";
import LabourInfoService from "@/services/LabourInfoService";
import Loading from "../../components/Loading";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const FeedTransferUpdate = () => {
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

  const [feedStockData, setFeedStockData] = useState([]);
  const [labInfos, setLabInfos] = useState([]);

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
  const [isLabourBill, setIsLabourBill] = useState(false);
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
      noOfBag: 0,
      stock: "",
    },
  ]);

  //productName with stock
  useEffect(() => {
    try {
      const getProductData = async () => {
        const productWithStock =
          await new ProductService().getFeedProductsWithStock(
            parseInt(childCategoryId),
            fromStore,
          );

        const productOptions = productWithStock?.data?.map((item) => ({
          label: `${item.shortName} (${item.closingBalance})`,
          value: item?.id,
          stock: item.closingBalance,
        }));

        // Get currently selected product IDs
        const selectedProductIds = transferList
          .map((item) => item.productId)
          .filter(Boolean);

        // If there are selected products not in the current options, fetch them
        if (selectedProductIds.length > 0) {
          const selectedProductsNotInOptions = selectedProductIds.filter(
            (id) => !productOptions.some((opt) => opt.value === id),
          );

          if (selectedProductsNotInOptions.length > 0) {
            const productService = new ProductService();
            const additionalProducts = await Promise.all(
              selectedProductsNotInOptions.map(async (id) => {
                const product = await productService.getProductDetailsById(id);
                return {
                  label: `${product.shortName} (${product.closingBalance})`,
                  value: product.id,
                  stock: product.closingBalance,
                };
              }),
            );
            productOptions.push(...additionalProducts);
          }
        }

        setProducts(productOptions);
      };
      if (childCategoryId && fromStore) {
        getProductData();
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  }, [childCategoryId, fromStore, transferList]);

  //

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      // Use this for "Transfer From"
      const secFData = await new SectorService().getSectorFilterList();

      // Use this for "Transfer To"
      const secData = await new SectorService().getSecList();

      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      // const labData = await new LabourInfoService().getLabInfoList();

      //console.log('sectors receivePaymentModal:', secFData);
      secFData.forEach((secf, index) => {
        console.log(`Sector ${index}:`, secf);
      });

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
        childCateId: item?.childCategory?.id,
      }));

      // "From" (filterable)
      const secsF = secFData?.map((secf) => ({
        label: `${sectorLabel(secf)} (${!!Number(secf?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: secf.id,
        isSalesPoint: secf.isSalesPoint,
        isFarm: secf.isFarm,
      }));

      // "To" (complete list)
      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
        isSalesPoint: sec?.isSalesPoint,
        isFarm: sec?.isFarm,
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

      // const lbs = labData?.map((lab) => ({
      //   // label: lab?.labourName,
      //   label: ` ${lab?.labourName}-${lab?.name}`,
      //   value: lab?.id,
      // }));
      setProducts(optProducts);
      setSectors(secsF); // used in "From Store" logic
      setToStores(secs); // used in "To Store" logic
      setCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
      // setLabInfos(lbs);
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
      value: String(sector.value),
      label: sector.label,
    }));

    setFromStoreOptions(options);
  }, [transferHead, sectors]);

  // transferType to toStore

  useEffect(() => {
    if (!toStores || !trType) return;

    let filteredToSectors = [];

    if (trType === "Sales Point") {
      filteredToSectors = toStores.filter(
        (sector) =>
          sector.isSalesPoint === 1 &&
          String(sector.value) !== String(fromStore),
      );
    } else if (trType === "Farm") {
      filteredToSectors = toStores.filter(
        (sector) =>
          sector.isSalesPoint === 0 &&
          String(sector.value) !== String(fromStore),
      );
    }

    const options = filteredToSectors.map((sector) => ({
      value: String(sector.value),
      label: sector.label,
    }));

    setToStoreOptions(options);
  }, [trType, toStores, fromStore]);

  //loadBy selected
  // useEffect(() => {
  //   const fetchLabInfos = async () => {
  //     try {
  //       const labData = await new LabourInfoService().getLabInfoList();

  //       // Filter labInfos based on fromStore (depotId)
  //       const filteredLabInfos = labData?.filter((lab) => {
  //         return String(lab?.depotId) === String(fromStore);
  //       });

  //       const lbs = filteredLabInfos?.map((lab) => ({
  //         label: ` ${lab?.labourName}-${lab?.name}`,
  //         value: lab?.id,
  //       }));

  //       setLabInfos(lbs);

  //       if (filteredLabInfos && filteredLabInfos.length > 0) {
  //         setLoadBy(filteredLabInfos[0].id);
  //       } else {
  //         setLoadBy('');
  //       }
  //     } catch (error) {
  //       console.error('Error fetching labour info:', error);
  //     }
  //   };

  //   if (fromStore) {
  //     fetchLabInfos();
  //   } else {
  //     setLabInfos([]);
  //     setLoadBy(''); // Clear loadBy when fromStore is cleared
  //   }
  // }, [fromStore]);

  ///
  useEffect(() => {
    const fetchLabInfos = async () => {
      try {
        const labData = await new LabourInfoService().getLabInfoList();

        const filteredLabInfos = labData?.filter(
          (lab) => String(lab?.depotId) === String(fromStore),
        );

        const lbs = filteredLabInfos?.map((lab) => ({
          label: `${lab?.labourName}-${lab?.name}`,
          value: lab?.id,
        }));

        setLabInfos(lbs);

        const isLoadByInList = filteredLabInfos?.some(
          (lab) => String(lab?.id) === String(loadBy),
        );

        if (isLoadByInList) {
          setIsLabourBill(true);
        } else {
          setLoadBy("");
          setIsLabourBill(false);
        }
      } catch (error) {
        console.error("Error fetching labour info:", error);
      }
    };

    if (fromStore) {
      fetchLabInfos();
    } else {
      setLabInfos([]);
      setLoadBy("");
      setIsLabourBill(false);
    }
  }, [fromStore, loadBy]);

  ///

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
      loadBy: loadBy === "" ? null : Number(loadBy),
      isLabourBill: !!isLabourBill,
      categoryId: 5,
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
      await new FeedTransferService().update(id, payload);

      const msg = "Feed Transfer Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/feed-transfers");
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
      const data = await new FeedTransferService().getOne(id);

      setDetails(data);

      setTransferHead(data?.transferHead);
      setTrType(data?.trType);
      setFromStore(data?.fromStore?.id ? String(data.fromStore.id) : "");
      setToStore(data?.tStore?.id ? String(data.tStore.id) : "");
      setTransportType(data?.transportType);
      setDriverName(data?.driverName);
      setMobile(data?.mobile);
      setVehicleNo(data?.vehicleNo);
      setDate(data?.date);
      //setLoadBy(data?.loadBy);
      setIsLabourBill(data.isLabourBill?.toLowerCase() === "true");
      setLoadBy(data?.labInfo?.id || "");
      setNote(data?.note || "");
      setStatus(data?.status);
      const updatedTransferList = data?.details?.map((transfer) => ({
        ...transfer,
        bagQty:
          transfer?.qty && transfer?.product?.sizeOrWeight
            ? transfer.qty / transfer.product.sizeOrWeight
            : 0,
        qty: transfer?.qty,
        productId: transfer?.product?.id || "",
        sizeOrWeight: transfer?.product?.sizeOrWeight || 1,
      }));

      setTransferList(updatedTransferList || []);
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
        bagQty: "",
        noOfBag: 0,
        stock: "",
        sizeOrWeight: 1, // default
      },
    ]);
  };

  const removeField = (index) => {
    const newList = transferList.filter((item, i) => i !== index);
    setTransferList(newList);
  };

  // const handleFieldChange = (e, index) => {
  //   const { name, value } = e.target;

  //   // Create a copy of the transferList array
  //   const newList = transferList.map((item, i) => {
  //     if (i === index) {
  //       // Update the specific field
  //       return { ...item, [name]: value || '' };
  //     }
  //     return item;
  //   });

  //   if (name === 'productId') {
  //     // Find the selected product
  //     const selectedProduct = feedStockData.find(
  //       (item) => String(item.productId) === String(value)
  //     );

  //     // Update the stock field for the selected item
  //     newList[index].stock = selectedProduct?.closingBalance || 0;
  //   }

  //   // Update the state with the modified list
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

    const isAlreadySelected = transferList.findIndex(
      (item) => item.productId == value,
    );
    // console.log("isAlreadySelected", isAlreadySelected);

    if (isAlreadySelected != index && isAlreadySelected !== -1) {
      return toast.error("Select different product!");
    }
    if (name === "productId") {
      // Find the selected product
      const selectedProduct = feedStockData.find(
        (item) => String(item.productId) === String(value),
      );

      // Update the stock field for the selected item
      // newList[index].stock = selectedProduct?.closingBalance || 0;
      // newList[index].sizeOrWeight = selectedProduct?.sizeOrWeight || 1;

      if (selectedProduct) {
        newList[index].stock = selectedProduct.closingBalance || 0;
        newList[index].sizeOrWeight =
          parseInt(selectedProduct.sizeOrWeight) || 0;
        newList[index].noOfBag =
          parseInt(
            selectedProduct.closingBalance / selectedProduct.sizeOrWeight,
          ) || 0;
      }
    }

    // Update the state with the modified list
    setTransferList(newList);
  };

  //  without bagQty
  // const handleQtyChange = (e, index) => {
  //   const { value } = e.target;
  //   const newList = [...transferList];

  //   // Retrieve stock for the selected product
  //   const selectedProduct = feedStockData.find(
  //     (item) => String(item.productId) === String(newList[index].productId)
  //   );
  //   const stock = selectedProduct?.closingBalance || 0;

  //   // Allow the input to be empty
  //   if (value === '') {
  //     newList[index].qty = ''; // Keep the field empty
  //   } else {
  //     // Parse value to a number for comparison
  //     const qty = parseFloat(value) || 0;

  //     // Validation: Ensure qty does not exceed stock
  //     if (qty > stock) {
  //       toast.error('Quantity cannot exceed stock!');
  //       newList[index].qty = stock; // Reset qty to stock value
  //     } else {
  //       newList[index].qty = qty; // Allow any valid quantity
  //     }
  //   }

  //   setTransferList(newList);
  // };

  // bagQty add with validation
  const handleQtyChange = (e, index) => {
    const { name, value } = e.target;
    const newList = [...transferList];
    const selectedProduct = feedStockData.find(
      (item) => String(item.productId) === String(newList[index].productId),
    );
    const stock = selectedProduct?.closingBalance || 0;
    const sizeOrWeight = parseFloat(newList[index]?.sizeOrWeight || 1);

    if (value === "") {
      if (name === "bagQty") {
        newList[index].bagQty = "";
        newList[index].qty = "";
      } else if (name === "qty") {
        newList[index].qty = "";
        newList[index].bagQty = "";
      }
    } else {
      const parsedValue = parseFloat(value) || 0;

      if (name === "bagQty") {
        const calculatedQty = parsedValue * sizeOrWeight;

        if (calculatedQty > stock) {
          toast.error("Quantity cannot exceed stock!");
          const maxBagQty = Math.floor(stock / sizeOrWeight);
          newList[index].bagQty = maxBagQty;
          newList[index].qty = maxBagQty * sizeOrWeight;
        } else {
          newList[index].bagQty = parsedValue;
          newList[index].qty = calculatedQty;
        }
      }

      if (name === "qty") {
        if (parsedValue > stock) {
          toast.error("Quantity cannot exceed stock!");
          newList[index].qty = stock;
          newList[index].bagQty = stock / sizeOrWeight;
        } else {
          newList[index].qty = parsedValue;
          newList[index].bagQty = parsedValue / sizeOrWeight;
        }
      }
    }

    setTransferList(newList);
  };

  useEffect(() => {
    getOne(id);
  }, []);

  // Calculate total quantity
  const totalQty = transferList.reduce((sum, item) => {
    // return sum + (parseFloat(item.qty) || 0);
    return sum + (parseFloat(item.bagQty) || 0);
  }, 0);

  //
  // Fetch stock data using selected sectorId (fromStore) and childCategoryId
  const fetchStockData = async () => {
    try {
      const data = await new FeedStockService().getProductStocksByChildCategory(
        {
          sectorId: fromStore,
          childCategoryId: childCategoryId,
        },
      );
      if (data.length > 0) {
        setFeedStockData(data);
        setError("");
      } else {
        setFeedStockData([]);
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
        <Link to="/feed-transfers">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h4 className="my-2">Update Feed Transfer </h4>

      <div className="flex min-h-screen flex-col">
        <div className="bg-white p-4 shadow dark:bg-[#0F172A]">
          <div className="flex w-full flex-col gap-4 lg:flex-row">
            {/* Left Form Section */}
            <div className="flex w-full flex-col gap-4 rounded border border-primary-500 p-4 lg:w-2/3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div>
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
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
                <div>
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
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
                <div>
                  <label className="form-label mb-0">Transfer Type</label>
                  <Select
                    className="whitespace-nowrap text-xs"
                    classNamePrefix="select"
                    placeholder="Transfer Type"
                    options={[
                      { label: "Sales Point Transfer", value: "Sales Point" },
                      { label: "Farm Transfer", value: "Farm" },
                    ]}
                    value={trType}
                    onChange={(e) => setTrType(e.target.value)}
                    required
                    styles={{
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
                <div>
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
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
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
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
                <div>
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
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
                <div>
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
                      container: (p) => ({ ...p, width: "100%" }),
                      singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
                <Textinput
                  label="Transfer Date"
                  className="whitespace-nowrap text-xs"
                  classLabel="mb-1 text-sm text-gray-600 font-medium"
                  placeholder="Transfer Date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
                <Select
                  label="Transport Type"
                  className="whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  placeholder="Transport Type"
                  options={[
                    { label: "By Track", value: "By Track" },
                    { label: "By PickUp", value: "By PickUp" },
                    { label: "By Van", value: "By Van" },
                    { label: "By Own", value: "By Own" },
                  ]}
                  value={transportType}
                  onChange={(e) => setTransportType(e.target.value)}
                  required
                  styles={{
                    container: (p) => ({ ...p, width: "100%" }),
                    singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                  }}
                />
                <Textinput
                  label="Driver Name"
                  className="whitespace-nowrap text-xs"
                  placeholder="Driver Name"
                  classLabel="mb-1 text-sm text-gray-600 font-medium"
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                />
                <Textinput
                  label="Mobile"
                  className="whitespace-nowrap text-xs"
                  placeholder="Mobile"
                  classLabel="mb-1 text-sm text-gray-600 font-medium"
                  type="text"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
                <Textinput
                  label="Vehicle No"
                  className="whitespace-nowrap text-xs"
                  placeholder="Vehicle No"
                  classLabel="mb-1 text-sm text-gray-600 font-medium"
                  type="text"
                  value={vehicleNo}
                  onChange={(e) => setVehicleNo(e.target.value)}
                />
                <div className="flex flex-col justify-center">
                  <div className="flex h-full items-center">
                    <Checkbox
                      label="Is Labour Bill"
                      type="checkbox"
                      value={isLabourBill}
                      onChange={() => {
                        const newVal = !isLabourBill;
                        setIsLabourBill(newVal);
                        if (!newVal) setLoadBy("");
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
                  className="whitespace-nowrap text-xs"
                  classNamePrefix="select"
                  options={labInfos}
                  value={loadBy}
                  onChange={(e) =>
                    setLoadBy(e.target.value ? Number(e.target.value) : "")
                  }
                  required
                  styles={{
                    container: (p) => ({ ...p, width: "100%" }),
                    singleValue: (p) => ({ ...p, whiteSpace: "nowrap" }),
                  }}
                />
                <Textarea
                  label="Note"
                  classLabel="mb-0.5 text-sm text-gray-600 font-medium"
                  placeholder="Add any extra note here..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
            </div>

            {/* Right Stock Table Section */}
            <div className="flex w-full flex-col gap-2 rounded border border-primary-500 p-4 lg:w-1/3">
              <div className="w-full overflow-x-auto text-center text-gray-500">
                {feedStockData.length > 0 ? (
                  <table className="w-full border border-gray-300 text-sm">
                    <thead>
                      <tr className="border-b border-gray-300">
                        <th className="border-r border-gray-300 text-primary-600">
                          Product Name
                        </th>
                        <th className="border-r border-gray-300 text-primary-600">
                          Size Or Weight
                        </th>
                        <th className="border-r border-gray-300 text-primary-600">
                          Stock Qty
                        </th>
                        <th className="p-2 text-primary-600">Lock Qty</th>
                      </tr>
                    </thead>
                    <tbody>
                      {feedStockData.map((item, index) => (
                        <tr key={index} className="border-b border-gray-200">
                          <td className="border-r border-gray-300 p-2 font-bold">
                            {item.productName}
                          </td>
                          <td className="border-r border-gray-300 p-2 font-bold">
                            {item.sizeOrWeight}{" "}
                            {item.sizeOrWeight
                              ? `(${Math.floor(
                                  item.closingBalance / item.sizeOrWeight,
                                )} Bag)`
                              : "0 Bag"}
                          </td>
                          <td className="border-r border-gray-300 p-2 font-bold">
                            {item.closingBalance} Kg
                          </td>
                          <td className="p-2 font-bold">
                            {item.lockquantity} Kg
                          </td>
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
            <div>Qty(Bag)</div>
            <div>Transfer For</div>
            <div>Note</div>
          </div>
          {transferList.map((item, i) => (
            <div
              className="grid grid-cols-2 gap-4 border-b-[1px] border-primary-500 p-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-7"
              key={i}
            >
              {/* <div className='col-span-2'>
                <Select2
                  className='react-select'
                  classNamePrefix='select'
                  // options={products?.filter(
                  //   (p) => p?.cateId === parseInt(categoryId)
                  // )}
                  options={products?.filter(
                    (p) => p?.childCateId === parseInt(childCategoryId)
                  )}
                  name='productId'
                  value={
                    products.find((p) => p.value === item.productId) || null
                  }
                  onChange={(selectedOption) => {
                    const event = {
                      target: {
                        name: 'productId',
                        value: selectedOption ? selectedOption.value : '',
                      },
                    };
                    handleFieldChange(event, i);
                  }}
                  isClearable
                  disabled={supLoading}
                />
              </div> */}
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
                  filterOption={(option, inputValue) => {
                    // Always show the selected option
                    if (item.productId && option.value === item.productId) {
                      return true;
                    }
                    // Normal filtering for other options
                    return option.label
                      .toLowerCase()
                      .includes(inputValue.toLowerCase());
                  }}
                />
              </div>
              {/* Stock Field */}
              <div className="text-center text-sm">
                <p>{item?.stock} kg</p>
                <p>({item.noOfBag} bags)</p>
                {/* <Textinput
                  placeholder='Stock'
                  name='stock'
                  register={() => {}}
                  value={item?.stock || ''}
                  dataIndex={i}
                  readOnly
                  disabled
                /> */}
              </div>
              {/* Quantity Field with Validation */}
              {/* <div>
                <Textinput
                  placeholder='Qty'
                  type='number'
                  name='qty'
                  register={() => {}}
                  value={item.qty}
                  dataIndex={i}
                  onChange={(e) => handleQtyChange(e, i)} // Call new qty handler
                />
              </div> */}
              <div className="flex items-center gap-1">
                <Textinput
                  placeholder="Qty (in bags)"
                  type="number"
                  name="bagQty"
                  value={item.bagQty || ""}
                  register={() => {}}
                  dataIndex={i}
                  onChange={(e) => handleQtyChange(e, i)}
                />
                <p className="w-full text-xs">({item.qty || 0} kg)</p>
              </div>
              <div>
                <Select
                  placeholder="Transfer For"
                  value={item?.transferFor}
                  options={[
                    { label: "Production", value: "Production" },
                    { label: "Sale", value: "Sale" },
                    { label: "Date Expired", value: "Date Expired" },
                    { label: "Damage Feed/Bag", value: "Damage Feed/Bag" },
                    { label: "Wastage", value: "Wastage" },
                    { label: "Wrong Transfer", value: "Wrong Transfer" },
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

export default FeedTransferUpdate;
