import Modal from "@/components/ui/Modal.jsx";
import { useState, useEffect } from "react";
import ChicksDeliveryService from "@/services/ChicksDeliveryService";

const chicksDeliveryService = new ChicksDeliveryService();

export default function DeliveryConfirm({
  confirmModalOpen,
  setConfirmModalOpen,
  pendingStatus,
  setPendingStatus,
  mainProducts,
  subProducts,
  loadDeliveries,
  pagination,
}) {
  const [mainData, setMainData] = useState([]);
  const [subData, setSubData] = useState([]);

  console.log("🚚 Delivery Confirm Props:", pendingStatus);

  // Sync props into state
  useEffect(() => {
    if (confirmModalOpen) {
      setMainData(mainProducts || []);
      setSubData(subProducts || []);
    }
  }, [confirmModalOpen, mainProducts, subProducts]);

  // Handle main product input change
  const handleMainChange = (index, value) => {
    const updated = [...mainData];
    updated[index].recQty = parseFloat(value) || 0; // Ensure numeric
    setMainData(updated);
  };

  // Handle sub product input change
  const handleSubChange = (subIndex, detailIndex, value) => {
    const updated = [...subData];
    updated[subIndex].delivery_details[detailIndex].recQty =
      parseFloat(value) || 0;
    setSubData(updated);
  };

  const confirmDelivery = async () => {
    const payload = {
      id: pendingStatus,
      main: {
        id: pendingStatus?.id,
        status: pendingStatus?.status,
        receiverType: pendingStatus?.receiverType,
        products: mainData.map((p) => ({
          ...p,
          recQty:
            Number(p.recQty) === 0 ? parseFloat(p.sQty || 0) : Number(p.recQty),
        })),
      },
      sub: subData.map((item) => ({
        id: item.id,
        receiverType: item.receiverType,
        recName: item.recName,
        products: item.delivery_details.map((d) => ({
          ...d,
          recQty:
            Number(d.recQty) === 0 ? parseFloat(d.sQty || 0) : Number(d.recQty),
        })),
      })),
    };

    console.log("🚚 Delivery Payload:", payload);
    loadDeliveries(pagination.page, pagination.rows);
  };

  // Format number for input display (optional: show 0.00)
  const formatInput = (value) =>
    value !== undefined ? Number(value).toFixed(2) : "0.00";

  return (
    <Modal
      activeModal={confirmModalOpen}
      onClose={() => setConfirmModalOpen(false)}
      labelClass="hidden"
      className="max-w-3xl rounded-xl shadow"
    >
      <div className="p-6">
        <h2 className="mb-6 text-center text-2xl font-bold text-gray-800 dark:text-gray-100">
          Confirm Delivery
        </h2>

        {/* Main Products Table */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-200">
            Main Delivery 🚚
          </h3>
          <p className="mb-4 text-sm font-medium text-gray-900 dark:text-gray-100">
            {pendingStatus?.data?.recName || "N/A"} -{" "}
            {pendingStatus?.data?.recPhone || "N/A"}
          </p>

          {mainData?.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-gray-400 dark:border-gray-700">
              <table className="min-w-full divide-y divide-gray-700 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-800 dark:text-gray-300">
                      Product
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-800 dark:text-gray-300">
                      Sale Qty
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-800 dark:text-gray-300">
                      Return Qty
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700 bg-white dark:divide-gray-800 dark:bg-gray-900">
                  {mainData.map((data, index) => (
                    <tr key={index}>
                      <td className="whitespace-nowrap px-6 py-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                        {data.product?.productName || "Unnamed product"} →{" "}
                        {data?.batchNo}
                      </td>
                      <td className="whitespace-nowrap px-6 py-2 text-sm text-gray-700 dark:text-gray-300">
                        {parseFloat(data.sQty).toFixed(0)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-2 text-sm text-gray-500 dark:text-gray-300">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={
                            data.recQty !== undefined
                              ? data.recQty
                              : parseFloat(data.sQty || 0)
                          }
                          onChange={(e) =>
                            handleMainChange(index, e.target.value)
                          }
                          className="w-20 rounded-md border border-gray-300 bg-white px-3 py-1 text-right text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-lg bg-gray-50 py-4 text-center dark:bg-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No main products
              </p>
            </div>
          )}
        </div>

        {/* Sub Products Table */}
        <div className="mb-8">
          <h3 className="mb-2 text-xl font-semibold text-gray-700 dark:text-gray-200">
            Sub Delivery 🚚
          </h3>

          {subData?.length > 0 ? (
            subData.map((sub, i) => (
              <div key={i} className="mb-6">
                <h4 className="mb-2 text-lg font-medium text-gray-700 dark:text-gray-200">
                  {sub.recName || "Unknown receiver"} - {sub.recPhone || "N/A"}
                </h4>
                <div className="overflow-x-auto rounded-lg border border-gray-400 dark:border-gray-700">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-700 dark:text-gray-300">
                          Product
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-700 dark:text-gray-300">
                          Sale Qty
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-700 dark:text-gray-300">
                          Return Qty
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-800 dark:bg-gray-900">
                      {sub.delivery_details?.map((p, j) => (
                        <tr key={j}>
                          <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100">
                            {p.product?.productName || "Unnamed product"} →{" "}
                            {p?.batchNo}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                            {parseFloat(p.sQty || 0).toFixed(0)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500 dark:text-gray-300">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={
                                p.recQty !== undefined
                                  ? p.recQty
                                  : parseFloat(p.sQty || 0)
                              }
                              onChange={(e) =>
                                handleSubChange(i, j, e.target.value)
                              }
                              className="w-20 rounded-md border border-gray-300 bg-white px-3 py-1 text-right text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-lg bg-gray-50 py-4 text-center dark:bg-gray-700">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No sub deliveries
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4 border-t border-gray-200 pt-4 dark:border-gray-700">
          <button
            onClick={confirmDelivery}
            className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
          >
            Confirm Delivery
          </button>
          <button
            onClick={() => {
              setConfirmModalOpen(false);
              setPendingStatus(null);
            }}
            className="rounded-md bg-gray-200 px-5 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600 dark:focus:ring-offset-gray-800"
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  );
}
