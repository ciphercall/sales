export default function TodayTotal({ data }) {
  // Get today's date in YYYY-MM-DD format (local)
  const today = new Date();
  const todayStr =
    today.getFullYear() +
    "-" +
    String(today.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(today.getDate()).padStart(2, "0");

  // Filter data to only include today's deliveries
  const todaysData = data.filter((item) => item.deliveryDate === todayStr);

  console.log("todayStr:", todayStr);
  console.log("todaysData:", todaysData);

  // Calculate road-based totals
  const roadTotals = todaysData.reduce((acc, item) => {
    const roadName = item.road;
    const totalQty = item.saleDetails.reduce(
      (sum, detail) => sum + detail.saleQty,
      0,
    );

    if (!acc[roadName]) acc[roadName] = 0;
    acc[roadName] += totalQty;

    return acc;
  }, {});

  const todayTotal = Object.values(roadTotals).reduce(
    (sum, qty) => sum + qty,
    0,
  );

  return (
    <div className="rounded-md bg-gradient-to-l from-gray-400 via-gray-400 to-gray-500 p-4 text-white shadow shadow-gray-800 dark:from-gray-600 dark:via-gray-600 dark:to-gray-800">
      <h3 className="mb-2 text-lg font-semibold text-white dark:text-gray-200">
        Today's Delivery Summary ({todayStr})
      </h3>

      {todaysData.length > 0 ? (
        <>
          <div className="grid-rows-auto grid max-h-36 grid-cols-3 gap-4 overflow-y-auto lg:grid-cols-4">
            {Object.entries(roadTotals).map(([road, qty]) => (
              <div
                key={road}
                className="flex items-center justify-between space-x-2 rounded bg-gradient-to-tl from-cyan-500 via-cyan-600 to-cyan-800 p-2 shadow dark:from-cyan-600 dark:via-cyan-700 dark:to-cyan-900"
              >
                <span>{road}:</span>
                <span className="font-medium">{qty}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-end">
            <span className="font-semibold">Total: {todayTotal}</span>
          </div>
        </>
      ) : (
        <p className="text-gray-300">No deliveries scheduled for today</p>
      )}
    </div>
  );
}
