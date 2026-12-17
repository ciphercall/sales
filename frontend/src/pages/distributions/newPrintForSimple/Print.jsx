import React from "react";
import MainPrintBody from "@/pages/distributions/newPrintForSimple/MainPrintBody.jsx";
import PrintDeliveryBody from "@/pages/distributions/newPrintForSimple/PrintDeliveryBody.jsx";

const Receipt = React.forwardRef(function Receipt(
  { data, selectedSector, poweredBy, landscape, view, printLevel, badge },
  ref,
) {
  if (!data) return null;

  return (
    <div
      ref={ref}
      id="receipt"
      className="text-md mx-auto w-full border-gray-300 bg-white p-4 text-gray-900"
    >
      {(poweredBy === "ইনভয়েস" || poweredBy === "চালান") && (
        <>
          <MainPrintBody
            data={data}
            selectedSector={selectedSector}
            poweredBy={poweredBy}
            badge={badge}
            reference="অফিস"
          />

          <div className="border-t border-dashed border-gray-500 pt-2 text-center text-xs">
            cut here
          </div>

          <MainPrintBody
            data={data}
            selectedSector={selectedSector}
            poweredBy={poweredBy}
            badge={badge}
            reference="কাস্টমার"
          />
        </>
      )}

      {/* delivery  print */}
      {printLevel && (
        <PrintDeliveryBody
          rows={data}
          selectedSector={selectedSector}
          reference="কাস্টমার"
          landscape={landscape}
          printLevel={printLevel}
          view={view}
        />
      )}
    </div>
  );
});

export default Receipt;
