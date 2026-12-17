import React, { useEffect, useState } from "react";
import FeedReportService from "@/services/FeedReportService";
import dayjs from "dayjs";

const ReturnSaleSummary = () => {
  const [returnData, setReturnData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReturnSummary = async () => {
      try {
        const data = await FeedReportService.getFeedReturnSum();
        setReturnData(data);
      } catch (error) {
        console.error("Failed to load return sale summary:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReturnSummary();
  }, []);

  return (
    <div className="p-4">
      <h2 className="mb-4 text-xl font-semibold">Feed Return Summary</h2>
      <div className="max-h-[400px] overflow-y-auto rounded border">
        {loading ? (
          <p>Loading...</p>
        ) : returnData.length === 0 ? (
          <p>No return data found for this month.</p>
        ) : (
          <table className="w-full border-collapse border text-sm">
            <thead className="sticky top-0 z-10 bg-blue-500">
              <tr>
                <th className="border p-2">ID</th>
                <th className="border p-2">Date</th>
                <th className="border p-2">Dealer</th>
                <th className="border p-2">Product</th>
                <th className="border p-2">Qty</th>
                <th className="border p-2">Amount</th>
              </tr>
            </thead>

            <tbody>
              {Object.entries(returnData).map(([returnId, items]) => {
                return (
                  <React.Fragment key={returnId}>
                    {/* First row: shows shared info + first product */}
                    <tr>
                      <td className="border p-2" rowSpan={items.length}>
                        <strong>S:</strong> {items[0].feed_order_code || "N/A"}
                        <br />
                        <strong>R:</strong> {items[0].saleReturnId || "N/A"}
                      </td>
                      <td className="border p-2" rowSpan={items.length}>
                        <strong>In:</strong>{" "}
                        {dayjs(items[0].invoiceDate).format("DD-MM-YYYY")}
                        <br />
                        <strong>Re:</strong>{" "}
                        {dayjs(items[0].returnDate).format("DD-MM-YYYY")}
                      </td>
                      <td className="border p-2" rowSpan={items.length}>
                        {items[0].dealername}
                      </td>
                      {/* First product row */}
                      <td className="border p-2">{items[0].productname}</td>
                      <td className="border p-2">
                        <strong>S:</strong> {items[0].bagQty} Bag (
                        {items[0].qty} Kg)
                        <br />
                        <strong>R:</strong> {items[0].rBagQty} Bag (
                        {items[0].rQty} Kg)
                      </td>
                      <td className="border p-2">
                        <div>
                          <strong>Sale Price:</strong> {items[0].salePrice}
                        </div>
                        <div>
                          <strong>Statement:</strong>
                          <br />
                          {parseFloat(items[0].totalAmount).toFixed(2)} (Total)
                          -{parseFloat(items[0].totalReturnAmount).toFixed(2)}{" "}
                          (Return) =
                          <strong>
                            {(
                              parseFloat(items[0].totalAmount) -
                              parseFloat(items[0].totalReturnAmount)
                            ).toFixed(2)}
                          </strong>
                        </div>
                      </td>
                    </tr>

                    {/* Remaining product rows (if any) */}
                    {items.slice(1).map((item, i) => (
                      <tr key={`${returnId}-p-${i}`}>
                        <td className="border p-2">{item.productname}</td>
                        <td className="border p-2">
                          <strong>S:</strong> {item.bagQty} Bag ({item.qty} Kg)
                          <br />
                          <strong>R:</strong> {item.rBagQty} Bag ({item.rQty}{" "}
                          Kg)
                        </td>
                        <td className="border p-2">
                          <div>
                            <strong>Sale Price:</strong> {item.salePrice}
                          </div>
                          <div>
                            <strong>Statement:</strong>
                            <br />
                            {parseFloat(item.totalAmount).toFixed(2)} (Total) -
                            {parseFloat(item.totalReturnAmount).toFixed(2)}{" "}
                            (Return) =
                            <strong>
                              {(
                                parseFloat(item.totalAmount) -
                                parseFloat(item.totalReturnAmount)
                              ).toFixed(2)}
                            </strong>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default ReturnSaleSummary;
