import React from "react";
import NameValue from "./NameValue";

const ChicksDPHistoryData = ({ data }) => {
  return (
    <div>
      {data.chicks_dp_histories.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-8 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue name="Product" value={`${detail.product?.shortName}`} />
          {/* <NameValue name='CZone' value={`${detail.cZone?.name}`} /> */}
          <NameValue name="CZone" value={detail.cZone?.zoneName} />
          <NameValue name="ChangeType" value={detail.changeType || "N/A"} />
          <NameValue name="Date" value={detail.date} />
          <NameValue name="P Cost" value={detail.pCost} />
          <NameValue name="Mrp" value={detail.mrp} />
          <NameValue name="Sale Price" value={detail.salePrice} />
          <NameValue name="Status" value={detail.status} />
        </div>
      ))}
    </div>
  );
};

export default ChicksDPHistoryData;
