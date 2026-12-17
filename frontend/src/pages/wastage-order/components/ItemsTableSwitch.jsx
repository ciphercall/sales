import React from "react";
import { useFeedOrder } from "../context/WastageOrderProvider";
import WastageItemsTable from "./WastageItemsTable";
import ServiceItemsTable from "./ServiceItemsTable";

const ItemsTableSwitch = () => {
  //return <WastageItemsTable />;
  const { saleType } = useFeedOrder();

  return saleType === "Service" ? <ServiceItemsTable /> : <WastageItemsTable />;
};

export default ItemsTableSwitch;
