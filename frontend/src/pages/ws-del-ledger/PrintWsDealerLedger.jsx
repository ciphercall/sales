import { useState, useEffect } from "react";
// Services

import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import DealerLedgerService from "@/services/DealerLedgerService";
const PrintWsDealerLedger = () => {
  // Company ledger list
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
  });

  const chartOfHeadId = searchParams.get("selectedHeadId");
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");
  const companyId = searchParams.get("companyId");

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        if (!chartOfHeadId || !fromDate || !toDate) {
          throw new Error("Ledger, From Date and To Date are required.");
        }
        if (
          !dayjs(fromDate).isValid() ||
          !dayjs(toDate).isValid() ||
          dayjs(toDate).isBefore(dayjs(fromDate), "day")
        ) {
          throw new Error("Please select a valid date range.");
        }

        const payload = {
          chartOfHeadId: Number(chartOfHeadId),
          fromDate,
          toDate,
          categoryId: 7,
        };

        const data = await new DealerLedgerService().wsDealerLedgerReport(
          payload,
        );

        if (!cancelled) {
          setLedgerData({
            previousBalance: data?.previousBalance ?? 0,
            reportData: data?.reportData ?? [],
          });
        }
      } catch (err) {
        console.error("Error fetching Wastage Dealer Ledger:", err);
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Failed to load ledger data.",
          );
          setLedgerData({ previousBalance: 0, reportData: [] });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [chartOfHeadId, companyId, fromDate, toDate]);

  return (
    // <div>
    <div className="print-black">
      {/* Inline CSS for Print-Specific Styles */}
      <style>
        {`
        /* Print-specific styles */
        @media print {
          body {
            color: black !important;
            background: white !important;
          }
          .print-black {
            color: black !important;
          }
          table, th, td {
            color: black !important;
            border-color: black !important;
          }
        }
      `}
      </style>

      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          disabled={loading || !!error}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/ws-del-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <br />
      <h4 className="print-black">Wastage Dealer Ledger</h4>
      {loading && <p className="print:hidden">Loading ledger data...</p>}
      {error && <p className="text-red-600 print:hidden">{error}</p>}
      <br />
      <div>
        {ledgerData?.reportData?.length > 0 ? (
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="">
                <th className="border border-gray-300 p-2">SN</th>
                <th className="border border-gray-300 p-2">ID</th>
                <th className="border border-gray-300 p-2">Company</th>
                <th className="border border-gray-300 p-2">D/B Name</th>
                <th className="border border-gray-300 p-2">Voucher No</th>
                <th className="border border-gray-300 p-2">Voucher Type</th>
                <th className="border border-gray-300 p-2">Voucher Date</th>
                <th className="border border-gray-300 p-2">Debit</th>
                <th className="border border-gray-300 p-2">Credit</th>
                <th className="border border-gray-300 p-2">Balance</th>
                <th className="border border-gray-300 p-2">Note</th>
                {/* <th className='border border-gray-300 p-2'>Status</th> */}
              </tr>
            </thead>
            <tbody>
              {(() => {
                let runningBalance = Number(ledgerData.previousBalance);
                let totalDebit = 0;
                let totalCredit = 0;

                const isDarkMode =
                  document.documentElement.classList.contains("dark");

                const rows = [];

                // Add BF row at the top
                rows.push(
                  <tr
                    key="bf-initial"
                    // className={`font-bold text-black${
                    //   isDarkMode
                    //     ? "text-black bg-gray-700"
                    //     : "text-black bg-blue-100"
                    // }`}
                  >
                    <td
                      className="border border-gray-300 p-2 text-center"
                      colSpan="7"
                    >
                      BF
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      0
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      0
                    </td>
                    <td className="border border-gray-300 p-2 text-center text-blue-600">
                      {runningBalance.toLocaleString()}
                    </td>
                    <td colSpan="2" className="border border-gray-300 p-2"></td>
                  </tr>,
                );

                // Process each transaction row
                ledgerData.reportData.forEach((item, index) => {
                  const debit = Number(item.debit) || 0;
                  const credit = Number(item.credit) || 0;

                  // Update running balance
                  runningBalance += debit - credit;

                  // Accumulate totals
                  totalDebit += debit;
                  totalCredit += credit;

                  rows.push(
                    <tr key={item.id}>
                      <td className="border border-gray-300 p-2 text-center">
                        {index + 1}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.chartOfHeadId}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.nameEn}
                      </td>
                      {/* <td className='border border-gray-300 p-2'>
                        {item.name}
                      </td> */}
                      <td className="border border-gray-300 p-2 text-center">
                        <span className="text-md text-center font-bold">
                          {item.name}
                        </span>{" "}
                        <br />
                        {/* {item.salesOrderDetails &&
                        item.salesOrderDetails.length > 0 ? (
                          item.salesOrderDetails.map((detail, idx) => (
                            <div key={idx} className="text-sm">
                              {detail.productName} - {detail.qty} *
                              {detail.salePrice} =
                              {(detail.qty * detail.salePrice).toLocaleString()}
                            </div>
                          )) */}
                        {item.salesOrderDetails &&
                        item.salesOrderDetails.length > 0 ? (
                          item.salesOrderDetails.map((detail, idx) => {
                            const qty = Number(detail.displayQty ?? 0);
                            const price = Number(detail.salePrice ?? 0);
                            const line = (qty * price).toLocaleString();

                            return (
                              <div key={idx} className="text-sm">
                                {detail.productName} - {qty} × {price} = {line}
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-sm text-gray-500">null</span>
                        )}
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {item.voucherNo}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.voucherType}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.voucherDate}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {debit}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {credit}
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {runningBalance.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item.note}
                      </td>
                      {/* <td className="border border-gray-300 p-2">{item.status}</td> */}
                    </tr>,
                  );
                });

                // Add Total row at the bottom
                rows.push(
                  <tr
                    key="total"
                    className={`font-bold text-black${
                      isDarkMode ? "bg-gray-800 text-gray-300" : "bg-gray-200"
                    }`}
                  >
                    <td
                      colSpan="7"
                      className="border border-gray-300 p-2 text-right"
                    >
                      Total
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {totalDebit}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {totalCredit}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {runningBalance}
                    </td>
                    <td colSpan="2" className="border border-gray-300 p-2"></td>
                  </tr>,
                );

                return rows;
              })()}
            </tbody>
          </table>
        ) : (
          <p>No data available.</p>
        )}
      </div>

      {/* Signature Section */}
      <div className="print-black mt-6 grid grid-cols-3 gap-6">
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

export default PrintWsDealerLedger;
