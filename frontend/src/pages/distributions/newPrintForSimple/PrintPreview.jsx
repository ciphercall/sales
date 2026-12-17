import MainPrintBody from "@/pages/distributions/newPrintForSimple/MainPrintBody.jsx";
import clsx from "clsx";

export default function PrintPreview({
  data,
  selectedSector,
  poweredBy,
  landscape,
  badge,
  subDeliveryIndex = 0, // Add this prop to handle which sub delivery to show
}) {
  return (
    <div
      className={clsx(
        "text-black mx-auto my-10 rounded bg-gray-50 p-4 text-gray-950 shadow-lg",
        landscape ? "max-w-7xl" : "max-w-5xl",
      )}
    >
      {/* Office Copy */}
      {(poweredBy === "ইনভয়েস" || poweredBy === "চালান") && (
        <>
          <MainPrintBody
            data={data}
            selectedSector={selectedSector}
            poweredBy={poweredBy}
            reference="অফিস"
            badge={badge}
            subDeliveryIndex={subDeliveryIndex}
          />

          {/* Separator */}
          <div className="my-4 border-t border-dashed border-gray-500 pt-2 text-center text-xs">
            cut here
          </div>

          {/* Customer Copy */}
          <MainPrintBody
            data={data}
            selectedSector={selectedSector}
            poweredBy={poweredBy}
            reference="কাস্টমার"
            badge={badge}
            subDeliveryIndex={subDeliveryIndex}
          />
        </>
      )}
    </div>
  );
}
