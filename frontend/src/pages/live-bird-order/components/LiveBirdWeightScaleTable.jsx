import React, { useEffect, useState } from "react";
import { useFeedOrder } from "../context/LiveBirdOrderProvider";

const LiveBirdWeightScaleTable = () => {
  const { dealerId, setOrderList, isKgSalable } = useFeedOrder();
  const [scaleData, setScaleData] = useState([]);
  const [checkedItems, setCheckedItems] = useState({});

  useEffect(() => {
    if (!dealerId) {
      setScaleData([]);
      return;
    }

    const mock = [
      { sId: 1, productName: "Product 1", netW: 200 },
      { sId: 2, productName: "Product 2", netW: 300 },
      { sId: 3, productName: "Product 3", netW: 250 },
    ];

    setScaleData(mock);
  }, [dealerId]);

  // KG sale OFF হলে scale selection clear হবে।
  useEffect(() => {
    if (!isKgSalable) {
      setCheckedItems({});
    }
  }, [isKgSalable]);

  const handleSelect = (row, checked) => {
    if (!isKgSalable) return;

    const nextCheckedItems = {
      ...checkedItems,
      [row.sId]: checked,
    };

    setCheckedItems(nextCheckedItems);

    // Net W total
    const totalNetW = Object.entries(nextCheckedItems)
      .filter(([_, isChecked]) => isChecked)
      .map(([id]) => {
        const found = scaleData.find((x) => x.sId === Number(id));
        return found ? found.netW : 0;
      })
      .reduce((sum, val) => sum + val, 0);

    // qty (Bird Weight kg) update
    setOrderList((prev) => {
      const updated = [...prev];

      if (updated.length > 0) {
        updated[0] = {
          ...updated[0],
          qty: totalNetW,
          bookingKGQty: totalNetW,
          qtyError: Number(totalNetW) > Number(updated[0]?.stock || 0),
          readOnlyByScale: true,
        };
      }

      return updated;
    });
  };

  // KG sale OFF হলে Weight Scale table দরকার নেই।
  if (!isKgSalable) return null;

  return (
    <div className="mt-4">
      <h5 className="mb-2 font-semibold">Weight Scale Info</h5>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border">
          <thead>
            <tr>
              <th className="border p-2">Select</th>
              <th className="border p-2">Product</th>
              <th className="border p-2">Scale Id</th>
              <th className="border p-2">Net W</th>
            </tr>
          </thead>

          <tbody>
            {scaleData.map((row) => (
              <tr key={row.sId}>
                <td className="border p-2 text-center">
                  <input
                    type="checkbox"
                    checked={!!checkedItems[row.sId]}
                    onChange={(e) => handleSelect(row, e.target.checked)}
                  />
                </td>
                <td className="border p-2">{row.productName}</td>
                <td className="border p-2">{row.sId}</td>
                <td className="border p-2">{row.netW}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LiveBirdWeightScaleTable;
