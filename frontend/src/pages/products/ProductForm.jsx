import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Fileinput from "@/components/ui/Fileinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Icon from "@/components/ui/Icon";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import Alert from "@/components/ui/Alert";
import Checkbox from "@/components/ui/Checkbox";
import ProductService from "@/services/ProductService";
import CategoryService from "@/services/CategoryService";
import SubCategoryService from "@/services/SubCategoryService";
import ChildCategoryService from "@/services/ChildCategoryService";
import UnitService from "@/services/UnitService";
import CompanyService from "@/services/CompanyService";
// Redux
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import { getErrorMessage } from "@/lib/errorEnvelope";

const ProductForm = () => {
  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [units, setUnits] = useState([]);

  // UX
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // flow
  const [flow, setFlow] = useState("");

  const [productName, setProductName] = useState("");
  const [productType, setProductType] = useState("");
  const [sn, setSn] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [subCategoryId, setSubCategoryId] = useState("");
  const [childCategoryId, setChildCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [image, setImage] = useState(null);
  const [basePrice, setBasePrice] = useState("");
  const [sizeOrWeight, setSizeOrWeight] = useState("");
  const [shortName, setShortName] = useState("");
  const [productForm, setProductForm] = useState("");
  const [warranty, setWarranty] = useState("");
  const [minStock, setMinStock] = useState("");
  const [description, setDescription] = useState("");
  const [crBy, setCrBy] = useState("");
  const [appBy, setAppBy] = useState("");
  const [status, setStatus] = useState("");

  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {}, []);

  const handlePrev = () => {
    setStepNumber(stepNumber - 1);
  };

  const handleCreate = async (e) => {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess("");
      setError("");
      setValMsgs({});

      const payload = new FormData();
      payload.append("productName", productName);
      payload.append("productType", productType);
      payload.append("sn", sn);
      payload.append("qrCode", qrCode);
      payload.append("batchNo", batchNo);
      payload.append("companyId", companyId);
      payload.append("categoryId", categoryId);
      payload.append("subCategoryId", subCategoryId);
      payload.append("childCategoryId", childCategoryId);
      payload.append("unitId", unitId);
      payload.append("image", image);
      payload.append("basePrice", basePrice);
      payload.append("sizeOrWeight", sizeOrWeight);
      payload.append("shortName", shortName);
      payload.append("productForm", productForm);
      payload.append("warranty", warranty);
      payload.append("minStock", minStock);
      payload.append("description", description);
      payload.append("crBy", crBy);
      payload.append("appBy", appBy);
      payload.append("status", status);

      const data = await new ProductService().create(payload);

      const msg = "Product added successfully!";
      setSuccess(msg);
      toast.success(msg);
      navigate("/products-index");

      // Reset form fields
      resetFormFields();
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  };

  const resetFormFields = () => {
    setProductName("");
    setProductType("");
    setSn("");
    setQrCode("");
    setBatchNo("");
    setCompanyId("");
    setCategoryId("");
    setSubCategoryId("");
    setChildCategoryId("");
    setUnitId("");
    setImage("");
    setBasePrice("");
    setSizeOrWeight("");
    setShortName("");
    setProductForm("");
    setWarranty("");
    setMinStock("");
    setDescription("");
    setCrBy("");
    setAppBy("");
    setStatus("");
  };

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      const uniData = await new UnitService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const subs = subData?.map((sub) => ({
        //label: `${sub?.subCategoryName}-${sub?.category?.name}`,
        label: sub?.subCategoryName,
        value: sub?.id,
        cateId: sub?.category?.id,
      }));

      const chils = chiData?.map((chi) => ({
        //label: `${chi?.childCategoryName}-${chi?.subCategory?.subCategoryName}`,
        label: chi?.childCategoryName,
        value: chi?.id,
        subCateId: chi?.subCategory?.id,
      }));

      const units = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      setCompanies(coms);
      setCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
      setUnits(units);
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

  useEffect(() => {
    const selectedCategory = categories.find(
      (cat) => cat.value === parseInt(categoryId),
    );
    const selectedSubCategory = subcategories.find(
      (sub) => sub.value === parseInt(subCategoryId),
    );
    const selectedChildCategory = childcategories.find(
      (child) => child.value === parseInt(childCategoryId),
    );

    const categoryName = selectedCategory?.label || "";
    const subCategoryName = selectedSubCategory?.label || "";
    const childCategoryName = selectedChildCategory?.label || "";

    setProductName(
      `${categoryName} ${subCategoryName} ${childCategoryName}`.trim(),
    );
  }, [
    categoryId,
    subCategoryId,
    childCategoryId,
    categories,
    subcategories,
    childcategories,
  ]);

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to="/products-index">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <Card title="Create Product">
        <div>
          <div className="content-box">
            <form onSubmit={handleCreate}>
              <div className="flex min-h-screen flex-col">
                <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
                  <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
                    <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[40%]">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="w-full">
                          <label className="form-label mb-0">SN</label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="SN"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={sn}
                            onChange={(e) => setSn(e.target.value)}
                          />
                        </div>
                        <div className="w-full">
                          <label className="form-label mb-0">Qr Code</label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Qr Code"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={qrCode}
                            onChange={(e) => setQrCode(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="w-full">
                        <div className="w-full">
                          <label className="form-label mb-0">Batch No</label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Batch No"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={batchNo}
                            onChange={(e) => setBatchNo(e.target.value)}
                          />
                        </div>
                        <div className="w-full">
                          <label className="form-label mb-0">Company</label>
                          <Select
                            className="whitespace-nowrap text-xs"
                            classNamePrefix="select"
                            placeholder="Company"
                            options={companies}
                            value={companyId}
                            onChange={(e) => setCompanyId(e.target.value)}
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
                          <label className="form-label mb-0">
                            ChildCategory
                          </label>
                          <Select
                            className="whitespace-nowrap text-xs"
                            classNamePrefix="select"
                            placeholder="ChildCategory"
                            options={childcategories?.filter(
                              (chi) =>
                                chi?.subCateId === parseInt(subCategoryId),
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
                    </div>
                    <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[60%]">
                      <div className="grid grid-cols-1">
                        <div className="w-full">
                          <label className="form-label mb-0">
                            Product Name
                          </label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Product Name"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={productName}
                            onChange={(e) => setProductName(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="w-full">
                          <label className="form-label mb-0">
                            Product Short Name
                          </label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Product Short Name"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={shortName}
                            onChange={(e) => setShortName(e.target.value)}
                          />
                        </div>
                        <div className="w-full">
                          <label className="form-label mb-0">Unit</label>
                          <Select
                            className="whitespace-nowrap text-xs"
                            classNamePrefix="select"
                            placeholder="Unit"
                            options={units}
                            value={unitId}
                            onChange={(e) => setUnitId(e.target.value)}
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
                          <label className="form-label mb-0">
                            Size Or Weight
                          </label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="SizeOrWeight"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={sizeOrWeight}
                            onChange={(e) => setSizeOrWeight(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="w-full">
                          <label className="form-label mb-0">Base Price</label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Base Price"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={basePrice}
                            onChange={(e) => setBasePrice(e.target.value)}
                          />
                        </div>
                        <div className="w-full">
                          <label className="form-label mb-0">Warranty</label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Warranty"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={warranty}
                            onChange={(e) => setWarranty(e.target.value)}
                          />
                        </div>
                        <div className="w-full">
                          <label className="form-label mb-0">Min Stock</label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Min Stock"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={minStock}
                            onChange={(e) => setMinStock(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="w-full">
                          <label className="form-label mb-0">
                            Product Type
                          </label>
                          <Select
                            className="whitespace-nowrap text-xs"
                            classNamePrefix="select"
                            placeholder="Sale Type"
                            options={[
                              {
                                label: "Product from Purchase",
                                value: "Product from Purchase",
                              },
                              {
                                label: "Product from Production",
                                value: "Product from Production",
                              },
                            ]}
                            value={productType}
                            onChange={(e) => setProductType(e.target.value)}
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
                          <label className="form-label mb-0">
                            Product Form
                          </label>
                          <Textinput
                            className="whitespace-nowrap text-xs"
                            placeholder="Product Form"
                            classLabel="mb-1 text-sm text-gray-600 font-medium"
                            value={productForm}
                            onChange={(e) => setProductForm(e.target.value)}
                          />
                        </div>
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
                        <div className="w-full">
                          <label className="form-label mb-0">Description</label>
                          <Textarea
                            classLabel="mb-0.5 text-sm text-gray-600 font-medium"
                            placeholder="Add any extra details here..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="my-2 flex justify-end">
                  <Button
                    text={"Submit"}
                    isLoading={loading}
                    disabled={loading}
                    className="btn-dark"
                    type="submit"
                  />
                </div>
              </div>
            </form>
          </div>
        </div>
      </Card>
    </>
  );
};

export default ProductForm;
