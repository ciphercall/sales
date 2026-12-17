import React from "react";
import NameValue from "./NameValue";

const DailyPriceHistoryData = ({ data }) => {
  return (
    <div>
      {/* <h1 className='text-xl my-4 px-4  text-black-800'>Daily Price History</h1> */}

      {data.daily_price_histories.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-7 px-4 border border-gray-300"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue name="Category" value={`${detail.category?.name}`} />

          <NameValue name="Available Qty" value={detail.availableQty} />
          <NameValue name="New Price" value={detail.newPrice} />
          <NameValue name="Old Price" value={detail.price} />
          <NameValue name="Date" value={detail.date} />
          <NameValue name="Time" value={detail.time} />
        </div>
      ))}
    </div>
  );
};

export default DailyPriceHistoryData;
