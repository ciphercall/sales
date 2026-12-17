import React from "react";
import NameValue from "./NameValue";

const FeedDeliveryData = ({ data }) => {
  return (
    <div className="relative">
      {data.delivery_details.map((detail, index) => (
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
          <NameValue name="Qty" value={detail.qty} className={"min-w-40"} />
          <NameValue name="D Qty" value={detail.dQty} className={"min-w-40"} />

          <NameValue name="Note" value={detail.note} className={"min-w-40"} />
        </div>
      ))}
    </div>
    // </div>
  );
};

export default FeedDeliveryData;
