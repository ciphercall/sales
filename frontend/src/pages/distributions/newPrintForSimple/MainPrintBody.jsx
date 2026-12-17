import PrintHeader from "@/pages/distributions/newPrintForSimple/PrintHeader.jsx";
import PrintFooter from "@/pages/distributions/newPrintForSimple/PrintFooter.jsx";

export default function MainPrintBody({
  data,
  selectedSector,
  reference,
  poweredBy,
  badge,
  subDeliveryIndex = 0,
}) {
  // Get the appropriate delivery based on badge type and receiverType
  const getDeliveryData = () => {
    if (badge === "মেইন") {
      // Only return main delivery if receiverType is "main"
      if (data?.mainDelivery?.receiverType === "main") {
        return data.mainDelivery;
      }
      return null; // Don't show main delivery if receiverType is not "main"
    } else if (badge === "সাব") {
      // Get specific sub delivery based on index
      const subs = data?.subDeliveries || [];
      return subs[subDeliveryIndex] || subs[0] || null;
    }
    return null;
  };

  const deliveryData = getDeliveryData();

  // Only show "No delivery data available" if it's not a main delivery with receiverType not equal to "main"
  if (!deliveryData) {
    if (badge === "মেইন" && data?.mainDelivery?.receiverType !== "main") {
      return null; // Don't show any message for main delivery when receiverType is not "main"
    }
    return (
      <div className="h-1/2 p-4 text-center text-red-500">
        No {badge} delivery data available
      </div>
    );
  }

  const number = deliveryData?.chicks?.chicksId || `DLV-${deliveryData?.id}`;

  return (
    <div className="h-1/2">
      {/* Header */}
      <PrintHeader barcode={true} reference={reference} number={number} />

      {/* Delivery Information */}
      <section className="mt-4 space-y-2 text-sm">
        <p className="text-center text-base font-bold uppercase">
          {badge}-ডিলার- {poweredBy}{" "}
          {deliveryData?.dOrderId && (
            <span className="rounded-full bg-gray-900 px-2 py-1 text-xs text-white">
              {deliveryData?.dOrderId}
            </span>
          )}
        </p>
        <div className="flex justify-between gap-4">
          <div>
            <p>
              <span className="font-bold">সেক্টর:</span>{" "}
              <span className="font-semibold">
                {selectedSector?.label || "N/A"}
              </span>
            </p>
            <p className="font-bold">
              <span className="font-semibold">ডিলার:</span>{" "}
              {badge === "মেইন" ? (
                <>
                  <span>
                    {deliveryData?.dealer?.tradeNameBn ||
                      deliveryData?.dealer?.tradeName ||
                      "N/A"}
                  </span>
                  <span className="font-semibold">
                    {" "}
                    {"("}
                    {deliveryData?.dealer?.phone || "N/A"}
                    {" )"}
                  </span>
                </>
              ) : (
                <>
                  <span>{deliveryData?.recName}</span>
                  <span className="font-semibold">
                    {" "}
                    {"("}
                    {deliveryData?.recPhone || "N/A"}
                    {" )"}
                  </span>
                </>
              )}
            </p>
            <p>
              <span className="font-bold">ডেলি ঠিকানা:</span>{" "}
              <span className="font-semibold">{deliveryData?.dAddress}</span>
            </p>
            <p>
              <span className="font-bold">রোড:</span>
              <span className="font-semibold"> {deliveryData?.road?.name}</span>
            </p>
            <p>
              <span className="font-bold">গাড়ির নং:</span>{" "}
              <span className="font-semibold">
                {" "}
                {deliveryData?.vehicle?.vehicleNo || "N/A"}
              </span>
            </p>
          </div>
          <div className="">
            <p>
              <span className="font-bold">SO:</span>{" "}
              <span className="font-semibold">
                {deliveryData?.chicks?.employeeName}
              </span>
            </p>
            <p>
              <span className="font-bold">SP Phone:</span>
              <span className="font-semibold">
                {deliveryData?.chicks?.employeePhone}
              </span>
            </p>
            <p>
              <span className="font-bold">INV Date:</span>{" "}
              <span className="font-semibold">
                {deliveryData?.invoiceDate || "N/A"}
              </span>
            </p>
            <p>
              <span className="font-bold">DLV Date:</span>{" "}
              <span className="font-semibold">
                {deliveryData?.deliveryDate || "N/A"}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Table */}
      <section className="mt-3">
        <table className="w-full border border-gray-400 text-center text-[11px]">
          <thead className="bg-gray-100">
            <tr>
              <th className="border border-gray-400 px-1 py-1">SL</th>
              <th className="border border-gray-400 px-1 py-1">Product</th>
              <th className="border border-gray-400 px-1 py-1">Qty (pcs)</th>
              <th className="border border-gray-400 px-1 py-1">Qty (box)</th>
            </tr>
          </thead>
          <tbody>
            {deliveryData?.delivery_details?.map((item, index) =>
              Number(item.sQty) > 0 ? (
                <tr key={item.id}>
                  <td className="border border-gray-400 px-1 py-1 text-center">
                    {index + 1}
                  </td>
                  <td className="border border-gray-400 px-1 py-1">
                    {item.invoiceName !== item.product.productName && (
                      <span className="text-lg text-black-500">*</span>
                    )}
                    {item.invoiceName || "N/A"}{" "}
                    {item.batchNo && (
                      <span className="font-semibold text-gray-600">
                        — {item.batchNo}
                      </span>
                    )}
                  </td>
                  <td className="border border-gray-400 px-1 py-1 text-center">
                    {item.sQty}
                  </td>
                  <td className="border border-gray-400 px-1 py-1 text-center">
                    {(
                      parseFloat(item.sQty || 0) /
                      parseFloat(item.product?.sizeOrWeight || 1)
                    ).toFixed(2)}
                  </td>
                </tr>
              ) : null,
            )}

            <tr>
              <td
                className="border border-gray-400 px-1 py-1 font-bold"
                colSpan={2}
              >
                Total
              </td>
              <td className="border border-gray-400 px-1 py-1 font-bold">
                {deliveryData?.delivery_details?.reduce(
                  (total, item) => Number(total) + Number(item.sQty),
                  0,
                )}
              </td>
              <td className="border border-gray-400 px-1 py-1 font-bold">
                {deliveryData?.delivery_details
                  ?.reduce(
                    (total, item) =>
                      Number(total) +
                      Number(item.sQty) / Number(item.product?.sizeOrWeight),
                    0,
                  )
                  .toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Footer */}
      <PrintFooter poweredBy={poweredBy} />
    </div>
  );
}
