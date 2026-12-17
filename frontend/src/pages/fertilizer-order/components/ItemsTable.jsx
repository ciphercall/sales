import React from "react";
import Button from "@/components/ui/Button";
import Textinput from "@/components/ui/Textinput";
import Select2 from "react-select";
import { useFertilizerOrder } from "../context/FertilizerOrderProvider";

const ItemsTable = () => {
  const {
    products,
    orderList,
    supLoading,
    handleFieldChange,
    addNewField,
    removeField,
  } = useFertilizerOrder();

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

        <div className="grid min-w-[900px] grid-cols-11 gap-1 border border-primary-500 bg-primary-500 p-2 text-center text-white">
          <div className="col-span-2">Product</div>
          <div>Stock</div>
          <div>MRP</div>
          <div>Base-Price</div>
          <div>Bag Qty</div>
          <div>Tr Price</div>
          <div>S Price</div>
          <div>UB No</div>
          <div>Tl Price</div>
        </div>

        {orderList.map((item, i) => (
          <div
            key={i}
            className="grid min-w-[900px] grid-cols-11 gap-1 border-b border-primary-500 p-2"
          >
            <div className="col-span-2">
              <Select2
                className="react-select"
                classNamePrefix="select"
                options={products}
                name="productId"
                value={products.find((p) => p.value === item.productId) || null}
                onChange={(opt) => {
                  const event = {
                    target: { name: "productId", value: opt ? opt.value : "" },
                  };
                  handleFieldChange(event, i);
                }}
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

            <div className="text-center text-sm">
              <p>{item?.stock} kg</p>
              <p>({item.noOfBag} bags)</p>
            </div>

            <div className="text-center text-sm">
              <p>{item.basePrice}</p>
            </div>

            <div className="text-center text-sm">
              <p>{item.currentPrice}</p>
            </div>

            <div>
              <div className="flex items-center gap-1">
                <Textinput
                  placeholder="Bag Qty"
                  type="number"
                  name="qty"
                  register={() => {}}
                  value={item.qty}
                  dataIndex={i}
                  onChange={(e) => handleFieldChange(e, i)}
                  className={`${item.qtyError ? "border-red-500" : ""} flex-1`}
                />
                <p className="w-full text-xs">({item.bookingKGQty || 0} Kg)</p>
              </div>
              {item.qtyError && (
                <span className="text-sm text-red-500">exceed stock!</span>
              )}
            </div>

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

            <div>
              <Textinput
                placeholder="UB No"
                type="number"
                name="unitBatchNo"
                register={() => {}}
                value={item.unitBatchNo}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div>

            <div>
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
            </div>

            <div className="pt-1">
              <Button
                onClick={() => removeField(i)}
                text="Delete"
                className="btn-sm btn-danger-500 bg-danger-500"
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

export default ItemsTable;
