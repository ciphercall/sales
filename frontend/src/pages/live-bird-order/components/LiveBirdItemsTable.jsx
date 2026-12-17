import React from "react";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select2 from "react-select";
import { useFeedOrder } from "../context/LiveBirdOrderProvider";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
const GRID_LB = {
  gridTemplateColumns: "minmax(260px,2.5fr) repeat(9, minmax(90px,1fr)) 48px",
};

const LiveBirdItemsTable = () => {
  const {
    products,
    orderList,
    supLoading,
    handleFieldChange,
    addNewField,
    removeField,
    isKgSalable,
  } = useFeedOrder();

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
          className="grid min-w-[1100px] gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white"
          style={GRID_LB}
        >
          <div>Product</div>
          <div>Stock</div>
          <div>MRP</div>
          <div>Base-Price</div>
          {/* <div>Bird Weight (kg)</div> */}
          <div>Bird (kg)</div>
          <div>Bird (pcs)</div>
          <div>Tr Price</div>
          <div>S Price</div>
          <div>UB No</div>
          <div>Tl Price</div>
          <div>{/* Action */}</div>
        </div>

        {/* Rows */}
        {orderList.map((item, i) => (
          <div
            key={i}
            className="grid min-w-[1100px] items-center gap-1 border-b border-primary-500 p-2"
            style={GRID_LB}
          >
            {/* Product */}
            <div>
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
                isDisabled={supLoading}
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
            {/* <div className="text-center text-sm">{item?.stock || 0} kg</div> */}

            <div className="text-center text-sm">
              <div>{item?.stock || 0} Kg</div>

              <div className="font-semibold">{item?.pcsStock || 0} Pcs</div>
            </div>

            {/* MRP */}
            <div className="text-center text-sm">{item.basePrice}</div>

            {/* Base-Price */}
            <div className="text-center text-sm">{item.currentPrice}</div>

            {/* Bird Weight (kg) => qty */}
            {/* <div>
              <Textinput
                placeholder="Kg"
                type="number"
                name="qty"
                register={() => {}}
                value={item.qty || ""}
                onChange={(e) => handleFieldChange(e, i)}
                className={`${item.qtyError ? "border-red-500" : ""}`}
              />
              {item.qtyError && (
                <span className="text-xs text-red-500">exceed stock!</span>
              )}
            </div> */}
            {/* Bird Weight (kg) => qty */}
            <div className="flex items-center gap-1">
              <Renderer permissions={[permissions.liveBirdOrder.lbWeight]}>
                {/* Checkbox */}
                {/* <input
                  type="checkbox"
                  checked={item.isBirdWeightEditable || false}
                  onChange={(e) =>
                    handleFieldChange(
                      {
                        target: {
                          name: "isBirdWeightEditable",
                          value: e.target.checked,
                        },
                      },
                      i,
                    )
                  }
                  className="h-4 w-4"
                  title="Enable Bird Weight (kg)"
                /> */}
                <input
                  type="checkbox"
                  checked={
                    isKgSalable && Boolean(item.isBirdWeightEditable || false)
                  }
                  disabled={!isKgSalable}
                  onChange={(e) => {
                    if (!isKgSalable) return;

                    handleFieldChange(
                      {
                        target: {
                          name: "isBirdWeightEditable",
                          value: e.target.checked,
                        },
                      },
                      i,
                    );
                  }}
                  className="h-4 w-4"
                  title={
                    isKgSalable
                      ? "Enable Bird Weight (kg)"
                      : "KG sale is disabled"
                  }
                />
              </Renderer>
              {/* Textinput */}

              {/* <Textinput
                placeholder="Kg"
                type="number"
                name="qty"
                register={() => {}}
                value={item.qty || ""}
                onChange={(e) => handleFieldChange(e, i)}
                className={`${item.qtyError ? "border-red-500" : ""}`}
                disabled={!item.isBirdWeightEditable}
              /> */}
              {/* {item.qtyError && (
                <span className="text-xs text-red-500">exceed stock!</span>
              )} */}

              <Textinput
                placeholder="Kg"
                type="number"
                name="qty"
                register={() => {}}
                value={isKgSalable ? item.qty || "" : 0}
                onChange={(e) => handleFieldChange(e, i)}
                className={`${
                  isKgSalable && item.qtyError ? "border-red-500" : ""
                }`}
                disabled={!isKgSalable || !item.isBirdWeightEditable}
              />

              {isKgSalable && item.qtyError && (
                <span className="text-xs text-red-500">exceed stock!</span>
              )}
            </div>

            {/* Bird Weight (pcs) => pcsQty */}
            <div>
              <Textinput
                placeholder="pcs"
                type="number"
                name="pcsQty"
                register={() => {}}
                value={item.pcsQty || ""}
                onChange={(e) => handleFieldChange(e, i)}
                required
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
                onChange={(e) => handleFieldChange(e, i)}
                // readOnly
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
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>

            {/* Tl Price = S Price * KG */}
            <div>
              {/* <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                value={
                  Number(item?.salePrice || 0) * Number(item?.qty || 0) || 0
                }
                readOnly
              /> */}
              <Textinput
                placeholder="Tl Price"
                name="totalPrice"
                register={() => {}}
                value={
                  isKgSalable
                    ? Number(item?.salePrice || 0) * Number(item?.qty || 0)
                    : Number(item?.salePrice || 0) * Number(item?.pcsQty || 0)
                }
                readOnly
              />
            </div>

            {/* Delete  */}
            <div className="flex items-center justify-center">
              <Button
                onClick={() => removeField(i)}
                className="btn-xs rounded bg-red-500 px-2 py-1 font-semibold text-white hover:bg-red-600"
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

export default LiveBirdItemsTable;
