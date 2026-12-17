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
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline"; // Import the search icon
// Services
import { Link, useNavigate } from "react-router-dom";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import Icon from "@/components/ui/Icon";
import { IoMdAddCircle } from "react-icons/io";
import { MdDeleteSweep } from "react-icons/md";
import { FaTimesCircle } from "react-icons/fa";
import ChildCategoryService from "@/services/ChildCategoryService";
import SubCategoryService from "@/services/SubCategoryService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LbStockAdjustmentService from "./../../services/LbStockAdjustmentService";
import { sectorLabel } from "@/services/SectorService";

// Helper function to generate unique ID
const generateUniqueId = () => {
  return `ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
};

const emptyAdjustmentField = () => ({
  firstProductId: "",
  firstProductStock: "",
  originalFirstProductStock: "",
  firstProductPcsStock: "",
  originalFirstProductPcsStock: "",
  firstProductAdjustmentType: 0,
  secondProductId: "",
  secondProductStock: "",
  originalSecondProductStock: "",
  secondProductPcsStock: "",
  originalSecondProductPcsStock: "",
  secondProductAdjustmentType: 1,
  adjustStock: "",
  adjustPcsStock: "",
  remarks: "",
});

const LbStockAdjustmentForm = () => {
  // Supplementary states
  const [employees, setEmployees] = useState([]);
  const [salesPoints, setSalesPoints] = useState([]);
  const [productCategory, setProductCategory] = useState([]);
  const [productCategoryId, setProductCategoryId] = useState("");
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [firstProductStock, setFirstProductStock] = useState("");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [salesPoint, setSalesPoint] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("");
  const [adjCategory, setAdjCategory] = useState("");
  // const [adjustmentBy, setAdjustmentBy] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState("");
  //const [adjustmentDate, setAdjustmentDate] = useState('');
  const [adjustmentDate, setAdjustmentDate] = useState(
    dayjs().format("YYYY-MM-DD"),
  );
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
  // const [subCategories, setSubCategories] = useState([]);
  // const [childCategories, setChildCategories] = useState([]);
  // const [subCategoryId, setSubCategoryId] = useState('');
  // const [childCategoryId, setChildCategoryId] = useState('');

  const [productData, setProductData] = useState([]);
  const [fields, setFields] = useState([emptyAdjustmentField()]);
  const [productStockMap, setProductStockMap] = useState({});
  const [selectedFirstProducts, setSelectedFirstProducts] = useState([]);
  const [rawProductData, setRawProductData] = useState([]);

  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  async function getSupplements() {
    try {
      const categoryData = await new CategoryService().getCateList();
      const chiData = await new ChildCategoryService().getAll();
      console.log("Child Categories:", chiData);
      const subData = await new SubCategoryService().getAll();
      console.log("subData Categories:", subData);
      const proData = await new ProductService().getApproveProList();
      const empData = await new EmployeeService().getSalesEmpList();
      //const secData = await new SectorService().getSecList();
      const secData = await new SectorService().getSectorFilterList();

      const categoryLists = categoryData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const optProducts = proData?.map((item, i) => ({
        //label: item?.productName,
        label: item?.shortName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const secs = secData?.map((sec) => ({
        //label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        value: sec?.id,
      }));

      setProductCategory(categoryLists);
      setProducts(optProducts);
      setEmployees(emps);
      setSalesPoints(secs);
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

  const handleSearch = (searchTerm) => {
    const results = products.filter((product) =>
      // product.productName.toLowerCase().includes(searchTerm.toLowerCase())
      product.shortName.toLowerCase().includes(searchTerm.toLowerCase()),
    );
    setFilteredProducts(results);
  };

  const calculateTotal = (qty, price) => {
    setSubTotal(qty * price);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      if (!salesPoint || !productCategoryId?.value) {
        throw new Error("Select Sales Point and Product Category first.");
      }
      const running = new Map(productData.map((p) => [String(p.value), {
        kg: Number(p.stock || 0), pcs: Number(p.pcsStock || 0)
      }]));
      for (const [index, row] of fields.entries()) {
        if (!row.firstProductId || !row.secondProductId ||
            String(row.firstProductId) === String(row.secondProductId)) {
          throw new Error(`Select two different products in row ${index + 1}.`);
        }
        const kg = Number(row.adjustStock || 0);
        const pcs = Number(row.adjustPcsStock || 0);
        if (!Number.isFinite(kg) || !Number.isFinite(pcs) || kg < 0 || pcs < 0 ||
            (kg === 0 && pcs === 0)) {
          throw new Error(`Enter valid KG or PCS adjustment in row ${index + 1}.`);
        }
        const first = running.get(String(row.firstProductId));
        const second = running.get(String(row.secondProductId));
        if (!first || !second || first.kg < kg || first.pcs < pcs) {
          throw new Error(`Insufficient KG/PCS stock in row ${index + 1}.`);
        }
        first.kg -= kg;
        first.pcs -= pcs;
        second.kg += kg;
        second.pcs += pcs;
      }

      const payload = {
        salesPoint: salesPoint,
        categoryId: productCategoryId?.value ?? "",
        // subCategoryId: subCategoryId,
        // childCategoryId: childCategoryId,
        adjustmentType: adjustmentType,
        adjCategory: adjCategory,
        adjustmentDate: adjustmentDate,
        // adjustmentBy: adjustmentBy,
        fields: fields,
      };

      console.log("submit data", payload);

      await new LbStockAdjustmentService().create(payload);

      setSuccess("LB adjustment records created successfully!");
      toast.success("LB adjustment records created successfully!");
      navigate("/lb-stock-adj-index");
      // Reset form fields and selected products after successful creation
      resetFormFields();
    } catch (err) {
      console.log(err);
      setError(err?.response?.data?.message || err?.message || "Something went wrong");
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  };

  const resetFormFields = () => {
    setSalesPoint("");
    setAdjustmentType("");
    setAdjCategory("");
    setAdjustmentReason("");
    setAdjustmentDate("");
    setRemarks("");
    setAdjustedBy("");
    setProductId("");
    setQty("");
    setPrice("");
    setSubTotal("");
    setTAmountRecover("");
    setCrBy("");
    setAppBy("");
    setStatus("");

    // Clear fields and selectedFirstProducts
    setFields([emptyAdjustmentField()]);
    setProductStockMap({});
    setSelectedFirstProducts([]);
  };

  // Derive projected stocks from the selected sector/category's original balances.
  // Never overwrite original balances: multiple rows must not double-count stock.
  const recalculateFields = (rows, stockOptions = productData) => {
    const stockById = new Map(stockOptions.map((p) => [String(p.value), p]));
    const running = new Map();
    const getStock = (id) => {
      if (!id) return { kg: "", pcs: "" };
      const key = String(id);
      if (!running.has(key)) {
        const p = stockById.get(key);
        if (!p) return { kg: "", pcs: "" };
        running.set(key, { kg: Number(p.stock || 0), pcs: Number(p.pcsStock || 0) });
      }
      return running.get(key);
    };

    return rows.map((row) => {
      const first = getStock(row.firstProductId);
      const second = getStock(row.secondProductId);
      const kg = Number(row.adjustStock || 0);
      const pcs = Number(row.adjustPcsStock || 0);
      const originalFirst = stockById.get(String(row.firstProductId));
      const originalSecond = stockById.get(String(row.secondProductId));
      const updated = {
        ...row,
        originalFirstProductStock: originalFirst ? String(originalFirst.stock) : "",
        originalSecondProductStock: originalSecond ? String(originalSecond.stock) : "",
        originalFirstProductPcsStock: originalFirst ? String(originalFirst.pcsStock) : "",
        originalSecondProductPcsStock: originalSecond ? String(originalSecond.pcsStock) : "",
      };
      if (first.kg !== "") {
        first.kg -= kg;
        first.pcs -= pcs;
        updated.firstProductStock = String(first.kg);
        updated.firstProductPcsStock = String(first.pcs);
      } else {
        updated.firstProductStock = "";
        updated.firstProductPcsStock = "";
      }
      if (second.kg !== "") {
        second.kg += kg;
        second.pcs += pcs;
        updated.secondProductStock = String(second.kg);
        updated.secondProductPcsStock = String(second.pcs);
      } else {
        updated.secondProductStock = "";
        updated.secondProductPcsStock = "";
      }
      return updated;
    });
  };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;
    setFields((previous) => {
      const next = previous.map((row) => ({ ...row }));
      next[index][name] = value;
      // Both quantities use their original product balances, and the
      // calculated stock shown in the form updates immediately.
      return recalculateFields(next);
    });
  };

  const addNewField = () => setFields((previous) => [...previous, emptyAdjustmentField()]);

  const removeLastField = () => setFields((previous) =>
    recalculateFields(previous.length > 1 ? previous.slice(0, -1) : [emptyAdjustmentField()])
  );

  const dummyRegister = () => {};


  // The endpoint reads live-bird stock by the selected sector AND category.
  const loadCategoryProducts = async (categoryOption, sectorId) => {
    setProductData([]);
    setRawProductData([]);
    setFields([emptyAdjustmentField()]);
    if (!categoryOption?.value || !sectorId) return;
    try {
      const rows = await new ProductService().getLbAdjustmentProducts(
        categoryOption.value,
        sectorId,
      );
      const options = rows.map((item) => ({
        label: `${item.shortName || item.productName} (KG: ${item.closingBalance ?? 0}, PCS: ${item.pcsClosingBalance ?? 0})`,
        value: item.id,
        stock: Number(item.closingBalance ?? 0),
        pcsStock: Number(item.pcsClosingBalance ?? 0),
      }));
      setRawProductData(rows);
      setProductData(options);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load live bird stocks");
    }
  };

  const handleCategoryChange = async (selectedOption) => {
    setProductCategoryId(selectedOption);
    await loadCategoryProducts(selectedOption, salesPoint);
  };

  const handleSalesPointChange = (event) => {
    const nextSector = event.target.value;
    setSalesPoint(nextSector);
    loadCategoryProducts(productCategoryId, nextSector);
  };

  console.log("filds", fields);
  console.log("product data", rawProductData);

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleCreate}
    >
      <div className="flex justify-end">
        <Link to="/lb-stock-adj-index">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <h5 className="">Create LB Stock Adjustment</h5>

      <div className="my-4 grid grid-cols-4 gap-2 rounded-lg border-blue-600 bg-white p-4 shadow-neutral-400 dark:border dark:bg-[#0F172A]">
        <div className="w-full">
          <label className="form-label my-2 mb-0">Sales Point</label>
          <Select
            placeholder="Select Point"
            options={salesPoints}
            value={salesPoint}
            onChange={handleSalesPointChange}
            register={dummyRegister}
            className="form-label mb-0"
          />
        </div>
       

        <div className="w-full">
          <label className="form-label my-2 mb-0">Product Category</label>
          <Select2
            className="react-select"
            classNamePrefix="select"
            options={productCategory}
            value={productCategoryId}
            onChange={handleCategoryChange}
            isClearable
            placeholder="Select category"
          />
        </div>

      
        <Select
          label="Adjustment Category"
          placeholder="Adjustment Category"
          options={[
            {
              label: " Due to Broken,Liquid Occured",
              value: " Due to Broken,Liquid Occured",
            },
            { label: " Due to Wastage", value: " Due to Wastage" },
            { label: " Wrong Sale", value: " Wrong Sale" },
            {
              label: " Received in Wrong Grading",
              value: " Received in Wrong Grading",
            },
            { label: " Wrong Transfer", value: " Wrong Transfer" },
            { label: " Wrong Production", value: " Wrong Production" },
          ]}
          value={adjCategory}
          onChange={(e) => setAdjCategory(e.target.value)}
          register={dummyRegister}
        />
        <Textinput
          label="Adjustment Date"
          placeholder="Adjustment Date"
          type="date"
          value={adjustmentDate}
          //onChange={(e) => setAdjustmentDate(e.target.value)}
          register={dummyRegister}
          required
        />
       
      </div>

      <h5 className="mt-9 text-center">Adjust Product Stock</h5>

      {fields.map((field, i) => (
        <div
          key={i}
          className="my-4 grid w-full grid-cols-1 gap-3 rounded-lg border-blue-600 bg-white p-4 shadow-neutral-400 dark:border dark:bg-[#0F172A] md:grid-cols-6 xl:grid-cols-12"
        >
          <div className="min-w-0 md:col-span-3 xl:col-span-2">
            <label className="mb-1 block text-sm font-medium">
              Product (-)
            </label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              label="Product"
              placeholder="Select Product"
              // options={productData?.filter(
              //   (p) => !selectedFirstProducts.includes(p.value)
              // )}
              options={productData?.map((p) => p)}
              isClearable
              name="firstProductId"
              value={
                productData.find((p) => p.value === field.firstProductId) ||
                null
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
              register={dummyRegister}
            />
          </div>
          <div className="min-w-0 md:col-span-1 xl:col-span-1">
            <Textinput
              label="Stock (-)"
              placeholder="Stock"
              type="number"
              value={field.firstProductStock}
              readonly={true}
              className="w-full min-w-0"
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              name="firstProductStock"
              register={dummyRegister}
            />
          </div>
          <div className="min-w-0 md:col-span-2 xl:col-span-1">
            <Textinput
              label="PCS Stock (-)"
              placeholder="PCS"
              type="number"
              value={field.firstProductPcsStock}
              readonly={true}
              name="firstProductPcsStock"
              register={dummyRegister}
            />
          </div>
          <div className="min-w-0 md:col-span-3 xl:col-span-2">
            <label className="mb-1 block text-sm font-medium">
              Product (+)
            </label>
            <Select2
              className="react-select"
              classNamePrefix="select"
              label="Product"
              placeholder="Select Product"
              options={productData?.filter(
                (p) => p.value !== field.firstProductId,
              )}
              isClearable
              name="secondProductId"
              value={
                productData.find((p) => p.value === field.secondProductId) ||
                null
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
              register={dummyRegister}
            />
          </div>
          <div className="min-w-0 md:col-span-1 xl:col-span-1">
            <Textinput
              label="Stock (+)"
              placeholder="Stock"
              type="number"
              value={field.secondProductStock}
              readonly={true}
              className="w-full min-w-0"
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              name="secondProductStock"
              register={dummyRegister}
            />
          </div>
          <div className="min-w-0 md:col-span-2 xl:col-span-1">
            <Textinput
              label="PCS Stock (+)"
              placeholder="PCS"
              type="number"
              value={field.secondProductPcsStock}
              readonly={true}
              name="secondProductPcsStock"
              register={dummyRegister}
            />
          </div>
          <div className="min-w-0 md:col-span-2 xl:col-span-1">
          <Textinput
            label="Adjust Stock"
            placeholder="Adjust Stock"
            type="number"
            value={field.adjustStock}
            name="adjustStock"
            className="w-full min-w-0"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />
          </div>

          <div className="min-w-0 md:col-span-2 xl:col-span-1">
          <Textinput
            label="Adjust PCS"
            placeholder="Adjust PCS"
            type="number"
            value={field.adjustPcsStock}
            name="adjustPcsStock"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />
          </div>

          <div className="flex min-w-0 flex-col gap-1 md:col-span-2 xl:col-span-2">
            <label htmlFor="" className="text-sm">
              Remarks
            </label>

            <textarea
              placeholder="Remarks"
              value={field.remarks}
              onChange={(e) => handleFieldChange(e, i)}
              name="remarks"
              id=""
              className="min-h-[38px] w-full resize-y rounded border bg-transparent p-2 focus:outline-gray-400"
              {...dummyRegister}
            ></textarea>
          </div>
        </div>
      ))}

      {success && <Alert label={success} className="alert-success my-2" />}
      {error && <Alert label={error} className="alert-danger my-2" />}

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
          Create
        </Button>
      </div>
    </form>
  );
};

export default LbStockAdjustmentForm;
