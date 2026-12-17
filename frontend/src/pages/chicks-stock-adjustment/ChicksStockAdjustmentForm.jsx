import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Button from "@/components/ui/Button";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import Select2 from "react-select";
import Alert from "@/components/ui/Alert";
import { Link, useNavigate } from "react-router-dom";
import ProductService from "@/services/ProductService";
import EmployeeService from "@/services/EmployeeService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import Fileinput from "@/components/ui/Fileinput";
import ChicksStockAdjustmentService from "@/services/ChicksStockAdjustmentService";
import ChicksStockService from "@/services/ChicksStockService";
import { useSelector, useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import { getErrorMessage } from "@/lib/errorEnvelope";

const generateUniqueId = () =>
  `ADJ-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

const ChicksStockAdjustmentForm = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const { darkMode } = useSelector((s) => s.layout || {});
  const isDark = typeof darkMode === "boolean" ? darkMode : isDarkMode;

  const labelOf = (opt = {}) => {
    const name = opt.shortname || opt.label || "";
    if (!opt.batchNo) return name;
    return `${name} | B:${opt.batchNo} | A:${opt.approxQty}, F:${opt.finalQty}, S:${opt.closingBalance}`;
  };

  const findSelected = (groups = [], productId, batchNo) => {
    for (const g of groups || []) {
      const hit = g?.options?.find(
        (o) => o.productId === productId && o.batchNo === batchNo,
      );
      if (hit) return hit;
    }
    return null;
  };

  const CONTROL_H = 42;
  const selectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: CONTROL_H,
      height: CONTROL_H,
      backgroundColor: isDark ? "#0F172A" : "#fff",
      borderColor: state.isFocused
        ? isDark
          ? "#475569"
          : "#60A5FA"
        : isDark
          ? "#334155"
          : "#CBD5E1",
      boxShadow: "none",
    }),
    valueContainer: (base) => ({
      ...base,
      height: CONTROL_H,
      padding: "4px 8px",
    }),
    indicatorsContainer: (base) => ({ ...base, height: CONTROL_H }),
    input: (base) => ({ ...base, margin: 0, padding: 0 }),
    placeholder: (base) => ({ ...base, lineHeight: `${CONTROL_H - 14}px` }),
    singleValue: (base) => ({
      ...base,
      lineHeight: `${CONTROL_H - 14}px`,
      fontWeight: 600,
      color: isDark ? "#E5E7EB" : "#0F172A",
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
    }),
    menu: (base) => ({
      ...base,
      zIndex: 40,
      backgroundColor: isDark ? "#0B1220" : "#fff",
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? isDark
          ? "#1F2937"
          : "#E5E7EB"
        : state.isFocused
          ? isDark
            ? "#111827"
            : "#F1F5F9"
          : "transparent",
      color: isDark ? "#E5E7EB" : "#0F172A",
      cursor: "pointer",
    }),
  };

  // data states
  const [employees, setEmployees] = useState([]);
  const [salesPoints, setSalesPoints] = useState([]);
  const [products, setProducts] = useState([]);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [salesPoint, setSalesPoint] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("");
  const [adjCategory, setAdjCategory] = useState("");
  const [image, setImage] = useState(null);
  const [referenceId, setReferenceId] = useState("");
  const [referenceType, setReferenceType] = useState("");
  const [totalLossAmount, setTotalLossAmount] = useState("");
  const [adjustmentDate, setAdjustmentDate] = useState(
    dayjs().format("YYYY-MM-DD"),
  );
  const [salesPerson, setSalesPerson] = useState("");

  const [productData, setProductData] = useState([]); // grouped product+batch
  const [rawProductData, setRawProductData] = useState([]);
  const [productStockMap, setProductStockMap] = useState({});
  const [selectedFirstProducts, setSelectedFirstProducts] = useState([]);

  // fields carry explicit first/second batch keys
  const [fields, setFields] = useState([
    {
      firstProductId: "",
      firstProductStock: "",
      firstProductAdjustmentType: 0,
      firstProductBatchNo: "",

      secondProductId: "",
      secondProductStock: "",
      secondProductAdjustmentType: 1,
      secondProductBatchNo: "",

      adjustStock: "",
      batchNo: "", // mirror of firstProductBatchNo for BE back-compat
      price: "",
      lossAmount: "",
      remarks: "",
    },
  ]);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveChicksProducts();
      const empData = await new EmployeeService().withoutProductionFarm();
      const secData = await new SectorService().getSectorTypeFilterList();

      const optProducts = proData?.map((item, i) => ({
        label: item?.shortName,
        value: item?.id || i,
      }));

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
      }));

      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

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
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  // fetch sector-wise product/batch list
  useEffect(() => {
    const fetchSectorProducts = async () => {
      if (!salesPoint) return;
      try {
        const data = await new ChicksStockService().getSectorProductBatches(
          salesPoint,
        );
        const grouped = data.map((product) => ({
          label: product.shortname,
          options: product.batches.map((batch) => ({
            label: `Batch: ${batch.batchNo} | A: ${batch.approxQty}, F:${batch.finalQty}, S:${batch.closingBalance}`,
            value: `${product.productId}-${batch.batchNo}`,
            productId: product.productId,
            batchNo: batch.batchNo,
            closingBalance: batch.closingBalance,
            approxQty: batch.approxQty,
            finalQty: batch.finalQty,
            shortname: product.shortname,
          })),
        }));
        setProductData(grouped);
        setRawProductData(data);
      } catch (err) {
        console.error("Failed to fetch sector wise product batches:", err);
      }
    };
    fetchSectorProducts();
  }, [salesPoint]);

  // ------- helpers to build filtered options for (+) side ----------
  const getSecondOptions = (rowIndex) => {
    const firstPid = Number(fields?.[rowIndex]?.firstProductId) || null;
    const groups = Array.isArray(productData) ? productData : [];
    return groups
      .map((g) => {
        const opts = (g.options || []).filter((o) => o.productId !== firstPid);
        return opts.length ? { ...g, options: opts } : null;
      })
      .filter(Boolean);
  };

  // ------------------ submit -------------------
  const handleCreate = async (e) => {
    e.preventDefault();

    // front-end validations
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];

      if (!f.firstProductId || !f.firstProductBatchNo) {
        toast.error(`Row ${i + 1}: Select Product (-) with Batch`);
        return;
      }
      if (!f.secondProductId || !f.secondProductBatchNo) {
        toast.error(`Row ${i + 1}: Select Product (+) with Batch`);
        return;
      }
      if (Number(f.firstProductId) === Number(f.secondProductId)) {
        toast.error(`Row ${i + 1}: (+) product cannot be same as (-) product`);
        return;
      }
      if (!f.adjustStock || Number(f.adjustStock) <= 0) {
        toast.error(`Row ${i + 1}: Adjust Stock must be > 0`);
        return;
      }
    }

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      // mirror for BE back-compat
      const normalizedFields = fields.map((f) => ({
        ...f,
        batchNo: f.firstProductBatchNo || f.batchNo || "",
      }));

      const payload = {
        salesPoint,
        salesPerson,
        adjustmentType,
        adjCategory,
        adjustmentDate,
        referenceId,
        referenceType,
        totalLossAmount,
        image,
        fields: normalizedFields,
      };

      console.log("submit data", payload);

      await new ChicksStockAdjustmentService().create(payload);

      setSuccess("Chicks adjustment records created successfully!");
      toast.success("Chicks adjustment records created successfully!");
      navigate("/Chicks-stock-adj-index");
      resetFormFields();
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors || {});
    }
    setLoading(false);
  };

  const resetFormFields = () => {
    setSalesPoint("");
    setAdjustmentType("");
    setAdjCategory("");
    setAdjustmentDate(dayjs().format("YYYY-MM-DD"));
    setReferenceId("");
    setReferenceType("");
    setImage(null);
    setSalesPerson("");
    setTotalLossAmount("");
    setFields([
      {
        firstProductId: "",
        firstProductStock: "",
        firstProductAdjustmentType: 0,
        firstProductBatchNo: "",

        secondProductId: "",
        secondProductStock: "",
        secondProductAdjustmentType: 1,
        secondProductBatchNo: "",

        adjustStock: "",
        batchNo: "",
        price: "",
        lossAmount: "",
        remarks: "",
      },
    ]);
    setSelectedFirstProducts([]);
  };

  const handleFieldChange = async (e, index) => {
    const { name, value } = e.target;
    const updatedFields = [...fields];
    const prevFirstProductId = fields[index].firstProductId;

    updatedFields[index][name] = value;

    if ((name === "firstProductId" || name === "secondProductId") && value) {
      const productId = parseInt(value);
      const existingStock = productStockMap[productId];
      const product = rawProductData.find((p) => p.productId === productId);

      if (!existingStock && product) {
        const totalStock = product?.batches?.reduce(
          (sum, b) => sum + parseFloat(b.closingBalance || 0),
          0,
        );
        const firstBatch = product?.batches?.[0];

        setProductStockMap((prevMap) => ({
          ...prevMap,
          [productId]: {
            originalStock: totalStock || 0,
            batches: product.batches || [],
          },
        }));

        if (name === "firstProductId") {
          updatedFields[index].firstProductStock =
            firstBatch?.closingBalance || totalStock;
          updatedFields[index].originalFirstProductStock =
            firstBatch?.closingBalance || totalStock;

          updatedFields[index].firstProductBatchNo = firstBatch?.batchNo || "";
          updatedFields[index].batchNo =
            updatedFields[index].firstProductBatchNo;

          // if second matches first, clear it
          if (
            updatedFields[index].secondProductId &&
            Number(updatedFields[index].secondProductId) === Number(productId)
          ) {
            updatedFields[index].secondProductId = "";
            updatedFields[index].secondProductBatchNo = "";
            updatedFields[index].secondProductStock = "";
            updatedFields[index].originalSecondProductStock = "";
            toast.info(
              `Row ${index + 1}: (+) product cleared (same as (-) not allowed)`,
            );
          }
        } else {
          updatedFields[index].secondProductStock = totalStock || 0;
          updatedFields[index].originalSecondProductStock = totalStock || 0;
        }
      } else if (existingStock) {
        const totalStock = existingStock.originalStock || 0;
        const firstBatch = existingStock.batches?.[0];

        if (name === "firstProductId") {
          updatedFields[index].firstProductStock =
            firstBatch?.closingBalance || totalStock;
          updatedFields[index].originalFirstProductStock =
            firstBatch?.closingBalance || totalStock;

          updatedFields[index].firstProductBatchNo = firstBatch?.batchNo || "";
          updatedFields[index].batchNo =
            updatedFields[index].firstProductBatchNo;

          if (
            updatedFields[index].secondProductId &&
            Number(updatedFields[index].secondProductId) === Number(productId)
          ) {
            updatedFields[index].secondProductId = "";
            updatedFields[index].secondProductBatchNo = "";
            updatedFields[index].secondProductStock = "";
            updatedFields[index].originalSecondProductStock = "";
            toast.info(
              `Row ${index + 1}: (+) product cleared (same as (-) not allowed)`,
            );
          }
        } else {
          updatedFields[index].secondProductStock = totalStock;
          updatedFields[index].originalSecondProductStock = totalStock;
        }
      }

      if (name === "firstProductId") {
        setSelectedFirstProducts((prev) => {
          const next = [...prev];
          if (prevFirstProductId) {
            const idx = next.indexOf(prevFirstProductId);
            if (idx > -1) next.splice(idx, 1);
          }
          if (productId && !next.includes(productId)) next.push(productId);
          return next;
        });
      }
    }

    if (name === "adjustStock") {
      const adj = Number(value) || 0;
      const originalFirst =
        Number(updatedFields[index].originalFirstProductStock) || 0;
      const originalSecond =
        Number(updatedFields[index].originalSecondProductStock) || 0;

      if (originalFirst >= adj) {
        updatedFields[index].firstProductStock = (
          originalFirst - adj
        ).toString();
        updatedFields[index].secondProductStock = (
          originalSecond + adj
        ).toString();

        setProductStockMap((prev) => ({
          ...prev,
          [updatedFields[index].firstProductId]: {
            ...prev[updatedFields[index].firstProductId],
            originalStock: originalFirst - adj,
          },
          [updatedFields[index].secondProductId]: {
            ...prev[updatedFields[index].secondProductId],
            originalStock: originalSecond + adj,
          },
        }));
      } else {
        toast.error("Not enough stock in first product to adjust.");
      }
    }

    const adjQty = Number(updatedFields[index].adjustStock) || 0;
    const price = Number(updatedFields[index].price) || 0;
    updatedFields[index].lossAmount = (adjQty * price).toFixed(2);

    setFields(updatedFields);
  };

  // (–) side: product+batch selected
  const handleFirstProductChange = (opt, i) => {
    const updated = [...fields];
    updated[i].firstProductId = opt?.productId || "";
    updated[i].firstProductBatchNo = opt?.batchNo || "";
    updated[i].batchNo = updated[i].firstProductBatchNo; // mirror
    updated[i].firstProductStock = opt?.closingBalance || "";
    updated[i].originalFirstProductStock = opt?.closingBalance || "";

    // if (+) already same product, clear (+)
    if (
      updated[i].secondProductId &&
      Number(updated[i].secondProductId) === Number(updated[i].firstProductId)
    ) {
      updated[i].secondProductId = "";
      updated[i].secondProductBatchNo = "";
      updated[i].secondProductStock = "";
      updated[i].originalSecondProductStock = "";
      toast.info(`Row ${i + 1}: (+) product cleared (same as (-) not allowed)`);
    }

    setFields(updated);

    setProductStockMap((prev) => ({
      ...prev,
      [opt?.productId]: {
        originalStock: Number(opt?.closingBalance) || 0,
        batches: [opt],
      },
    }));

    setSelectedFirstProducts((prev) => {
      const s = new Set(prev);
      if (opt?.productId) s.add(opt.productId);
      return Array.from(s);
    });
  };

  // (+) side: product+batch selected (block same product as (-))
  const handleSecondProductChange = (opt, i) => {
    const firstPid = Number(fields[i]?.firstProductId) || null;
    if (opt?.productId && Number(opt.productId) === firstPid) {
      toast.error(`Row ${i + 1}: (+) product cannot be same as (-) product`);
      return; // stop selecting
    }

    const updated = [...fields];
    updated[i].secondProductId = opt?.productId || "";
    updated[i].secondProductBatchNo = opt?.batchNo || "";
    updated[i].secondProductStock = opt?.closingBalance || "";
    updated[i].originalSecondProductStock = opt?.closingBalance || "";
    setFields(updated);

    setProductStockMap((prev) => ({
      ...prev,
      [opt?.productId]: {
        originalStock: Number(opt?.closingBalance) || 0,
        batches: [opt],
      },
    }));
  };

  useEffect(() => {
    const total = fields.reduce(
      (sum, f) => sum + (parseFloat(f.lossAmount || 0) || 0),
      0,
    );
    setTotalLossAmount(total.toFixed(2));
  }, [fields]);

  const addNewField = () => {
    setFields((prev) => [
      ...prev,
      {
        firstProductId: "",
        firstProductStock: "",
        firstProductAdjustmentType: 0,
        firstProductBatchNo: "",

        secondProductId: "",
        secondProductStock: "",
        secondProductAdjustmentType: 1,
        secondProductBatchNo: "",

        adjustStock: "",
        batchNo: "",
        price: "",
        lossAmount: "",
        remarks: "",
      },
    ]);
  };

  const removeLastField = () => {
    const updated = [...fields];
    if (updated.length > 0) {
      updated.pop();
      setFields(updated);
    }
  };

  const dummyRegister = () => {};

  return (
    <form
      className="text-base text-slate-600 dark:text-slate-300"
      onSubmit={handleCreate}
    >
      <div className="flex justify-end">
        <Link to="/chicks-stock-adj-index">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <h5 className="">Create Chicks Stock Adjustment</h5>

      <div className="my-4 grid grid-cols-5 gap-2 rounded-lg border-blue-600 bg-white p-4 shadow-neutral-400 dark:border dark:bg-[#0F172A]">
        <div className="w-full">
          <label className="form-label my-2 mb-0">Sales Point</label>
          <Select
            placeholder="Select Point"
            options={salesPoints}
            value={salesPoint}
            onChange={(e) => setSalesPoint(e.target.value)}
            register={dummyRegister}
            className="form-label mb-0"
          />
        </div>

        <div className="w-full">
          <label className="form-label my-2 mb-0">Sales Person</label>
          <Select2
            className="react-select form-label mb-0"
            classNamePrefix="select"
            placeholder="Select sales person"
            options={employees}
            value={employees.find((emp) => emp.value === salesPerson) || null}
            onChange={(opt) => setSalesPerson(opt ? opt.value : "")}
            isClearable
            required
          />
        </div>

        <Select
          label="Adjustment Category"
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
            { label: "Production Overcount", value: "Production Overcount" },
            { label: "Production Undercount", value: "Production Undercount" },
            {
              label: "Hatch Failure Correction",
              value: "Hatch Failure Correction",
            },
            {
              label: "Grading Error Adjustment",
              value: "Grading Error Adjustment",
            },
            { label: "Lost or Untraceable", value: "Lost or Untraceable" },
          ]}
          value={adjCategory}
          onChange={(e) => setAdjCategory(e.target.value)}
          register={dummyRegister}
        />

        <Textinput
          label="Adjustment Date"
          type="date"
          value={adjustmentDate}
          register={dummyRegister}
          required
        />

        <Textinput
          label="Reference Id"
          type="text"
          value={referenceId}
          onChange={(e) => setReferenceId(e.target.value)}
          register={dummyRegister}
        />

        <Select
          label="Reference Type"
          placeholder="Reference Type"
          options={[
            { label: "Production", value: "Production" },
            { label: "Ledger", value: "Ledger" },
            { label: "Stocks", value: "Stocks" },
          ]}
          value={referenceType}
          onChange={(e) => setReferenceType(e.target.value)}
          register={dummyRegister}
        />

        <div className="w-full">
          <label className="form-label mb-0">Image</label>
          <Fileinput
            preview
            selectedFile={image}
            label={image?.name || "Image"}
            className="my-4"
            onChange={(e) => setImage(e?.target?.files[0])}
          />
        </div>
      </div>

      <h5 className="mt-9 text-center">Adjust Product Stock</h5>

      {fields.map((field, i) => (
        <div
          key={i}
          className="my-4 flex w-full flex-wrap gap-2 rounded-lg border-blue-600 bg-white p-4 shadow-neutral-400 dark:border dark:bg-[#0F172A] md:flex-nowrap"
        >
          {/* Product (-) with batch */}
          <div className="flex-grow">
            <label className="mb-1 block text-sm font-medium">
              Product (-)
            </label>
            <Select2
              className="react-select w-full"
              classNamePrefix="select"
              placeholder="Product with batch"
              options={productData}
              isClearable
              name={`firstProductId-${i}`}
              styles={selectStyles}
              getOptionLabel={labelOf}
              getOptionValue={(o) => `${o.productId}-${o.batchNo}`}
              value={findSelected(
                productData,
                field.firstProductId,
                field.firstProductBatchNo,
              )}
              onChange={(opt) => handleFirstProductChange(opt || {}, i)}
            />
          </div>

          <div>
            <Textinput
              label="Stock (-)"
              type="number"
              value={field.firstProductStock}
              readOnly={true}
              className="min-w-20 max-w-24"
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              name="firstProductStock"
              register={dummyRegister}
            />
          </div>

          {/* Product (+) with batch – filtered to exclude (-) product */}
          <div className="flex-grow">
            <label className="mb-1 block text-sm font-medium">
              Product (+)
            </label>
            <Select2
              className="react-select w-full"
              classNamePrefix="select"
              placeholder="Product (+) with batch"
              options={getSecondOptions(i)}
              isClearable
              name={`secondProduct-${i}`}
              styles={selectStyles}
              getOptionLabel={labelOf}
              getOptionValue={(o) => `${o.productId}-${o.batchNo}`}
              value={findSelected(
                productData,
                field.secondProductId,
                field.secondProductBatchNo,
              )}
              onChange={(opt) => handleSecondProductChange(opt || {}, i)}
            />
          </div>

          <div>
            <Textinput
              label="Stock (+)"
              type="number"
              value={field.secondProductStock}
              readOnly={true}
              className="min-w-20 max-w-24"
              classLabel="mb-1 text-sm text-gray-600 font-medium"
              name="secondProductStock"
              register={dummyRegister}
            />
          </div>

          <Textinput
            label="Adj Stock"
            type="number"
            value={field.adjustStock}
            name="adjustStock"
            className="max-w-28"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />

          <Textinput
            label="Price"
            type="number"
            value={field.price}
            name="price"
            className="max-w-28"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />

          <Textinput
            label="LossA"
            type="number"
            value={field.lossAmount}
            name="lossAmount"
            className="max-w-28"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            onChange={(e) => handleFieldChange(e, i)}
            register={dummyRegister}
          />

          {/* readonly batch display */}
          <Textinput
            label="Batch (-)"
            type="text"
            value={field.firstProductBatchNo}
            name="firstProductBatchNo"
            className="max-w-36"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            register={dummyRegister}
            disabled
          />
          <Textinput
            label="Batch (+)"
            type="text"
            value={field.secondProductBatchNo}
            name="secondProductBatchNo"
            className="max-w-36"
            classLabel="mb-1 text-sm text-gray-600 font-medium"
            register={dummyRegister}
            disabled
          />

          <div className="flex w-[150px] flex-shrink-0 flex-col gap-1">
            <label className="text-sm">Remarks</label>
            <textarea
              placeholder="Remarks"
              value={field.remarks}
              onChange={(e) => handleFieldChange(e, i)}
              name="remarks"
              className="resize-none rounded border bg-transparent p-2 focus:outline-gray-400"
              rows={1}
            />
          </div>
        </div>
      ))}

      <div className="mt-4 flex justify-end pr-4 text-lg font-semibold">
        Total Loss Amount:{" "}
        <span className="ml-2 text-red-600">{totalLossAmount} ৳</span>
      </div>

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

export default ChicksStockAdjustmentForm;
