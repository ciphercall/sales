import React, { useEffect, useState } from "react";

const LiveBirdUpdateWeightScaleTable = ({ dealerId, setOrderList }) => {
  const [scaleData, setScaleData] = useState([]);
  const [checkedItems, setCheckedItems] = useState({});

  // ✅ Fetch or mock weight data when dealer selected
  useEffect(() => {
    if (!dealerId) return setScaleData([]);
    const mock = [
      { sId: 1, productName: "Product 1", netW: 200 },
      { sId: 2, productName: "Product 2", netW: 300 },
      { sId: 3, productName: "Product 3", netW: 250 },
    ];
    setScaleData(mock);
  }, [dealerId]);

  // ✅ Checkbox select handler
  const handleSelect = (row, checked) => {
    setCheckedItems((prev) => ({ ...prev, [row.sId]: checked }));

    // ✅ Net Weight sum
    const totalNetW = Object.entries({
      ...checkedItems,
      [row.sId]: checked,
    })
      .filter(([_, isChecked]) => isChecked)
      .map(([id]) => {
        const found = scaleData.find((x) => x.sId === Number(id));
        return found ? found.netW : 0;
      })
      .reduce((sum, val) => sum + val, 0);

    // ✅ Update Bird Weight (kg)
    setOrderList((prev) => {
      const updated = [...prev];
      if (updated.length > 0) {
        updated[0] = {
          ...updated[0],
          qty: totalNetW, // kg sum
          readOnlyByScale: true, // to keep Bird Weight disabled
        };
      }
      return updated;
    });
  };

  // ✅ Hide table if no dealer selected
  if (!dealerId) return null;

  return (
    <div className="mt-3 rounded border border-primary-400 p-3">
      <h5 className="mb-2 font-semibold text-primary-400">Weight Scale Info</h5>
      <div className="overflow-x-auto">
        <table className="min-w-full border text-sm">
          <thead className="bg-primary-500 text-white">
            <tr>
              <th className="w-[60px] border px-2 py-1 text-center">Select</th>
              <th className="w-[250px] border px-2 py-1 text-left">Product</th>
              <th className="w-[90px] border px-2 py-1 text-center">
                Scale Id
              </th>
              <th className="w-[100px] border px-2 py-1 text-center">Net W</th>
            </tr>
          </thead>
          <tbody>
            {scaleData.map((row) => (
              <tr
                key={row.sId}
                className="transition-colors hover:bg-primary-700 hover:text-white"
              >
                <td className="border px-2 py-1 text-center">
                  <input
                    type="checkbox"
                    checked={!!checkedItems[row.sId]}
                    onChange={(e) => handleSelect(row, e.target.checked)}
                  />
                </td>
                <td className="border px-2 py-1">{row.productName}</td>
                <td className="border px-2 py-1 text-center">{row.sId}</td>
                <td className="border px-2 py-1 text-center">{row.netW}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LiveBirdUpdateWeightScaleTable;
