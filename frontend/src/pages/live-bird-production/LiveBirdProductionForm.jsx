import React, { useEffect, useState } from "react";
import Select from "@/components/ui/Select";
import Textinput from "@/components/ui/Textinput";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { toast } from "react-toastify";
import { Link, useNavigate } from "react-router-dom";
import Select2 from "react-select";
import ProductService from "@/services/ProductService";
import ChildCategoryService from "@/services/ChildCategoryService";
import SectorService from "@/services/SectorService";
import { sectorLabel } from "@/services/SectorService";
import CategoryService from "@/services/CategoryService";
import SubCategoryService from "@/services/SubCategoryService";
import { handleSidebarCollapsed } from "@/store/layout";
import { useDispatch } from "react-redux";
import LbProductionService from "@/services/LbProductionService";
import dayjs from "dayjs";

const LiveBirdProductionForm = () => {
  const year = dayjs().format("YY"); // e.g. '25'
  const todayDate = dayjs().format("MMDD"); // e.g. '1025'

  const [rows, setRows] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [productionDate, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [expDate, setExpDate] = useState("");

  const [shiftName, setShiftName] = useState("");
  const [note, setNote] = useState("");

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);

  // ✅ Default: Live Bird = 2
  const [categoryId, setCategoryId] = useState(2);

  const [subCategoryId, setSubCategoryId] = useState("");

  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Helper: category wise sector load
  const loadSectorsForCategory = async (id) => {
    try {
      // if (id === 2 || id === 7) {
      if (id === 2 || id === 3 || id === 7) {
        // const secSaleData = await new SectorService().getSalesPointFilterList();
        const secSaleData = await new SectorService().getFarmFilterList();
        setSectors(
          (secSaleData || []).map((s) => ({
            // label: sectorLabel(s),
            label: `${sectorLabel(s)} (${!!Number(s?.isSalesPoint) ? "SalesPoint" : "Not SalesPoint"})`,
            value: Number(s?.id),
          })),
        );
      } else {
        // const secData = await new SectorService().getFarmFilterList();
        const secData = await new SectorService().getSectorFilterList();
        setSectors(
          (secData || []).map((s) => ({
            label: sectorLabel(s),
            value: Number(s?.id),
          })),
        );
      }
    } catch (err) {
      console.log("Error loading sectors:", err);
    }
  };

  /* ---------- Load initial lists ---------- */
  useEffect(() => {
    const getSupplements = async () => {
      try {
        const [cateData, chiData, subData] = await Promise.all([
          new CategoryService().getCateList(),
          new ChildCategoryService().getAll(),
          new SubCategoryService().getAll(),
        ]);

        // Only show live bird category
        // setCategories(
        //   (cateData || [])
        //     .filter((cat) => Number(cat?.id) === 2)
        //     .map((cat) => ({
        //       label: cat?.name,
        //       value: Number(cat?.id),
        //     })),
        // );
        // Only show Live Bird and Cull Bird category
        setCategories(
          (cateData || [])
            .filter((cat) => [2, 3].includes(Number(cat?.id)))
            .map((cat) => ({
              label: cat?.name,
              value: Number(cat?.id),
            })),
        );

        setSubCategories(
          (subData || []).map((sub) => ({
            label: sub?.subCategoryName,
            value: Number(sub?.id),
            cateId: Number(sub?.category?.id),
          })),
        );

        setChildCategories(
          (chiData || []).map((chi) => ({
            label: chi?.childCategoryName,
            value: Number(chi?.id),
            subCateId: Number(chi?.subCategory?.id),
          })),
        );

        // ✅ Default Live Bird (2) wise sectors load
        await loadSectorsForCategory(2);
      } catch (err) {
        console.log(err);
      }
    };
    getSupplements();
  }, []);

  /* ---------- Category change ---------- */
  const handleCategoryChange = async (e) => {
    const id = Number(e.target.value || 0);
    setCategoryId(id || 2);
    setSubCategoryId("");
    setChildCategoryId(null);
    setRows([]);
    setSector(null);

    await loadSectorsForCategory(id || 2);
  };

  /* ---------- SubCategory change ---------- */
  const handleSubCategoryChange = (e) => {
    setSubCategoryId(e.target.value);
    setChildCategoryId(null);
    setRows([]);
  };

  /* ---------- ChildCategory change => load products ---------- */
  const handleChildCategoryChange = async (selectedOption) => {
    setChildCategoryId(selectedOption);

    if (!sector) {
      setValMsgs((prev) => ({ ...prev, sector: "Sector is required" }));
      return;
    }

    try {
      const productData =
        await new ProductService().getFeedProductsByChildCategory(
          selectedOption.value,
          sector.value,
        );

      setRows(
        (productData || []).map((product) => ({
          productId: Number(product.id),
          productName: product.productName,
          sizeOrWeight: Number(product.sizeOrWeight),
          qty: "",
          pcsQty: "",
          closingBalance: Number(product.closingBalance || 0),
          lockquantity: Number(product.lockquantity || 0),
          // Batch format: YYMMDD-Shift-<product.batchNo>
          batchNo: `${year}${todayDate}-${shiftName}-${product.batchNo}`,
        })),
      );
    } catch (err) {
      console.log("Error fetching products:", err);
    }
  };

  /* ---------- Update batchNo when shift or productionDate changes ---------- */
  useEffect(() => {
    const mmdd = dayjs(productionDate || undefined).isValid()
      ? dayjs(productionDate).format("MMDD")
      : todayDate;

    setRows((prevRows) =>
      prevRows.map((row) => {
        const parts = (row.batchNo || "").split("-");
        const tail = parts[2] || ""; // keep product batch segment
        return {
          ...row,
          batchNo: `${year}${mmdd}-${shiftName}-${tail}`,
        };
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftName, productionDate]);

  /* ---------- Remove row ---------- */
  const handleRemoveRow = (index) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
  };

  /* ---------- Validate ---------- */
  const validateFields = () => {
    const errors = {};

    if (!sector) errors.sector = "Sector is required";
    if (!categoryId) errors.categoryId = "Category is required";
    if (!productionDate) errors.productionDate = "Date is required";
    if (!expDate) errors.expDate = "expDate is required";
    if (!childCategoryId) errors.childCategoryId = "Child Category is required";

    rows.forEach((row, index) => {
      if (!row.qty) {
        errors[`qty-${index}`] = "Quantity is required";
      }
    });

    return errors;
  };

  /* ---------- Submit ---------- */
  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);

    const errors = validateFields();
    if (Object.keys(errors).length > 0) {
      setValMsgs(errors);
      setLoading(false);
      return;
    }

    try {
      const payload = new FormData();
      payload.append("sectorId", String(sector?.value));
      payload.append("categoryId", String(categoryId));
      payload.append("productionDate", productionDate);
      payload.append("expDate", expDate);
      payload.append("note", note);

      rows.forEach((row, index) => {
        payload.append(`rows[${index}][productId]`, String(row.productId));
        payload.append(`rows[${index}][qty]`, String(row.qty));
        payload.append(`rows[${index}][pcsQty]`, String(row.pcsQty));
        payload.append(`rows[${index}][batchNo]`, row.batchNo);
      });

      const response = await new LbProductionService().create(payload);
      console.log("response", response);

      // toast.success("Live Bird Production added!");
      toast.success(
        Number(categoryId) === 3
          ? "Cull Bird Production added!"
          : "Live Bird Production added!",
      );
      navigate("/lb-productions");
      resetFormFields();
    } catch (err) {
      console.log(err);
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const resetFormFields = async () => {
    setCategoryId(2);
    setSubCategoryId("");
    setChildCategoryId(null);
    setDate(dayjs().format("YYYY-MM-DD"));
    setExpDate("");
    setShiftName("");
    setNote("");
    setRows([]);
    setValMsgs({});
    setSector(null);
    await loadSectorsForCategory(2);
  };

  const handleRowChange = (index, field, value) => {
    setRows((prev) => {
      const next = [...prev];
      next[index][field] = value;
      return next;
    });
  };

  /* ---------- UI side effects ---------- */
  useEffect(() => {
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, [dispatch]);

  /* ---------- Auto-calc expDate ---------- */
  useEffect(() => {
    if (productionDate) {
      const newExpDate = dayjs(productionDate)
        .add(45, "day")
        .format("YYYY-MM-DD");
      setExpDate(newExpDate);
    }
  }, [productionDate]);

  return (
    <div className="w-full">
      <div className="my-2 flex justify-end gap-4">
        <Link to="/lb-productions">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <Card title="Create Live & Cull Bird Production">
        <div className="content-box">
          <form onSubmit={handleCreate}>
            <div className="flex min-h-screen flex-col">
              <div className="flex items-center justify-between bg-white p-4 shadow dark:bg-[#0F172A]">
                <div className="flex w-full flex-col gap-x-6 gap-y-4 md:flex-row">
                  {/* Left panel */}
                  <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[35%]">
                    <div className="grid grid-cols-2 gap-2">
                      {/* Category */}
                      <div className="w-full">
                        <label className="form-label mb-0">Category</label>
                        <Select
                          options={categories} // {label, value:number}
                          value={categoryId} // ✅ default 2 selected
                          onChange={handleCategoryChange}
                        />
                        {valMsgs.categoryId && (
                          <span className="error-text text-red-500">
                            {valMsgs.categoryId}
                          </span>
                        )}
                      </div>

                      {/* Sector (react-select) */}
                      <div className="w-full">
                        <label className="form-label mb-0">Sector</label>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={sectors} // {label, value:number}
                          value={sector}
                          onChange={setSector}
                        />
                        {valMsgs.sector && (
                          <span className="error-text text-red-500">
                            {valMsgs.sector}
                          </span>
                        )}
                      </div>

                      {/* SubCategory */}
                      <div className="w-full">
                        <label className="form-label mb-0">SubCategory</label>
                        <Select
                          options={subcategories.filter(
                            (sub) => Number(sub.cateId) === Number(categoryId),
                          )}
                          value={subCategoryId}
                          onChange={handleSubCategoryChange}
                        />
                      </div>

                      {/* Child Category (react-select) */}
                      <div className="w-full">
                        <label className="form-label mb-0">
                          Child Category
                        </label>
                        <Select2
                          className="react-select"
                          classNamePrefix="select"
                          options={childCategories.filter(
                            (child) =>
                              Number(child.subCateId) === Number(subCategoryId),
                          )}
                          value={childCategoryId}
                          onChange={handleChildCategoryChange}
                        />
                        {valMsgs.childCategoryId && (
                          <span className="error-text text-red-500">
                            {valMsgs.childCategoryId}
                          </span>
                        )}
                      </div>

                      {/* P Date */}
                      <div className="w-full">
                        <label className="form-label">P Date</label>
                        <Textinput
                          placeholder="mm/dd/yyyy"
                          type="date"
                          value={productionDate}
                          required
                          onChange={(e) => setDate(e.target.value)}
                        />
                        {valMsgs.productionDate && (
                          <span className="error-text text-red-500">
                            {valMsgs.productionDate}
                          </span>
                        )}
                      </div>

                      {/* Exp Date */}
                      <div className="w-full">
                        <label className="form-label">Exp Date</label>
                        <Textinput
                          placeholder="mm/dd/yyyy"
                          type="date"
                          value={expDate}
                          required
                          readOnly
                        />
                        {valMsgs.expDate && (
                          <span className="error-text text-red-500">
                            {valMsgs.expDate}
                          </span>
                        )}
                      </div>

                      {/* Shift */}
                      <div className="w-full">
                        <Select
                          label="Shift Name"
                          placeholder="shift name"
                          options={[
                            { label: "Shift-A", value: "A" },
                            { label: "Shift-B", value: "B" },
                            { label: "Shift-C", value: "C" },
                          ]}
                          value={shiftName}
                          onChange={(e) => setShiftName(e.target.value)}
                        />
                      </div>

                      {/* Note */}
                      <div className="w-full">
                        <label className="form-label mb-0">Note</label>
                        <Textarea
                          placeholder="Note Details here"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right panel */}
                  <div className="flex flex-col gap-2 rounded border-[1px] border-primary-500 p-4 md:w-[65%]">
                    <div className="p-5">
                      <div
                        className={`sticky top-0 z-10 mb-2 grid text-center font-semibold text-blue-500 ${
                          Number(categoryId) === 2 ||
                          Number(categoryId) === 3 ||
                          Number(categoryId) === 7
                            ? "grid-cols-7"
                            : "grid-cols-8"
                        }`}
                      >
                        <div>Product Name</div>

                        {Number(categoryId) !== 2 &&
                          Number(categoryId) !== 3 &&
                          Number(categoryId) !== 7 && <div>Size Or Weight</div>}
                        <div>Production Qty(KG)</div>
                        <div>Pcs Qty</div>
                        <div>Unit Stock</div>
                        <div>Lock Qty</div>
                        <div>Batch No</div>
                        <div>Action</div>
                      </div>

                      <ul>
                        {rows.map((row, index) => (
                          <li
                            key={index}
                            className="flex items-start justify-between border-b border-gray-600 py-3"
                          >
                            <div
                              className={`grid w-full grid-cols-1 gap-3 ${
                                Number(categoryId) === 2 ||
                                Number(categoryId) === 3 ||
                                Number(categoryId) === 7
                                  ? "md:grid-cols-7"
                                  : "md:grid-cols-8"
                              }`}
                            >
                              <span className="text-sm">{row.productName}</span>

                              {Number(categoryId) !== 2 &&
                                Number(categoryId) !== 3 &&
                                Number(categoryId) !== 7 && (
                                  <span className="text-sm">
                                    {row.sizeOrWeight}{" "}
                                    {row.sizeOrWeight
                                      ? `(${Math.floor(
                                          Number(row.closingBalance || 0) /
                                            Number(row.sizeOrWeight || 1),
                                        )} Bag)`
                                      : "0 Bag"}
                                  </span>
                                )}

                              <div className="flex flex-col">
                                <Textinput
                                  className="h-8 text-sm"
                                  placeholder="Qty"
                                  type="text"
                                  value={row.qty}
                                  onChange={(e) =>
                                    handleRowChange(
                                      index,
                                      "qty",
                                      e.target.value,
                                    )
                                  }
                                />
                                {valMsgs[`qty-${index}`] && (
                                  <span className="error-text text-red-500">
                                    {valMsgs[`qty-${index}`]}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-col">
                                <Textinput
                                  className="h-8 text-sm"
                                  placeholder="Pcs Qty"
                                  type="text"
                                  value={row.pcsQty}
                                  onChange={(e) =>
                                    handleRowChange(
                                      index,
                                      "pcsQty",
                                      e.target.value,
                                    )
                                  }
                                />
                                {valMsgs[`pcsQty-${index}`] && (
                                  <span className="error-text text-red-500">
                                    {valMsgs[`pcsQty-${index}`]}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-col">
                                <Textinput
                                  className="h-8 text-sm"
                                  placeholder="Stock"
                                  type="text"
                                  value={row.closingBalance}
                                  disabled
                                />
                              </div>

                              <div className="flex flex-col">
                                <Textinput
                                  className="h-8 text-sm"
                                  placeholder="Lock Qty"
                                  type="text"
                                  value={row.lockquantity}
                                  disabled
                                />
                              </div>

                              <div className="flex flex-col">
                                <Textinput
                                  className="h-8 text-sm"
                                  placeholder="Batch No"
                                  type="text"
                                  value={row.batchNo}
                                  disabled
                                />
                              </div>

                              <div className="flex flex-col items-center">
                                <Button
                                  className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
                                  icon="heroicons-outline:trash"
                                  onClick={() => handleRemoveRow(index)}
                                />
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="my-2 flex justify-end">
                <Button
                  onClick={handleCreate}
                  text="Submit"
                  isLoading={loading}
                  disabled={loading}
                  className="btn-dark btn-sm"
                  type="submit"
                />
              </div>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default LiveBirdProductionForm;
