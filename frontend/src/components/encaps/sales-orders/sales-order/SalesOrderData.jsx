import React from "react";
import NameValue from "./NameValue";

const SalesOrderData = ({ data }) => {
  return (
    <div className="relative">
      {/* <h1 className='text-xl my-4 px-4  text-black-800'>Sales Order Details</h1> */}
      {/* 
      <div className='pt-8'> */}
      {data.sales_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-6 border border-gray-300 px-4"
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
            name="Daily Price"
            value={`${detail.dailyPrice?.currentPrice}`}
            className={"min-w-40"}
          />
          <NameValue
            name="Sale Price"
            value={detail.salePrice}
            className={"min-w-40"}
          />

          <NameValue
            name="Quantity"
            value={detail.qty}
            className={"min-w-40"}
          />
          <NameValue
            name="Unit"
            value={`${detail.unit?.name}`}
            className={"min-w-40"}
          />
          <NameValue
            name="Unit Batch No"
            value={detail.unitBatchNo}
            className={"min-w-40"}
          />
        </div>
      ))}
    </div>
    // </div>
  );
};

export default SalesOrderData;
