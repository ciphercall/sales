import React from "react";
import NameValue from "./NameValue";

const ChicksSalesReturnData = ({ data }) => {
  return (
    <div>
      {data.sales_return_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-8 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.shortName}`} />
          {/* <NameValue name="Unit" value={`${detail.unit?.name}`} /> */}
          <NameValue name="Batch No" value={detail.batchNo} />
          <NameValue name="Sale Price" value={detail.salePrice} />
          <NameValue name="SQty" value={detail.sQty} />
          <NameValue name="R Pcs Qty" value={detail.rQty} />
          <NameValue name="R Box Qty" value={detail.rBoxQty} />
          <NameValue name="Unit Price" value={detail.unitPrice || "N/A"} />
          <NameValue name="Remarks" value={detail.remarks || "N/A"} />
        </div>
      ))}
    </div>
  );
};

export default ChicksSalesReturnData;
