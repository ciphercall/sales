import React from "react";
import NameValue from "./NameValue";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
const LiveBirdOrderData = ({ data }) => {
  return (
    <div className="relative">
      {data.feed_details.map((detail, index) => (
        <div
          key={index}
          className="grid grid-cols-6 border border-gray-300 px-4"
          style={{ fontSize: "smaller" }}
        >
          <NameValue
            name="Product"
            value={`${detail.product?.shortName}`}
            className={"min-w-50"}
          />
          {/* <NameValue
            name='Trade Price'
            value={detail.tradePrice}
            className={'min-w-40'}
          /> */}
          <Renderer permissions={[permissions.liveBirdOrder.salePrice]}>
            <NameValue
              name="Sale Price"
              value={detail.salePrice}
              className={"min-w-40"}
            />
          </Renderer>
          <NameValue name="Qty" value={detail.qty} kg className={"min-w-40"} />
          <NameValue
            name="PCS Qty"
            value={detail.pcsQty}
            pcs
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
  );
};

export default LiveBirdOrderData;
