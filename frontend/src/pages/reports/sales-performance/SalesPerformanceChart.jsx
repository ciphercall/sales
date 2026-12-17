import React, { useMemo, useState } from "react";
import PrintPieChart from "@/pages/reports/sales-performance/PieChart.jsx";

const SalesPerformanceChart = ({ report }) => {
  const [pieView, setPieView] = useState("amount");
  // amount | qty | production

  console.log("report", report);

  const pieConfig = useMemo(() => {
    if (!report?.top_totals) return { keys: [], labels: [] };

    switch (pieView) {
      case "qty":
        return {
          keys: ["sale_qty", "return_qty", "net_qty"],
          labels: ["Sale Qty", "Return Qty", "Net Qty"],
        };

      case "production":
        return {
          keys: ["production_qty"],
          labels: ["Production Qty"],
        };

      case "amount":
      default:
        return {
          keys: ["sale_amount", "return_amount", "net_amount"],
          labels: ["Sale Amount", "Return Amount", "Net Amount"],
        };
    }
  }, [pieView, report?.top_totals]);

  return (
    <div className="mt-6 rounded-md bg-white p-6 shadow-md">
      {/* 🔘 Toggle Buttons */}
      <div className="mb-4 flex gap-2">
        {["amount", "qty", "production"].map((type) => (
          <button
            key={type}
            onClick={() => setPieView(type)}
            className={`rounded px-3 py-1 text-sm capitalize transition ${
              pieView === type
                ? "bg-blue-600 text-white"
                : "bg-gray-200 hover:bg-gray-300"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* 📊 Pie Chart */}
      <PrintPieChart
        title="Sales Performance"
        labels={pieConfig.labels}
        keys={pieConfig.keys}
        data={report?.top_totals}
        className="mx-auto w-[22rem]"
      />
    </div>
  );
};

export default SalesPerformanceChart;
