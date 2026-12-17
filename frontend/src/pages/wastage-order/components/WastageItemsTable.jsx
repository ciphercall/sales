import React from "react";
import Select2 from "react-select";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import { useFeedOrder } from "../context/WastageOrderProvider";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
const WastageItemsTable = () => {
  const {
    products,
    units, // options from UnitService: [{ label, value }]
    orderList,
    supLoading,
    handleFieldChange,
    addNewField,
    removeField,
    isKgSalable,
  } = useFeedOrder();

  const gridStyle = { gridTemplateColumns: "repeat(14, minmax(0, 1fr))" };

  return (
    <div className="flex w-full flex-col gap-1 p-3">
      <h4 className="my-2">Add Items</h4>

      <div className="scrollbar-hide w-full overflow-x-auto">
        <style jsx>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>

        {/* Header */}
        <div
          className="grid min-w-[1200px] gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white"
          style={gridStyle}
        >
          <div className="col-span-3">Product</div>
          <div>Stock (kg)</div>
          <div>MRP</div>
          <div>Base-Price</div>
          <div>Unit</div>
          <div>Wastage (kg/pcs)</div>
          <div>Wastage (pcs)</div>
          <div>Tr Price</div>
          <div>S Price</div>
          <div>UB No</div>
          <div>Tl Price</div>
          <div></div>
        </div>

        {/* Rows */}
        {orderList.map((item, i) => (
          <div
            key={i}
            className="grid min-w-[1200px] gap-1 border-b border-primary-500 p-2"
            style={gridStyle}
          >
            {/* Product  */}
            <div className="col-span-3">
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={products}
                name="productId"
                value={products.find((p) => p.value === item.productId) || null}
                onChange={(opt) =>
                  handleFieldChange(
                    {
                      target: {
                        name: "productId",
                        value: opt ? opt.value : "",
                      },
                    },
                    i,
                  )
                }
                required
                isClearable
                disabled={supLoading}
                filterOption={(option, inputValue) => {
                  if (item.productId && option.value === item.productId)
                    return true;
                  return option.label
                    .toLowerCase()
                    .includes(inputValue.toLowerCase());
                }}
                menuPortalTarget={document.body}
                styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
              />
            </div>

            {/* Stock (kg) */}
            <div className="flex items-center justify-center text-center text-sm">
              <p>{item?.stock || 0} kg</p>
            </div>

            {/* MRP */}
            <div className="flex items-center justify-center text-center text-sm">
              <p>{item.basePrice || 0}</p>
            </div>

            {/* Base-Price */}
            <div className="flex items-center justify-center text-center text-sm">
              <p>{item.currentPrice || 0}</p>
            </div>

            {/* Unit (auto from product, but editable) */}
            <div>
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={units}
                name="unitId"
                value={
                  units?.find((u) => String(u.value) === String(item.unitId)) ||
                  null
                }
                onChange={(opt) =>
                  handleFieldChange(
                    { target: { name: "unitId", value: opt ? opt.value : "" } },
                    i,
                  )
                }
                // isClearable
                menuPortalTarget={document.body}
                styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
              />
            </div>

            {/* Wastage (kg/pcs) -> qty */}
            {/* <div>
              <Textinput
                placeholder="kg/pcs"
                type="number"
                name="qty"
                register={() => {}}
                value={item.qty || ""}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                className={`${item.qtyError ? "border-red-500" : ""}`}
              />
              {item.qtyError && (
                <span className="text-sm text-red-500">exceed stock!</span>
              )}
            </div> */}
            <div className="flex items-center gap-1">
              <Renderer permissions={[permissions.wastageOrder.wsWeight]}>
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={item.isWsWeightEditable || false}
                  onChange={(e) =>
                    handleFieldChange(
                      {
                        target: {
                          name: "isWsWeightEditable",
                          value: e.target.checked,
                        },
                      },
                      i,
                    )
                  }
                  className="h-4 w-4"
                  title="Enable Bird Weight (kg)"
                />
              </Renderer>

              {/* Textinput */}
              <Textinput
                placeholder="kg/pcs"
                type="number"
                name="qty"
                register={() => {}}
                value={item.qty || ""}
                onChange={(e) => handleFieldChange(e, i)}
                className={`${item.qtyError ? "border-red-500" : ""}`}
                disabled={!item.isWsWeightEditable}
              />
              {item.qtyError && (
                <span className="text-xs text-red-500">exceed stock!</span>
              )}
            </div>

            {/* Wastage (pcs) -> pcsQty */}
            <div>
              <Textinput
                placeholder="pcs"
                type="number"
                name="pcsQty"
                register={() => {}}
                value={item.pcsQty || ""}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>

            {/* Tr Price */}
            <div>
              <Textinput
                placeholder="Tr Price"
                type="number"
                name="tradePrice"
                register={() => {}}
                value={item?.tradePrice || ""}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                disabled
              />
            </div>

            {/* S Price */}
            <div>
              <Textinput
                placeholder="S Price"
                type="number"
                name="salePrice"
                register={() => {}}
                value={item?.salePrice || ""}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
              />
              {item.salePriceError && (
                <p className="text-sm font-bold text-red-500">
                  {item.salePriceErrorMessage}
                </p>
              )}
            </div>

            {/* UB No */}
            <div>
              <Textinput
                placeholder="UB No"
                type="number"
                name="unitBatchNo"
                register={() => {}}
                value={item.unitBatchNo || ""}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>

            {/* Tl Price = S Price * Qty */}
            {/* <div>
              <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                value={
                  Number(item?.salePrice || 0) * Number(item?.qty || 0) || 0
                }
                dataIndex={i}
                readOnly
              />
            </div> */}
            <div>
              <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                value={
                  Number(item?.salePrice || 0) *
                  Number(isKgSalable ? item?.qty || 0 : item?.pcsQty || 0)
                }
                dataIndex={i}
                readOnly
              />
            </div>

            {/* Delete */}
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
          onClick={addNewField}
        />
      </div>
    </div>
  );
};

export default WastageItemsTable;
