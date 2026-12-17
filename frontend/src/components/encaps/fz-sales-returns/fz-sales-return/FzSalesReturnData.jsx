import React from "react";
import NameValue from "./NameValue";

const FzSalesReturnData = ({ data }) => {
  return (
    <div>
      {data.sales_return_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-7 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue name="Unit" value={`${detail.unit?.name}`} />
          <NameValue name="Trade Price" value={detail.tradePrice} />
          <NameValue name="Sale Price" value={detail.salePrice} />

          <NameValue
            name="S Quantity"
            value={
              // {detail.qty}
              `${detail.bagQty} Bag (${detail.qty} Kg)`
            }
          />
          <NameValue
            name="R Quantity"
            value={
              // {detail.rQty}
              `${detail.rBagQty} Bag (${detail.rQty} Kg)`
            }
          />
          <NameValue name="Note" value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default FzSalesReturnData;
