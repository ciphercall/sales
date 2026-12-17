import React, { useEffect } from "react";
import { Dialog } from "@headlessui/react";
import useGenerateDealerBalance from "@/hooks/useGenerateDealerBalance.js";

export default function DeliveryDetailsModal({ isOpen, onClose, row }) {
  if (!row) return null;

  const { sector, mainDelivery, deliveryDate, cZone } = row;
  const dealer = mainDelivery?.dealer || {};
  const deliveryDetails = mainDelivery?.delivery_details || [];

  // ✅ use the hook correctly
  const { dealerBalance, loadingBalance, fetchDealerBalance } =
    useGenerateDealerBalance();

  // ✅ Fetch dealer balance when modal opens
  useEffect(() => {
    if (isOpen && dealer.id) {
      fetchDealerBalance(dealer.id);
    }
  }, [isOpen, dealer.id]);

  console.log("dealer", dealer);

  return (
    <Dialog open={isOpen} onClose={onClose} className="relative z-50">
      <div className="bg-black/50 fixed inset-0" aria-hidden="true" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <Dialog.Panel className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-xl dark:bg-neutral-900">
          {/* Header */}
          <div className="mb-6 border-b pb-4">
            <h2 className="text-lg font-bold text-gray-800 dark:text-white">
              Sector: {sector} | Zone: {cZone} | Date: {deliveryDate}
            </h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              Dealer: <span className="font-semibold">{dealer.tradeName}</span>
              <br />
              Dealer Balance:{" "}
              {loadingBalance
                ? "Loading..."
                : (dealerBalance?.current_balance ?? "N/A")}
              <br />
              Phone: {dealer.phone} <br />
              Address: {mainDelivery?.dAddress || "N/A"}
            </p>
          </div>

          {/* Chicks Details Table */}
          <div className="overflow-x-auto">
            <table className="w-full table-auto border text-sm text-gray-700 dark:text-gray-200">
              <thead className="bg-gray-100 dark:bg-neutral-800">
                <tr>
                  <th className="border px-3 py-2">#</th>
                  <th className="border px-3 py-2">Product</th>
                  <th className="border px-3 py-2">Size/Weight</th>
                  <th className="border px-3 py-2">Sale Qty</th>
                  <th className="border px-3 py-2">Received Qty</th>
                  <th className="border px-3 py-2">Delivered Qty</th>
                  <th className="border px-3 py-2">Boxes</th>
                </tr>
              </thead>
              <tbody>
                {deliveryDetails.map((detail, i) => {
                  const boxCount =
                    parseFloat(detail.sQty || 0) /
                    parseFloat(detail.product?.sizeOrWeight || 1);

                  return (
                    <tr key={i} className="text-center">
                      <td className="border px-3 py-1">{i + 1}</td>
                      <td className="border px-3 py-1">
                        {detail.product?.shortName}
                      </td>
                      <td className="border px-3 py-1">
                        {detail.product?.sizeOrWeight}
                      </td>
                      <td className="border px-3 py-1">{detail.sQty}</td>
                      <td className="border px-3 py-1">{detail.recQty}</td>
                      <td className="border px-3 py-1">{detail.dQty}</td>
                      <td className="border px-3 py-1">
                        {boxCount.toFixed(1)} Box
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Cost Summary */}
          <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
            <div className="rounded bg-gray-100 p-3 dark:bg-neutral-800">
              <p>
                <span className="font-bold">Total Amount:</span>{" "}
                {row.totalAmount}
              </p>
              <p className="text-red-500">
                <span className="font-bold">Due Amount:</span> {row.dueAmount}
              </p>
              <p>
                <span className="font-bold">Payment Status:</span>{" "}
                {row.paymentStatus}
              </p>
              <p>
                <span className="font-bold">Payment Type:</span>{" "}
                {row.paymentType}
              </p>
            </div>

            <div className="rounded bg-gray-100 p-3 dark:bg-neutral-800">
              <p>
                <span className="font-bold">Transport Cost:</span>{" "}
                {row.transportCost}
              </p>
              <p>
                <span className="font-bold">Others Cost:</span>{" "}
                {row.othersCost?.[1] > 0
                  ? `${row.othersCost?.[0]} - ${row.othersCost?.[1]}`
                  : "0"}
              </p>
              <p>
                <span className="font-bold">Discount:</span> {row.discount}
              </p>
              <p>
                <span className="font-bold">Final Discount:</span>{" "}
                {row.fDiscount}
              </p>
              <p>
                <span className="font-bold">VAT:</span> {row.vat}
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 flex justify-end">
            <button
              onClick={onClose}
              className="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600"
            >
              Close
            </button>
          </div>
        </Dialog.Panel>
      </div>
    </Dialog>
  );
}
