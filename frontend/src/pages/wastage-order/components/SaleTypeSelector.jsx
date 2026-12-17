import React from "react";
import Select from "@/components/ui/Select";
import { useFeedOrder } from "../context/WastageOrderProvider";

const SaleTypeSelector = () => {
  const { saleType, setSaleType } = useFeedOrder();

  return (
    <div className="rounded border border-primary-500 bg-white p-4 shadow dark:bg-[#0F172A]">
      <div className="max-w-sm">
        <Select
          label="Sale Type"
          placeholder="Select Sale Type First"
          options={[
            { label: "Service", value: "Service" },
            { label: "Wholesale", value: "Wholesale" },
            { label: "Retail", value: "Retail" },
            { label: "Bulk Sale", value: "Bulk Sale" },
            { label: "Online Sale", value: "Online Sale" },
          ]}
          value={saleType || ""}
          onChange={(e) => setSaleType(e.target.value)}
          required
        />
      </div>
    </div>
  );
};

export default SaleTypeSelector;
