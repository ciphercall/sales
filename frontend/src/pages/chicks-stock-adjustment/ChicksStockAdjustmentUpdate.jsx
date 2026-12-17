// src/pages/stock-adjustment/StockAdjustmentUpdate.jsx

import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";
import { Link, useNavigate, useParams } from "react-router-dom";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import ChildCategoryService from "@/services/ChildCategoryService";
import SubCategoryService from "@/services/SubCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import Loading from "../../components/Loading";
import ChicksStockAdjustmentService from "@/services/ChicksStockAdjustmentService";
import BreedService from "@/services/BreedService";
import Fileinput from "@/components/ui/Fileinput";
import { sectorLabel } from "@/services/SectorService";
import { getErrorMessage } from "@/lib/errorEnvelope";

const ChicksStockAdjustmentUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;
  const [details, setDetails] = useState(null);

  // Supplementary states
  const [employees, setEmployees] = useState([]);
  const [breeds, setBreeds] = useState([]);
  const [salesPoints, setSalesPoints] = useState([]);
  const [productCategory, setProductCategory] = useState([]);
  const [productCategoryId, setProductCategoryId] = useState(""); // value only
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [firstProductStock, setFirstProductStock] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [salesPoint, setSalesPoint] = useState(""); // value only
  const [breedId, setBreedId] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("");
  const [adjCategory, setAdjCategory] = useState("");
  // const [adjustmentBy, setAdjustmentBy] = useState(''); // value only
  const [image, setImage] = useState(null);
  const [referenceId, setReferenceId] = useState("");
  const [referenceType, setReferenceType] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjustmentDate, setAdjustmentDate] = useState("");
  const [remarks, setRemarks] = useState("");
  const [adjustedBy, setAdjustedBy] = useState("");
  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState("");
  const [subTotal, setSubTotal] = useState(0);
  const [tAmountRecover, setTAmountRecover] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");
  const [adjustmentList, setAdjustmentList] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [childCategories, setChildCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState(""); // value only
  const [childCategoryId, setChildCategoryId] = useState(""); // value only
  const [adjId, setAdjId] = useState("");

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  // Select2 Components
  // Removed childCategoryOption as we are storing only the value
  const [productOptions, setProductOptions] = useState([]); // options for product dropdowns

  const [productData, setProductData] = useState([]);
  const [fields, setFields] = useState([
    {
      firstProductId: "",
      firstProductStock: "",
      firstProductAdjustmentType: 0,
      secondProductId: "",
      secondProductStock: "",
      secondProductAdjustmentType: 1,
      adjustStock: "",
      batchNo: "",
      remarks: "",
    },
  ]);

  const [productStockMap, setProductStockMap] = useState({});
  const [selectedFirstProducts, setSelectedFirstProducts] = useState([]);
  const [rawProductData, setRawProductData] = useState([]);

  /**
   * Utility function to extract employee ID from a string like "Suntu Mia (emp-118)" or return number as string.
   */
  const extractEmpId = (adjustedBy) => {
    if (typeof adjustedBy === "string") {
      const match = adjustedBy.match(/emp-(\d+)/);
      return match ? match[1] : adjustedBy.toString(); // If no match, assume it's the ID
    } else if (typeof adjustedBy === "number") {
      return adjustedBy.toString();
    }
    return null;
  };

  /**
   * Fetch supplementary data: categories, subcategories, child categories, products, employees, sectors.
   */
  async function getSupplements() {
    try {
      setSupLoading(true); // Start supplementary loading
      const [
        categoryData,
        chiData,
        subData,
        proData,
        empData,
        secData,
        breedData,
      ] = await Promise.all([
        new CategoryService().getCateList(),
        new ChildCategoryService().getAll(),
        new SubCategoryService().getAll(),
        new ProductService().getApproveProList(),
        new EmployeeService().getSalesEmpList(),
        //new SectorService().getSecList(),
        new SectorService().getSectorFilterList(),
        new BreedService().getAll(),
      ]);

      // Map data to options
      const categoryLists = categoryData?.map((cat) => ({
        label: cat?.name.trim(),
        value: cat?.id.toString(), // Ensure value is string
      }));

      const optProducts = proData?.map((item, i) => ({
        //label: item?.productName.trim(),
        label: item?.shortName
          ? item.shortName.trim()
          : item?.productName.trim(),
        value: item?.id.toString() || i.toString(),
        cateId: item?.category?.id ? item.category.id.toString() : null,
      }));

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId.toString(), // Convert to string
      }));

      const secs = secData?.map((sec) => ({
        //label: `${sec?.name}`, // Ensure exact match with API data
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id.toString(),
      }));

      const subCategoriesMapped = subData?.map((sub) => ({
        label: sub?.subCategoryName.trim(),
        value: sub?.id.toString(),
        cateId: sub?.category?.id ? sub.category.id.toString() : null,
      }));

      const childCategoriesMapped = chiData?.map((chi) => ({
        label: chi?.childCategoryName.trim(),
        value: chi?.id.toString(),
        subCateId: chi?.subCategory?.id ? chi.subCategory.id.toString() : null,
      }));

      const brds = breedData?.map((brd) => ({
        label: `${brd?.breedName}`,
        value: brd?.id.toString(),
      }));

      // Set state variables
      setProductCategory(categoryLists);
      setProducts(optProducts);
      setEmployees(emps);
      setSalesPoints(secs);
      setSubCategories(subCategoriesMapped);
      setChildCategories(childCategoriesMapped);
      setBreeds(brds);
      console.log("Supplements Loaded:");
      console.log("Product Categories:", categoryLists);
      console.log("SubCategories:", subCategoriesMapped);
      console.log("ChildCategories:", childCategoriesMapped);
      console.log("Sales Points:", secs);
      console.log("Employees:", emps);
      console.log("Breeda:", brds);
    } catch (err) {
      console.log(err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load supplements!",
      );
    } finally {
      setSupLoading(false); // Stop supplementary loading
    }
  }

  /**
   * Fetch adjustment details and populate form fields.
   */
  async function fetchAdjustmentDetails(id) {
    setReadLoading(true);
    try {
      setLoading(true); // Start loading
      const data =
        await new ChicksStockAdjustmentService().getAdjustmentDetails(id);
      console.log("Fetched Adjustment Details:", data);
      const adjId = data.Adjustments[0]?.adjId || id; // Extract adjId
      setAdjId(adjId); // Store adjId
      console.log("Fetched adjId:", adjId);

      // Log the fetched labels for debugging
      console.log("Sales Point from data:", data["Sales Point"]);
      console.log(
        "Sales Points labels:",
        salesPoints.map((sp) => sp.label),
      );
      console.log("Product Category from data:", data["Product Category"]);
      console.log(
        "Product Categories labels:",
        productCategory.map((pc) => pc.label),
      );
      console.log("SubCategory from data:", data["SubCategory"]);
      console.log(
        "SubCategories labels:",
        subCategories.map((sc) => sc.label),
      );
      console.log("Child Category from data:", data["Child Category"]);
      console.log(
        "ChildCategories labels:",
        childCategories.map((cc) => cc.label),
      );

      //solve code
      const cleanSalesPointName = (name) => {
        return name.split(" ")[0];
      };
      const salesPointOption = salesPoints.find(
        (sec) =>
          cleanSalesPointName(sec.label.trim().toLowerCase()) ===
          data["Sales Point"].trim().toLowerCase(),
      );
      console.log("Sales Points:", salesPoints);
      const currentSalesPoint = salesPointOption ? salesPointOption.value : "";
      console.log("Current Sales Point:", currentSalesPoint);
      setSalesPoint(currentSalesPoint);

      // Map 'Product Category' name to categoryId (case-insensitive)
      const productCategoryOption = productCategory.find(
        (cat) =>
          cat.label.trim().toLowerCase() ===
          data["Product Category"].trim().toLowerCase(),
      );
      const currentProductCategoryId = productCategoryOption
        ? productCategoryOption.value
        : "";
      setProductCategoryId(currentProductCategoryId);
      console.log("Selected Product Category:", currentProductCategoryId);

      // Map 'SubCategory' name to subCategoryId (case-insensitive)
      const subCategoryOption = subCategories.find(
        (sub) =>
          sub.label.trim().toLowerCase() ===
          data["SubCategory"].trim().toLowerCase(),
      );
      const currentSubCategoryId = subCategoryOption
        ? subCategoryOption.value
        : "";
      setSubCategoryId(currentSubCategoryId);
      console.log("Selected SubCategory:", currentSubCategoryId);

      // Map 'Child Category' name to childCategoryId (case-insensitive)
      const childCategoryOption = childCategories.find(
        (child) =>
          child.label.trim().toLowerCase() ===
          data["Child Category"].trim().toLowerCase(),
      );
      const currentChildCategoryId = childCategoryOption
        ? childCategoryOption.value
        : "";
      setChildCategoryId(currentChildCategoryId);
      // Removed setting childCategoryOption as we are storing only the value
      console.log("Selected Child Category:", currentChildCategoryId);

      // Set 'Adjustment Category'
      setAdjCategory(data["Adjustment Category"] || "");
      console.log("Adjustment Category:", data["Adjustment Category"]);

      // Set 'Adjustment Date'
      setAdjustmentDate(data["Adjustment Date"] || "");
      console.log("Adjustment Date:", data["Adjustment Date"]);

      // Set 'Reference Id'
      setReferenceId(data["Reference Id"] || "");
      console.log("Reference Id:", data["Reference Id"]);

      // Set 'Adjusted By' using the top-level 'Adjusted By' field
      const adjustedByField = data["Adjusted By"];
      const empId = extractEmpId(adjustedByField);
      if (!empId) {
        console.error(
          "Failed to extract employee ID from Adjusted By:",
          adjustedByField,
        );
        toast.error("Invalid Adjusted By information.");
        return;
      }
      // setAdjustmentBy(empId);
      // console.log('Adjusted By (Employee ID):', empId);

      // Set 'Status'
      setStatus(data["Adjustments"][0]?.status || "");
      console.log("Status:", data["Adjustments"][0]?.status);

      // Handle 'fields' array
      const groupedAdjustments = data["Adjustments"].reduce((groups, adj) => {
        const adjId = adj.adjId;
        if (!groups[adjId]) {
          groups[adjId] = [];
        }
        groups[adjId].push(adj);
        return groups;
      }, {});

      const newFields = Object.values(groupedAdjustments).map((adjGroup) => {
        const adjType0 = adjGroup.find((adj) => adj.adjType === "0");
        const adjType1 = adjGroup.find((adj) => adj.adjType === "1");

        return {
          firstProductId: adjType0 ? adjType0.productId.toString() : "",
          firstProductStock: adjType0 ? adjType0.initialQty : "",
          originalFirstProductStock: adjType0 ? adjType0.initialQty : 0, // Ensure this is set
          firstProductAdjustmentType: adjType0 ? parseInt(adjType0.adjType) : 0,
          secondProductId: adjType1 ? adjType1.productId.toString() : "",
          secondProductStock: adjType1 ? adjType1.initialQty : "",
          originalSecondProductStock: adjType1 ? adjType1.initialQty : 0, // Ensure this is set
          secondProductAdjustmentType: adjType1
            ? parseInt(adjType1.adjType)
            : 1,
          adjustStock: adjType0 ? adjType0.adjQty : "",
          batchNo: adjType0 ? adjType0.batchNo : "",
          remarks: adjType0 ? adjType0.note : "",
        };
      });

      setFields(newFields);
      console.log("Fields:", newFields);

      // Fetch products by childCategoryId and salesPoint using fetched data
      if (currentChildCategoryId && currentSalesPoint) {
        try {
          console.log(
            "Fetching products with childCategoryId:",
            currentChildCategoryId,
            "and salesPointId:",
            currentSalesPoint,
          );
          const productDataResponse =
            await new ProductService().getFeedProductsByChildCategory(
              currentChildCategoryId,
              currentSalesPoint,
            );

          const productWithStock =
            await new ProductService().getFeedProductsWithStock(
              parseInt(currentChildCategoryId),
              currentSalesPoint,
            );

          setRawProductData(productDataResponse);
          const productOptionsMapped = productWithStock?.data?.map(
            (item, i) => ({
              // label: `${item.productName} (${item.closingBalance})`,
              label: `${item.shortName} (${item.closingBalance})`,
              value: item?.id.toString() || i.toString(),
              cateId: 1, // Adjust if necessary
              closingBalance: item?.closingBalance, // Ensure this field exists
              stock: item.closingBalance, // Ensure this field exists
            }),
          );
          setProductOptions(productOptionsMapped); // Use separate state for product dropdowns
          setProductData(productOptionsMapped); // Ensure productData is correctly set
          console.log("Product Options Loaded:", productOptionsMapped);
          console.log("Product Data:", productDataResponse);
        } catch (err) {
          console.log("Error fetching products:", err);
          toast.error(
            err?.response?.data?.message ||
              err?.message ||
              "Failed to fetch products!",
          );
        }
      } else {
        console.warn("Child Category or Sales Point is not selected.");
      }
    } catch (err) {
      console.error("Error fetching data for adjustment:", err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to fetch adjustment details!",
      );
    } finally {
      // setLoading(false); // Stop loading
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      await getSupplements();
    };

    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Trigger fetchAdjustmentDetails only after supplementary data is loaded
    if (
      salesPoints.length > 0 &&
      productCategory.length > 0 &&
      subCategories.length > 0 &&
      childCategories.length > 0 &&
      id
    ) {
      fetchAdjustmentDetails(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salesPoints, productCategory, subCategories, childCategories, id]);

  /**
   * Handle form submission to update stock adjustment.
   */
  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);

    // Basic validation
    if (
      !salesPoint ||
      !productCategoryId ||
      !subCategoryId ||
      !childCategoryId ||
      !adjCategory ||
      !referenceId ||
      !adjustmentDate ||
      // !adjustmentBy ||
      fields.length === 0
    ) {
      setError("Please fill in all required fields.");
      toast.error("Please fill in all required fields.");
      return;
    }

    if (
      !fields.every((field) => field.firstProductId && field.secondProductId)
    ) {
      setError("Ensure all products are selected in each adjustment.");
      toast.error("Ensure all products are selected in each adjustment.");
      return;
    }

    const isValidPayload = fields.every((field) => {
      return (
        field.firstProductId &&
        field.secondProductId &&
        (field.originalFirstProductStock !== undefined ||
          field.originalFirstProductStock === 0) &&
        (field.originalSecondProductStock !== undefined ||
          field.originalSecondProductStock === 0) &&
        field.adjustStock !== undefined
      );
    });

    if (!isValidPayload) {
      setError("Some fields are missing required stock data.");
      toast.error("Some fields are missing required stock data.");
      return;
    }

    console.log("ttttttttt ", isValidPayload);

    if (!isValidPayload) {
      setError("Some fields are missing required stock data.");
      toast.error("Some fields are missing required stock data.");
      return;
    }

    const payload = {
      adjId, // Ensure adjId is included and matches the backend expectation
      salesPoint,
      breedId,
      categoryId: productCategoryId,
      subCategoryId,
      childCategoryId,
      adjustmentType,
      adjCategory,
      adjustmentDate,
      referenceId,
      referenceType,
      image,
      // adjustmentBy,
      fields,
      _method: "PUT",
    };

    console.log("Fields Data:", fields);
    console.log("Update Payload:", payload);

    try {
      setLoading(true);
      await new ChicksStockAdjustmentService().update(adjId, payload); // Pass adjId explicitly

      const msg = "Chicks Stock Adjustment Updated successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/chicks-stock-adj-index");
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update adjustment!",
      );
    } finally {
      setLoading(false);
    }
  }

  /**
   * Reset form fields to initial state.
   */
  const resetFormFields = () => {
    setSalesPoint("");
    setBreedId("");
    setProductCategoryId("");
    setSubCategoryId("");
    setChildCategoryId("");
    // setChildCategoryOption(null); // Removed as we are not using it
    setAdjCategory("");
    setReferenceId("");
    setReferenceType("");
    setBatchNo("");
    setImage("");
    setAdjustmentDate("");
    // setAdjustmentBy('');
    setStatus("");

    // Clear fields and selectedFirstProducts
    setFields([
      {
        firstProductId: "",
        firstProductStock: "",
        firstProductAdjustmentType: 0,
        secondProductId: "",
        secondProductStock: "",
        secondProductAdjustmentType: 1,
        adjustStock: "",
        batchNo: "",
        remarks: "",
      },
    ]);
    setSelectedFirstProducts([]); // Reset selected products for the first dropdown
  };

  /**
   * Handle changes in individual adjustment fields.
   */
  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    const updatedFields = [...fields];

    updatedFields[index][name] = value;

    if (name === "firstProductId" || name === "secondProductId") {
      const product = rawProductData.find(
        (prod) => prod.id.toString() === value,
      );

      if (product) {
        const stock = parseFloat(product.closingBalance) || 0;

        if (name === "firstProductId") {
          updatedFields[index].originalFirstProductStock = stock; // Set original stock
          updatedFields[index].firstProductStock = stock.toFixed(2); // Display stock
        } else if (name === "secondProductId") {
          updatedFields[index].originalSecondProductStock = stock; // Set original stock
          updatedFields[index].secondProductStock = stock.toFixed(2); // Display stock
        }
      }
    }

    setFields(updatedFields);
  };

  /**
   * Add a new adjustment field row.
   */
  const addNewField = () => {
    setFields([
      ...fields,
      {
        firstProductId: "",
        firstProductStock: "",
        originalFirstProductStock: 0, // Default to 0
        firstProductAdjustmentType: 0,
        secondProductId: "",
        secondProductStock: "",
        originalSecondProductStock: 0, // Default to 0
        secondProductAdjustmentType: 1,
        adjustStock: 0, // Default to 0
        batchNo: "",
        remarks: "",
      },
    ]);
  };

  /**
   * Remove the last adjustment field row.
   */
  const removeLastField = () => {
    const updatedFields = [...fields];

    if (updatedFields.length > 0) {
      const lastField = updatedFields.pop();
      const firstProductId = lastField.firstProductId;
      const secondProductId = lastField.secondProductId;
      const adjustStockValue = Number(lastField.adjustStock);

      if (firstProductId && productStockMap[firstProductId]) {
        setProductStockMap((prevMap) => {
          const updatedFirstProductStock =
            prevMap[firstProductId].originalStock + adjustStockValue;
          return {
            ...prevMap,
            [firstProductId]: {
              originalStock: updatedFirstProductStock,
            },
          };
        });
      }

      if (secondProductId && productStockMap[secondProductId]) {
        setProductStockMap((prevMap) => {
          const updatedSecondProductStock =
            prevMap[secondProductId].originalStock - adjustStockValue;
          return {
            ...prevMap,
            [secondProductId]: {
              originalStock: updatedSecondProductStock,
            },
          };
        });
      }

      if (firstProductId) {
        setSelectedFirstProducts((prevSelected) =>
          prevSelected.filter((productId) => productId !== firstProductId),
        );
      }

      setFields(updatedFields);
      console.log("Removed last field:", lastField);
      console.log("Updated Product Stock Map after removal:", productStockMap);
    }
  };

  const dummyRegister = () => {};

  /**
   * Handle change in Product Category dropdown.
   */
  const handleCategoryChange = (e) => {
    setProductCategoryId(e.target.value);
    setSubCategoryId("");
    setChildCategoryId("");
    setProductOptions([]);
    setFields([
      {
        firstProductId: "",
        firstProductStock: "",
        firstProductAdjustmentType: 0,
        secondProductId: "",
        secondProductStock: "",
        secondProductAdjustmentType: 1,
        adjustStock: "",
        batchNo: "",
        remarks: "",
      },
    ]);
    setSelectedFirstProducts([]);
  };

  /**
   * Handle change in SubCategory dropdown.
   */
  const handleSubCategoryChange = (e) => {
    setSubCategoryId(e.target.value);
    setChildCategoryId("");
    setProductOptions([]);
    setFields([
      {
        firstProductId: "",
        firstProductStock: "",
        firstProductAdjustmentType: 0,
        secondProductId: "",
        secondProductStock: "",
        secondProductAdjustmentType: 1,
        adjustStock: "",
        batchNo: "",
        remarks: "",
      },
    ]);
    setSelectedFirstProducts([]);
  };

  /**
   * Handle change in ChildCategory dropdown.
   */
  const handleChildCategoryChange = async (selectedOption) => {
    if (!selectedOption) {
      setChildCategoryId("");
      setProductOptions([]);
      setFields([
        {
          firstProductId: "",
          firstProductStock: "",
          firstProductAdjustmentType: 0,
          secondProductId: "",
          secondProductStock: "",
          secondProductAdjustmentType: 1,
          adjustStock: "",
          batchNo: "",
          remarks: "",
        },
      ]);
      setSelectedFirstProducts([]);
      return;
    }

    setChildCategoryId(selectedOption.value);
    setFields([
      {
        firstProductId: "",
        firstProductStock: "",
        firstProductAdjustmentType: 0,
        secondProductId: "",
        secondProductStock: "",
        secondProductAdjustmentType: 1,
        adjustStock: "",
        batchNo: "",
        remarks: "",
      },
    ]);
    setSelectedFirstProducts([]);

    try {
      console.log(
        "Fetching products with childCategoryId:",
        selectedOption.value,
        "and salesPointId:",
        salesPoint,
      );
      const productDataResponse =
        await new ProductService().getChicksProductsByChildCategory(
          selectedOption.value,
          salesPoint,
        );

      setRawProductData(productDataResponse);
      const productOptionsMapped = productDataResponse?.map((item, i) => ({
        //label: item?.productName.trim(),
        label: item?.shortName.trim(),
        value: item?.id.toString() || i.toString(),
        cateId: 1, // Adjust if necessary
        closingBalance: item?.closingBalance, // Ensure this field exists
      }));
      setProductOptions(productOptionsMapped); // Use separate state for product dropdowns
      setProductData(productOptionsMapped); // Ensure productData is correctly set
      console.log("Product Options Loaded:", productOptionsMapped);
      console.log("Product Data:", productDataResponse);
    } catch (err) {
      console.log("Error fetching products:", err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to fetch products!",
      );
    }
  };

  console.log("Fields:", fields);
  console.log("Product Data:", rawProductData);

  useEffect(() => {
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
  if (readLoading) return <Loading />;

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleUpdate}
    >
      {/* Back Button */}
      <div className="flex justify-end">
        <Link to="/chicks-stock-adj-index">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      {/* Form Title */}
      <h5 className="">Update Chicks Stock Adjustment</h5>

      {/* Adjustment Details */}
      <div className="my-4 grid grid-cols-5 gap-2 rounded-lg border-blue-600 bg-white p-4 shadow-neutral-400 dark:border dark:bg-[#0F172A]">
        {/* Sales Point */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">Sales Point</label>
          <Select
            placeholder="Select Point"
            options={salesPoints}
            value={salesPoint} // Directly use the value
            onChange={(e) => setSalesPoint(e.target.value)} // set value directly
            register={dummyRegister}
            className="form-label mb-0"
            required
            disabled={true}
          />
        </div>
        {/* Breed */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">Breed</label>
          <Select
            placeholder="Select Breed"
            options={breeds}
            value={breedId}
            onChange={(e) => setBreedId(e.target.value)}
            register={dummyRegister}
            className="form-label mb-0"
          />
        </div>
        {/* Product Category */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">Product Category</label>
          <Select
            placeholder="Product Category"
            options={productCategory}
            value={productCategoryId} // Directly use the value
            onChange={handleCategoryChange}
            register={dummyRegister}
            required
          />
        </div>

        {/* SubCategory */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">SubCategory</label>
          <Select
            options={subCategories.filter(
              (sub) => sub.cateId === productCategoryId,
            )}
            value={subCategoryId} // Directly use the value
            onChange={handleSubCategoryChange}
            required
          />
        </div>

        {/* Child Category */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">Child Category</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            options={childCategories.filter(
              (child) => child.subCateId === subCategoryId,
            )}
            value={
              childCategoryId
                ? childCategories.find((cc) => cc.value === childCategoryId)
                : null
            } // Directly use the value
            onChange={(selectedOption) =>
              handleChildCategoryChange(selectedOption)
            }
            isClearable
          />
        </div>

        {/* Adjustment Category */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">Adjustment Category</label>
          <Select
            placeholder="Adjustment Category"
            options={[
              {
                label: "Mortality (Dead Chicks)",
                value: "Mortality (Dead Chicks)",
              },
              {
                label: "Culled Chicks (Unhealthy)",
                value: "Culled Chicks (Unhealthy)",
              },
              {
                label: "Wrong Entry During Transfer",
                value: "Wrong Entry During Transfer",
              },
              {
                label: "Wrong Entry During Sale",
                value: "Wrong Entry During Sale",
              },
              {
                label: "Production Overcount",
                value: "Production Overcount",
              },
              {
                label: "Production Undercount",
                value: "Production Undercount",
              },
              {
                label: "Hatch Failure Correction",
                value: "Hatch Failure Correction",
              },
              {
                label: "Grading Error Adjustment",
                value: "Grading Error Adjustment",
              },
              {
                label: "Lost or Untraceable",
                value: "Lost or Untraceable",
              },
            ]}
            value={adjCategory} // value only (string)
            onChange={(e) => setAdjCategory(e.target.value)}
            register={dummyRegister}
            required
          />
        </div>

        {/* Adjustment Date */}
        <div className="w-full">
          <label className="form-label my-2 mb-0">Adjustment Date</label>
          <Textinput
            placeholder="Adjustment Date"
            type="date"
            value={adjustmentDate}
            onChange={(e) => setAdjustmentDate(e.target.value)}
            register={dummyRegister}
            required
            disabled
          />
        </div>
        <Textinput
          label="Reference Id"
          placeholder="Reference Id"
          type="text"
          value={referenceId}
          onChange={(e) => setReferenceId(e.target.value)}
          register={dummyRegister}
          required
        />
        <Select
          label="Reference Type"
          placeholder="Reference Type"
          options={[
            {
              label: "Production",
              value: "Production",
            },
            { label: "Ledger", value: "Ledger" },
            {
              label: "Stocks",
              value: "Stocks",
            },
          ]}
          value={referenceType}
          onChange={(e) => setReferenceType(e.target.value)}
          register={dummyRegister}
        />
        <div className="w-full">
          <label className="form-label mb-0">Image</label>
          <Fileinput
            label={image?.name || "Image"}
            selectedFile={image}
            preview
            className="my-4"
            onChange={(e) => setImage(e?.target?.files[0])}
          />
          {!image ? (
            <div className="flex justify-center">
              <img
                className="mx-4 mb-4 h-[150px] w-[150px] object-cover"
                src={details?.image}
              />
            </div>
          ) : null}
        </div>
        {/* Adjusted By */}
        {/* <div className='w-full'>
          <label className='form-label mb-0 my-2'>Adjusted By</label>
          <Select
            placeholder='Adjusted By'
            options={employees}
            value={adjustmentBy} // Directly use the value
            onChange={(e) => setAdjustmentBy(e.target.value)}
            register={dummyRegister}
            required
          />
        </div> */}
      </div>

      {/* Adjust Product Stock Title */}
      <h5 className="mt-9 text-center">Adjust Product Stock</h5>

      {/* Adjustment Fields */}
      {fields.map((field, i) => (
        <div
          key={i}
          className="my-4 flex w-full gap-2 rounded-lg border-blue-600 bg-white p-4 shadow-neutral-400 dark:border dark:bg-[#0F172A]"
        >
          {/* Product (-) */}
          <div className="flex-grow">
            <label className="mb-1 block text-sm font-medium">
              Product (-)
            </label>
            <Select2
              className="react-select flex-grow"
              classNamePrefix="select"
              placeholder="Select Product"
              options={productOptions}
              isClearable
              name="firstProductId"
              value={
                field.firstProductId
                  ? productOptions.find(
                      (p) => p.value === field.firstProductId,
                    ) || null
                  : null
              }
              onChange={(selectedOption) => {
                const event = {
                  target: {
                    name: "firstProductId",
                    value: selectedOption ? selectedOption.value : "",
                  },
                };
                handleFieldChange(event, i);
              }}
            />
          </div>

          {/* Stock (-) */}
          <div>
            <Textinput
              label="Stock (-)"
              placeholder="Stock"
              type="number"
              value={field.firstProductStock}
              readOnly
              className="min-w-20 max-w-24"
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              name="firstProductStock"
              register={dummyRegister}
            />
          </div>

          {/* Product (+) */}
          <div className="flex-grow">
            <label className="mb-1 block text-sm font-medium">
              Product (+)
            </label>
            <Select2
              className="react-select flex-grow"
              classNamePrefix="select"
              placeholder="Select Product"
              options={productOptions?.filter(
                (p) => p.value !== field.firstProductId,
              )}
              isClearable
              name="secondProductId"
              value={
                field.secondProductId
                  ? productOptions.find(
                      (p) => p.value === field.secondProductId,
                    ) || null
                  : null
              }
              onChange={(selectedOption) => {
                const event = {
                  target: {
                    name: "secondProductId",
                    value: selectedOption ? selectedOption.value : "",
                  },
                };
                handleFieldChange(event, i);
              }}
            />
          </div>

          {/* Stock (+) */}
          <div>
            <Textinput
              label="Stock (+)"
              placeholder="Stock"
              type="number"
              value={field.secondProductStock}
              readOnly
              className="min-w-20 max-w-24"
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              name="secondProductStock"
              register={dummyRegister}
            />
          </div>

          {/* Adjust Stock */}
          <Textinput
            label="Adj Stock"
            placeholder="Adjust Stock"
            type="number"
            value={field.adjustStock}
            name="adjustStock"
            className="max-w-28"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
            required
            min="0"
          />
          {/* Batch No */}
          <Textinput
            label="Batch No"
            placeholder="Batch No"
            type="number"
            value={field.batchNo}
            name="batchNo"
            className="max-w-28"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />
          {/* Remarks Field */}
          <div className="flex flex-col gap-1">
            <label htmlFor="" className="text-sm">
              Remarks
            </label>
            <textarea
              placeholder="Remarks"
              value={field.remarks}
              onChange={(e) => handleFieldChange(e, i)}
              name="remarks"
              id=""
              className="rounded border bg-transparent p-2 focus:outline-gray-400"
              rows="2"
            ></textarea>
          </div>
        </div>
      ))}

      {/* Success and Error Alerts */}
      {success && <Alert label={success} className="alert-success my-2" />}
      {error && <Alert label={error} className="alert-danger my-2" />}

      {/* Add/Remove Buttons and Submit */}
      <div className="flex justify-between">
        <div className="flex items-center gap-2">
          <Button
            className="!bg-green-600 px-3 py-2 text-white"
            type="button"
            isLoading={loading}
            onClick={addNewField}
          >
            Add New Field
          </Button>
          <Button
            className="!bg-red-600 px-3 py-2 text-white"
            type="button"
            isLoading={loading}
            onClick={removeLastField}
          >
            Remove Field
          </Button>
        </div>
        <Button className="btn-primary" type="submit" isLoading={loading}>
          Update
        </Button>
      </div>
    </form>
  );
};

export default ChicksStockAdjustmentUpdate;
