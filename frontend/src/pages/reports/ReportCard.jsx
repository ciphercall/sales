import React, { useState } from "react";
import PrintTable from "@/pages/reports/print/PrintTable.jsx";
import { fuelPrintCols } from "@/pages/reports/cols/FuelPrintCols.jsx";
import PrintBarChart from "@/pages/reports/print/PrintBarChart.jsx";
import ChartPrint from "@/pages/reports/print/ChartPrint.jsx";
import PrintPieChart from "@/pages/reports/print/PrintPieChart.jsx";
import clsx from "clsx";

export default function ReportCard({ children, title, data, activeTab }) {
  const [orientation, setOrientation] = useState("landscape");
  const [preview, setPreview] = useState(false);

  return (
    <div className="">
      <h4>{title}</h4>
      <form onSubmit={(e) => e.preventDefault()}>
        <div className="py-5">{children}</div>
      </form>

      <PrintTable footer={true} documentTitle={""} columns={fuelPrintCols} />

      <ChartPrint
        orientation={orientation}
        setOrientation={setOrientation}
        documentTitle={activeTab}
      >
        <div
          className={clsx(
            orientation === "landscape"
              ? "grid grid-cols-2 justify-center gap-4 pt-10"
              : "flex flex-col items-center justify-center pb-5",
          )}
        >
          <PrintBarChart className="md:w-[50rem]" isPrinting={true} />
          <div className="flex items-center justify-center">
            <PrintPieChart
              title="Vehicle Trip Financial Summary"
              className="w-[25rem]"
              isPrinting={true}
            />
          </div>
        </div>
      </ChartPrint>
    </div>
  );
}
