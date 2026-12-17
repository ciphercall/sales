import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import Select2 from "react-select";
import { toast } from "react-toastify";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import CategoryService from "@/services/CategoryService";
import ProductService from "@/services/ProductService";
import SectorService, { sectorLabel } from "@/services/SectorService";
import LbStockAdjustmentService from "@/services/LbStockAdjustmentService";
import { handleSidebarCollapsed } from "@/store/layout";

const emptyField = () => ({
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

const adjustmentCategories = [
  "Due to Broken, Liquid Occurred",
  "Due to Wastage",
  "Wrong Sale",
  "Received in Wrong Grading",
  "Wrong Transfer",
  "Wrong Production",
].map((label) => ({ value: label, label }));

const same = (a, b) => String(a ?? "") === String(b ?? "");
const quantity = (value) => Number(value || 0);
const dateOnly = (date) => date ? String(date).slice(0, 10) : "";
const numberOrBlank = (value) => value == null ? "" : String(value);

// The stock API returns the live balances for the selected sales point and category.
const stockOption = (item) => ({
  value: String(item.id),
  label: `${item.shortName || item.productName || `Product ${item.id}`} (KG: ${item.closingBalance ?? 0}, PCS: ${item.pcsClosingBalance ?? 0})`,
  stock: quantity(item.closingBalance),
  pcsStock: quantity(item.pcsClosingBalance),
});

function QuantityField({ label, name, value, onChange, readOnly = false, step = "0.01" }) {
  return (
    <div className="min-w-0">
      <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </label>
      <input
        type="number"
        name={name}
        min={readOnly ? undefined : "0"}
        step={step}
        value={value ?? ""}
        onChange={onChange}
        readOnly={readOnly}
        placeholder={readOnly ? "Stock" : "Adjust"}
        className={`form-control !h-[38px] !min-h-[38px] w-full min-w-0 rounded-md px-2 text-sm ${
          readOnly ? "cursor-default bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-100" : ""
        }`}
      />
    </div>
  );
}

/** Update ONLY LB stock adjustment records. Feed stock adjustment is a separate module. */
export default function LbStockAdjustmentUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [salesPoints, setSalesPoints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [salesPoint, setSalesPoint] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [adjCategory, setAdjCategory] = useState("");
  const [adjustmentDate, setAdjustmentDate] = useState("");
  const [adjId, setAdjId] = useState("");
  const [status, setStatus] = useState("");
  const [products, setProducts] = useState([]);
  const [field, setField] = useState(emptyField());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reload, setReload] = useState(0);
  const service = useMemo(() => new LbStockAdjustmentService(), []);
  const productService = useMemo(() => new ProductService(), []);

  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  // Load options and the existing adjustment together, avoiding stale state in effects.
  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [categoryList, sectorList, detail] = await Promise.all([
          new CategoryService().getCateList(),
          new SectorService().getSectorFilterList(),
          service.getAdjustmentDetails(id),
        ]);
        if (!active) return;
        const categoryOptions = (categoryList ?? []).map((item) => ({
          value: String(item.id), label: item.name,
        }));
        const sectorOptions = (sectorList ?? []).map((item) => ({
          value: String(item.id),
          label: `${sectorLabel(item)} (${Number(item.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
        }));
        const adjustments = [...(detail?.Adjustments ?? [])].sort((a, b) => Number(a.id) - Number(b.id));
        if (adjustments.length !== 2) {
          throw new Error("This update endpoint requires exactly two adjustment entries.");
        }
        const minus = adjustments.find((item) => same(item.adjType, 0)) ?? adjustments[0];
        const plus = adjustments.find((item) => same(item.adjType, 1)) ?? adjustments[1];
        const sector = String(minus.sectorId ?? plus.sectorId ?? "");
        // Category ID is preferred. The older details API only returns a category name.
        const category = String(
          minus.categoryId ?? plus.categoryId ??
          categoryOptions.find((option) => option.label?.trim().toLowerCase() === String(detail?.["Product Category"] ?? "").trim().toLowerCase())?.value ?? ""
        );
        if (!sector || !category) {
          throw new Error("Sector or product category could not be resolved from adjustment details.");
        }
        const optionsResponse = await productService.getLbAdjustmentProducts(category, sector);
        if (!active) return;
        const available = (Array.isArray(optionsResponse) ? optionsResponse : optionsResponse?.data ?? []).map(stockOption);
        // Preserve an existing selection even when stock API no longer lists it.
        for (const existing of [minus, plus]) {
          if (!available.some((p) => same(p.value, existing.productId))) {
            available.push({
              value: String(existing.productId),
              label: existing.product?.shortName || existing.product?.productName || `Product #${existing.productId} (saved)`,
              stock: quantity(existing.initialQty),
              pcsStock: quantity(existing.initialPcsQty),
            });
          }
        }
        setCategories(categoryOptions);
        setSalesPoints(sectorOptions);
        setProducts(available);
        setCategoryId(category);
        setSalesPoint(sector);
        setAdjId(String(minus.adjId ?? id));
        setAdjCategory(detail?.["Adjustment Category"] ?? minus.adjCategory ?? "");
        setAdjustmentDate(dateOnly(detail?.["Adjustment Date"] ?? minus.date));
        setStatus(String(minus.status ?? ""));
        setField({
          firstProductId: String(minus.productId),
          originalFirstProductStock: numberOrBlank(minus.initialQty),
          firstProductStock: numberOrBlank(minus.finalQty ?? (quantity(minus.initialQty) - quantity(minus.adjQty))),
          originalFirstProductPcsStock: numberOrBlank(minus.initialPcsQty),
          firstProductPcsStock: numberOrBlank(minus.finalPcsQty ?? (quantity(minus.initialPcsQty) - quantity(minus.adjPcsQty))),
          firstProductAdjustmentType: 0,
          secondProductId: String(plus.productId),
          originalSecondProductStock: numberOrBlank(plus.initialQty),
          secondProductStock: numberOrBlank(plus.finalQty ?? (quantity(plus.initialQty) + quantity(plus.adjQty))),
          originalSecondProductPcsStock: numberOrBlank(plus.initialPcsQty),
          secondProductPcsStock: numberOrBlank(plus.finalPcsQty ?? (quantity(plus.initialPcsQty) + quantity(plus.adjPcsQty))),
          secondProductAdjustmentType: 1,
          adjustStock: numberOrBlank(minus.adjQty),
          adjustPcsStock: numberOrBlank(minus.adjPcsQty),
          remarks: minus.note ?? "",
        });
      } catch (err) {
        if (active) {
          const message = err?.response?.data?.message || err.message || "Unable to load adjustment.";
          setError(message);
          toast.error(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id, reload, service, productService]);

  // A product change must read the newly selected product's sector/category-specific stock.
  // Existing selections continue to use their saved initial balances until changed.
  const recalculate = (current) => {
    const kg = quantity(current.adjustStock);
    const pcs = quantity(current.adjustPcsStock);
    return {
      ...current,
      firstProductStock: current.firstProductId ? String(quantity(current.originalFirstProductStock) - kg) : "",
      firstProductPcsStock: current.firstProductId ? String(quantity(current.originalFirstProductPcsStock) - pcs) : "",
      secondProductStock: current.secondProductId ? String(quantity(current.originalSecondProductStock) + kg) : "",
      secondProductPcsStock: current.secondProductId ? String(quantity(current.originalSecondProductPcsStock) + pcs) : "",
    };
  };

  const changeQty = (event) => {
    const { name, value } = event.target;
    setField((previous) => recalculate({ ...previous, [name]: value }));
  };

  const changeProduct = (side, option) => {
    const first = side === "first";
    setField((previous) => {
      const next = { ...previous };
      next[first ? "firstProductId" : "secondProductId"] = option?.value ?? "";
      next[first ? "originalFirstProductStock" : "originalSecondProductStock"] = option ? String(option.stock) : "";
      next[first ? "originalFirstProductPcsStock" : "originalSecondProductPcsStock"] = option ? String(option.pcsStock) : "";
      return recalculate(next);
    });
  };

  async function changeCategory(option) {
    const nextCategory = option?.value ?? "";
    setCategoryId(nextCategory);
    setProducts([]);
    setField(emptyField());
    if (!nextCategory || !salesPoint) return;
    setProductsLoading(true);
    try {
      const result = await productService.getLbAdjustmentProducts(nextCategory, salesPoint);
      setProducts((Array.isArray(result) ? result : result?.data ?? []).map(stockOption));
    } catch (err) {
      toast.error(err?.response?.data?.message || "Unable to load products for this category.");
    } finally {
      setProductsLoading(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (status === "approved") {
      setError("Approved adjustments cannot be edited.");
      return;
    }
    if (!salesPoint || !categoryId || !adjId || !adjustmentDate || !adjCategory) {
      setError("Sales point, category, date and adjustment category are required.");
      return;
    }
    if (!field.firstProductId || !field.secondProductId || same(field.firstProductId, field.secondProductId)) {
      setError("Select two different products.");
      return;
    }
    const kg = Number(field.adjustStock || 0);
    const pcs = Number(field.adjustPcsStock || 0);
    if (!Number.isFinite(kg) || !Number.isFinite(pcs) || kg < 0 || pcs < 0 || (kg === 0 && pcs === 0)) {
      setError("Enter a valid KG or PCS adjustment greater than zero.");
      return;
    }
    if (kg > quantity(field.originalFirstProductStock) || pcs > quantity(field.originalFirstProductPcsStock)) {
      setError("Adjustment exceeds the displayed initial KG or PCS stock for Product (-).");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        adjId,
        salesPoint,
        categoryId,
        adjCategory,
        adjustmentDate,
        fields: [{
          ...field,
          adjustStock: kg,
          adjustPcsStock: pcs,
          originalFirstProductStock: quantity(field.originalFirstProductStock),
          originalFirstProductPcsStock: quantity(field.originalFirstProductPcsStock),
          originalSecondProductStock: quantity(field.originalSecondProductStock),
          originalSecondProductPcsStock: quantity(field.originalSecondProductPcsStock),
        }],
        _method: "PUT",
      };
      await service.update(adjId, payload);
      setSuccess("Live Bird Stock Adjustment updated successfully.");
      toast.success("Live Bird Stock Adjustment updated successfully.");
      navigate("/lb-stock-adj-index");
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || "Failed to update Live Bird adjustment.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  const selectedCategory = categories.find((p) => same(p.value, categoryId)) ?? null;
  const minusProduct = products.find((p) => same(p.value, field.firstProductId)) ?? null;
  const plusProduct = products.find((p) => same(p.value, field.secondProductId)) ?? null;

  return (
    <form className="text-base text-slate-600 dark:text-slate-300" onSubmit={submit}>
      <div className="flex justify-end">
        <Link to="/lb-stock-adj-index"><Button text="Back" icon="heroicons:arrow-left" className="btn-sm bg-primary-500" /></Link>
      </div>
      <h5>Update LB Stock Adjustment</h5>
      {loading ? (
        <div className="my-8 rounded-lg border p-6 text-center dark:border-slate-700">Loading adjustment details...</div>
      ) : (
        <>
          <div className="my-4 grid grid-cols-1 gap-3 rounded-lg border border-blue-600 bg-white p-4 dark:bg-[#0F172A] md:grid-cols-2 xl:grid-cols-4">
            <div className="min-w-0">
              <label className="form-label mb-1">Sales Point</label>
              <Select options={salesPoints} value={salesPoint} register={() => {}} disabled />
            </div>
            <div className="min-w-0">
              <label className="form-label mb-1">Product Category</label>
              <Select2 className="react-select" classNamePrefix="select" options={categories} value={selectedCategory} onChange={changeCategory} isClearable placeholder="Select category" isDisabled={saving} />
            </div>
            <div className="min-w-0">
              <label className="form-label mb-1">Adjustment Category</label>
              <Select options={adjustmentCategories.some((v) => same(v.value, adjCategory)) ? adjustmentCategories : [{ value: adjCategory, label: adjCategory }, ...adjustmentCategories]} value={adjCategory} onChange={(e) => setAdjCategory(e.target.value)} register={() => {}} />
            </div>
            <div className="min-w-0">
              <label className="form-label mb-1">Adjustment Date</label>
              <input type="date" value={adjustmentDate} disabled className="form-control w-full" />
            </div>
          </div>

          <h5 className="mt-8 text-center">Adjust Product Stock</h5>
          <div className="my-4 grid w-full grid-cols-1 gap-3 rounded-lg border border-blue-600 bg-white p-4 dark:bg-[#0F172A] md:grid-cols-6 xl:grid-cols-12">
            <div className="min-w-0 md:col-span-3 xl:col-span-2">
              <label className="mb-1 block text-xs font-medium">Product (-)</label>
              <Select2 className="react-select" classNamePrefix="select" options={products.filter((p) => !same(p.value, field.secondProductId))} value={minusProduct} onChange={(option) => changeProduct("first", option)} isClearable isDisabled={productsLoading || saving} placeholder="Select Product" />
            </div>
            <div className="md:col-span-1 xl:col-span-1 min-w-0"><QuantityField label="KG (-)" name="firstProductStock" value={field.firstProductStock} readOnly /></div>
            <div className="md:col-span-2 xl:col-span-1 min-w-0"><QuantityField label="PCS (-)" name="firstProductPcsStock" value={field.firstProductPcsStock} readOnly step="1" /></div>
            <div className="min-w-0 md:col-span-3 xl:col-span-2">
              <label className="mb-1 block text-xs font-medium">Product (+)</label>
              <Select2 className="react-select" classNamePrefix="select" options={products.filter((p) => !same(p.value, field.firstProductId))} value={plusProduct} onChange={(option) => changeProduct("second", option)} isClearable isDisabled={productsLoading || saving} placeholder="Select Product" />
            </div>
            <div className="md:col-span-1 xl:col-span-1 min-w-0"><QuantityField label="KG (+)" name="secondProductStock" value={field.secondProductStock} readOnly /></div>
            <div className="md:col-span-2 xl:col-span-1 min-w-0"><QuantityField label="PCS (+)" name="secondProductPcsStock" value={field.secondProductPcsStock} readOnly step="1" /></div>
            <div className="md:col-span-2 xl:col-span-1 min-w-0"><QuantityField label="Adjust KG" name="adjustStock" value={field.adjustStock} onChange={changeQty} /></div>
            <div className="md:col-span-2 xl:col-span-1 min-w-0"><QuantityField label="Adjust PCS" name="adjustPcsStock" value={field.adjustPcsStock} onChange={changeQty} step="1" /></div>
            <div className="flex min-w-0 flex-col md:col-span-2 xl:col-span-2">
              <label className="mb-1 block text-xs font-medium">Remarks</label>
              <textarea className="min-h-[38px] w-full resize-y rounded-md border border-slate-300 bg-transparent p-2 text-sm dark:border-slate-600" rows={2} value={field.remarks} onChange={(e) => setField((prev) => ({ ...prev, remarks: e.target.value }))} />
            </div>
          </div>
          {error && <Alert label={error} className="alert-danger my-2" />}
          {success && <Alert label={success} className="alert-success my-2" />}
          <div className="flex justify-end">
            <Button className="btn-primary" type="submit" isLoading={saving} disabled={productsLoading || saving || status === "approved"}>Update</Button>
          </div>
          {status === "approved" && <p className="mt-2 text-right text-sm text-amber-600">Approved adjustments are read-only.</p>}
          {error && <button type="button" className="mt-2 text-sm underline" onClick={() => setReload((v) => v + 1)}>Reload adjustment details</button>}
        </>
      )}
    </form>
  );
}
