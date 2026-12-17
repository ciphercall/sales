import React from "react";
import NameValue from "./NameValue";

const ChicksDeliveryData = ({ data }) => {
  return (
    <div>
      {data.delivery_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-7 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.productName}`} />
          <NameValue name="InvoiceName" value={detail.invoiceName} />
          <NameValue name="BatchNo" value={detail.batchNo} />
          <NameValue name="SQty" value={detail.sQty} />
          <NameValue name="RecQty" value={detail.recQty} />
          <NameValue name="DQty" value={detail.dQty} />
          <NameValue name="Note" value={detail.note} />
        </div>
      ))}
    </div>
  );
};

export default ChicksDeliveryData;
