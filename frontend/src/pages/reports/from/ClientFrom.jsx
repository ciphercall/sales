import React from "react";
import { InputField, SelectField } from "@/components/ui/FromField.jsx";
import ReportCard from "@/pages/reports/ReportCard.jsx";

export default function ClientFrom({ data, activeTab }) {
  console.log("activeTab", activeTab);
  return (
    <div>
      <ReportCard
        data={data}
        title="Customer Report Form"
        activeTab={activeTab}
      >
        <div className="mb-2 grid grid-cols-3 gap-2">
          <SelectField
            placeholder="Select Trip wise..."
            className="focus:ring-pink-200"
          />
          <InputField
            className="focus:ring-pink-200"
            placeholder="Outside vehicle"
          />
          <SelectField
            placeholder="Select Vehicle..."
            className="focus:ring-pink-200"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <SelectField
            placeholder="Select Vendor..."
            className="focus:ring-pink-200"
          />
          <SelectField
            placeholder="Select Trip Department..."
            className="focus:ring-pink-200"
          />
          <SelectField
            placeholder="Select Client..."
            className="focus:ring-pink-200"
          />
        </div>
        <hr className="my-6 border-gray-200" />
        <div className="mb-2 grid grid-cols-3 gap-2">
          <SelectField
            placeholder="Select All..."
            className="focus:ring-pink-200"
          />
          <SelectField
            placeholder="Select Company..."
            className="focus:ring-pink-200"
          />
        </div>
      </ReportCard>
    </div>
  );
}
