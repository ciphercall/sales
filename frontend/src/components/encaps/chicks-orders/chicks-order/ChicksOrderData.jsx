import React from "react";
import NameValue from "./NameValue";

const ChicksOrderData = ({ data }) => {
  return (
    <div className="relative">
      {/* <h1 className='text-xl my-4 px-4  text-black-800'>Sales Order Details</h1> */}
      {/* 
      <div className='pt-8'> */}
      {data.chicks_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-5 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue
            name="Product"
            value={`${detail.product?.productName}`}
            className={"min-w-50"}
          />
          {/* <NameValue
            name='Trade Price'
            value={detail.tradePrice}
            className={'min-w-40'}
          /> */}
          <NameValue
            name="Sale Price"
            value={detail.salePrice}
            className={"min-w-40"}
          />

          <NameValue
            name="Quantity"
            value={`${detail.boxQty} Box (${detail.saleQty} P)`}
          />
          <NameValue name="D Qty" value={`${detail.dQty}`} />

          <NameValue
            name="Batch No"
            value={detail.batchNo}
            className={"min-w-40"}
          />
        </div>
      ))}
    </div>
    // </div>
  );
};

export default ChicksOrderData;
