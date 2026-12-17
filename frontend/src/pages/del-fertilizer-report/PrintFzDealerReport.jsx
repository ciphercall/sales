import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import FeedReportService from "@/services/FeedReportService";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import { Link } from "react-router-dom";

const PrintFzDealerReport = () => {
  const [searchParams] = useSearchParams();
  const [reportData, setReportData] = useState(null);

  const dealerId = searchParams.get("dealerId");
  const month = searchParams.get("month");
  const year = searchParams.get("year");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await FeedReportService.allDealersTargetVsAchievement({
          dealerId: dealerId || null,
          year,
          month,
        });
        setReportData(data);
      } catch (error) {
        console.error("Error fetching report data", error);
      }
    };

    if (month && year) {
      fetchData();
    }
  }, [dealerId, month, year]);

  if (!reportData) {
    return <div>Loading...</div>;
  }

  return (
    <div className="print-black">
      {/* Print Styles */}
      <style>
        {`
        @media print {
          body {
            background: white !important;
            color: black !important;
          }
          .print-black {
            color: black !important;
          }
          table, th, td {
            color: black !important;
            border-color: black !important;
            border: 1px solid black;
          }
        }
      `}
      </style>

      <LetterHead />

      {/* Print + Back Buttons */}
      <div className="mb-4 flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/all-fz-dealers-target">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h3 className="mb-4 text-xl font-bold">
        📄 Dealer Fertilizer Target vs Achievement Report
      </h3>
      <p className="mb-4 text-sm">
        Month: {month} / Year: {year}
      </p>

      {reportData?.dealerSummaries?.map((dealer) => (
        <div key={dealer.dealerId} className="mb-6 rounded border p-4 shadow">
          <h3 className="mb-2 text-lg font-bold">
            {dealer.dealerName} ({dealer.dealerCode})
          </h3>

          <div className="mb-3 text-sm font-bold">
            <p>
              🎯 Target Qty: <strong>{dealer.targetQty}</strong>
            </p>
            <p>
              ✅ Achieved Qty: <strong>{dealer.achievedQty}</strong>
            </p>
            <p>
              ↩️ Return Qty: <strong>{dealer.returnQty}</strong>
            </p>
            <p>
              📊 Achievement: <strong>{dealer.percentage}%</strong>
            </p>
          </div>

          {/* Plain Table for Print */}
          <table className="mb-4 w-full border-collapse text-sm">
            <thead>
              <tr className="">
                <th className="border p-2">Product</th>
                <th className="border p-2">Target Qty</th>
                <th className="border p-2">Achieved Qty</th>
                <th className="border p-2">Return Qty</th>
                <th className="border p-2">Achievement (%)</th>
              </tr>
            </thead>
            <tbody>
              {dealer.data.map((row, index) => (
                <tr key={index}>
                  <td className="border p-2">{row.productName}</td>
                  <td className="border p-2">{row.targetQty}</td>
                  <td className="border p-2">{row.achievedQty}</td>
                  <td className="border p-2">{row.returnQty}</td>
                  <td className="border p-2">{row.percentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {reportData?.grandTotal && (
        <div className="mt-4 border-t p-4">
          <h6 className="text-md font-bold">Grand Total</h6>
          <p>
            🎯 Target: {reportData.grandTotal.targetQty} | ✅ Achieved:{" "}
            {reportData.grandTotal.achievedQty} | ↩️ Return:{" "}
            {reportData.grandTotal.returnQty} | 📊 Achievement%:{" "}
            {reportData.grandTotal.percentage}%
          </p>
        </div>
      )}

      {/* Signature Section */}
      <div className="mt-6 grid grid-cols-3 gap-6">
        <div>
          <Signature name="Prepared By" />
        </div>
        <div>
          <Signature name="Authorized By" />
        </div>
        <div>
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintFzDealerReport;
