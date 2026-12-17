import React from "react";
import world from "@/constant/world-map.json";
import { VectorMap } from "@south-paw/react-vector-maps";

const VMap = () => {
  return (
    <div className="w-full">
      <VectorMap {...world} className="dash-codevmap h-[350px] w-full" />
    </div>
  );
};

export default VMap;
