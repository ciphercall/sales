import React from "react";
import Select2 from "react-select";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import { useFeedOrder } from "../context/WastageOrderProvider";

const ServiceItemsTable = () => {
  const {
    serviceProducts,
    units,
    orderList,
    setOrderList,
    supLoading,
    isKgSalable,
    saleCategoryId,
    subCategoryId,
    childCategoryId,
  } = useFeedOrder();

  const products = serviceProducts || [];

  const getTotalPrice = (item) => {
    const quantity = isKgSalable
      ? Number(item?.qty || 0)
      : Number(item?.pcsQty || 0);

    return quantity * Number(item?.salePrice || 0);
  };

  const updateField = (index, name, value) => {
    setOrderList((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;

        const updated = {
          ...item,
          [name]: value,

          categoryId: String(saleCategoryId || "8"),
          subCategoryId: String(subCategoryId || ""),
          childCategoryId: String(childCategoryId || ""),

          qtyError: false,
          salePriceError: false,
          salePriceErrorMessage: "",
        };

        if (name === "productId") {
          const selectedProduct = products.find(
            (p) => String(p.value) === String(value),
          );

          updated.unitId = selectedProduct?.unitId || "";
          updated.salePrice = selectedProduct?.salePrice ?? "";
          updated.tradePrice = 0;

          updated.stock = 0;
          updated.basePrice = 0;
          updated.currentPrice = 0;
          updated.qty = "";
          updated.pcsQty = "";
        }

        if (name === "qty") {
          updated.bookingKGQty = value;
        }

        const quantity = isKgSalable
          ? Number(updated.qty || 0)
          : Number(updated.pcsQty || 0);

        updated.totalPrice = quantity * Number(updated.salePrice || 0);

        return updated;
      }),
    );
  };

  const addItem = () => {
    setOrderList((prev) => [
      ...prev,
      {
        categoryId: String(saleCategoryId || "8"),
        subCategoryId: String(subCategoryId || ""),
        childCategoryId: String(childCategoryId || ""),

        productId: "",
        unitId: "",
        qty: "",
        pcsQty: "",
        salePrice: "",
        unitBatchNo: "",
        remarks: "",

        totalPrice: 0,
        stock: 0,
        basePrice: 0,
        currentPrice: 0,
        tradePrice: 0,

        isWsWeightEditable: true,
        qtyError: false,
        salePriceError: false,
        salePriceErrorMessage: "",
      },
    ]);
  };

  const removeItem = (index) => {
    setOrderList((prev) => prev.filter((_, i) => i !== index));
  };

  const renderNumberInput = (item, index, name, placeholder) => (
    <Textinput
      type="number"
      name={name}
      placeholder={placeholder}
      register={() => {}}
      value={item[name] ?? ""}
      onChange={(e) => updateField(index, name, e.target.value)}
    />
  );

  const selectStyles = {
    menuPortal: (base) => ({
      ...base,
      zIndex: 9999,
    }),
  };

  const gridStyle = {
    gridTemplateColumns:
      "minmax(220px,3fr) minmax(120px,1.5fr) repeat(2,minmax(105px,1fr)) minmax(130px,1.5fr) minmax(100px,1fr) minmax(110px,1fr) minmax(170px,2fr) 55px",
  };

  return (
    <div className="flex w-full flex-col gap-1 p-3">
      <h4 className="my-2">Add Items</h4>

      <div className="w-full overflow-x-auto">
        {/* Header */}
        <div
          className="grid min-w-[1200px] items-center gap-2 border border-primary-500 bg-primary-500 p-2 text-center text-white"
          style={gridStyle}
        >
          <div>Product</div>
          <div>Unit</div>
          <div>Qty (kg/pcs)</div>
          <div>Qty (pcs)</div>
          <div>S Price</div>
          <div>UB No</div>
          <div>Tl Price</div>
          <div>Remarks</div>
          <div>Action</div>
        </div>

        {/* Rows */}
        {orderList.map((item, i) => (
          <div
            key={i}
            className="grid min-w-[1200px] items-start gap-2 border-b border-primary-500 p-2"
            style={gridStyle}
          >
            {/* Product */}
            <div>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Select Product"
                options={products}
                value={
                  products.find(
                    (p) => String(p.value) === String(item.productId),
                  ) || null
                }
                onChange={(opt) =>
                  updateField(i, "productId", opt?.value ?? "")
                }
                isDisabled={supLoading}
                isClearable
                menuPortalTarget={document.body}
                styles={selectStyles}
              />
            </div>

            {/* Unit */}
            <div>
              <Select2
                className="react-select"
                classNamePrefix="select"
                placeholder="Unit"
                options={units || []}
                value={
                  units?.find((u) => String(u.value) === String(item.unitId)) ||
                  null
                }
                onChange={(opt) => updateField(i, "unitId", opt?.value ?? "")}
                menuPortalTarget={document.body}
                styles={selectStyles}
              />
            </div>

            {/* Qty kg/pcs */}
            <div>{renderNumberInput(item, i, "qty", "kg/pcs")}</div>

            {/* Qty pcs */}
            <div>{renderNumberInput(item, i, "pcsQty", "pcs")}</div>

            {/* Sale Price */}
            <div>{renderNumberInput(item, i, "salePrice", "S Price")}</div>

            {/* Unit Batch */}
            <div>{renderNumberInput(item, i, "unitBatchNo", "UB No")}</div>

            {/* Total Price */}
            <div>
              <Textinput
                type="number"
                name="totalPrice"
                register={() => {}}
                value={getTotalPrice(item)}
                readOnly
              />
            </div>

            {/* Remarks - Service Only */}
            <div>
              <input
                type="text"
                name="remarks"
                placeholder="Remarks"
                value={item.remarks ?? ""}
                onChange={(e) => updateField(i, "remarks", e.target.value)}
                className="form-control w-full"
              />
            </div>

            {/* Delete */}
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                onClick={() => removeItem(i)}
                className="btn-xs rounded bg-red-500 px-2 py-1 text-white"
                icon="heroicons-outline:trash"
              />
            </div>
          </div>
        ))}

        <Button
          type="button"
          className="btn-sm btn-success-500 mt-2 bg-success-500"
          text="Add Item"
          onClick={addItem}
        />
      </div>
    </div>
  );
};

export default ServiceItemsTable;
