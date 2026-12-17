import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import CompanyLedgerService from "@/services/CompanyLedgerService";

import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import dayjs from "dayjs";
import DealerLedgerService from "@/services/DealerLedgerService";
const TYPE_LABELS = {
  fertilizer: "Fertilizer",
  // feed: "Feed",
  // chicks: "Chicks",
  // all: "Feed & Chicks",
};

const PrintFzDealerLedger = () => {
  // Company ledger list
  const [searchParams] = useSearchParams();
  const [trackList, setTrackList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
    pendingReportData: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const chartOfHeadId = searchParams.get("selectedHeadId");
        const fromDate = searchParams.get("fromDate");
        const toDate = searchParams.get("toDate");
        const type = (searchParams.get("type") || "fertilizer").toLowerCase();

        const payload = {
          chartOfHeadId: chartOfHeadId || null,
          fromDate: fromDate,
          toDate: toDate,
          type,
        };

        const data = await new DealerLedgerService().fzDealerLedgerReport(
          payload,
        );

        setLedgerData({
          previousBalance: data?.previousBalance || 0,
          reportData: data?.reportData || [],
          pendingReportData: data?.pendingReportData || [],
        });
      } catch (err) {
        console.log("Error fetching data:", err);
      }
      setLoading(false);
    };

    fetchData();
  }, [searchParams]);

  const calcTotals = (rows, startingBalance = 0) => {
    let totalDebit = 0;
    let totalCredit = 0;
    let endBalance = Number(startingBalance || 0);

    (rows || []).forEach((row) => {
      const debit = Number(row?.debit || 0);
      const credit = Number(row?.credit || 0);

      totalDebit += debit;
      totalCredit += credit;
      endBalance += debit - credit;
    });

    return {
      totalDebit,
      totalCredit,
      endBalance,
      net: totalDebit - totalCredit,
    };
  };

  const renderPendingLedgerTable = (rowsData) => {
    if (!Array.isArray(rowsData) || rowsData.length === 0) {
      return null;
    }

    return (
      <div className="mt-6">
        <h5 className="mb-2 text-center font-bold">Pending Sale / Payment</h5>

        <table className="w-full table-auto border-collapse border border-gray-300">
          <thead>
            <tr>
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
            </tr>
          </thead>

          <tbody>
            {(() => {
              let runningBalance = 0;
              let totalDebit = 0;
              let totalCredit = 0;

              const rows = [];

              /*
              |--------------------------------------------------------------------------
              | Pending BF
              |--------------------------------------------------------------------------
              */
              rows.push(
                <tr key="pending-bf">
                  <td
                    colSpan="7"
                    className="border border-gray-300 p-2 text-center font-bold"
                  >
                    BF
                  </td>

                  <td className="border border-gray-300 p-2 text-center">0</td>

                  <td className="border border-gray-300 p-2 text-center">0</td>

                  <td className="border border-gray-300 p-2 text-center font-bold">
                    0
                  </td>

                  <td className="border border-gray-300 p-2"></td>
                </tr>,
              );

              rowsData.forEach((item, index) => {
                const debit = Number(item?.debit || 0);
                const credit = Number(item?.credit || 0);

                runningBalance += debit - credit;

                totalDebit += debit;
                totalCredit += credit;

                const isPaymentReceive =
                  /^PRI/i.test(String(item?.voucherNo || "")) ||
                  /paymentrecei?ve/i.test(String(item?.voucherType || ""));

                rows.push(
                  <tr key={`pending-${item?.id ?? index}-${index}`}>
                    <td className="border border-gray-300 p-2 text-center">
                      {index + 1}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item?.chartOfHeadId}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item?.nameEn}
                    </td>

                    {/* D/B Name + Details */}
                    <td className="border border-gray-300 p-2 text-center align-top">
                      <div className="text-sm font-bold">{item?.name}</div>

                      {isPaymentReceive ? (
                        item?.paymentLines?.length > 0 ? (
                          item.paymentLines.map((payment, i) => (
                            <div key={`payment-${i}`} className="text-xs">
                              {payment?.shortName || payment?.bankName || "—"}
                              {" — "}
                              {Number(payment?.amount || 0).toLocaleString()}
                            </div>
                          ))
                        ) : (
                          <span className="text-xs">—</span>
                        )
                      ) : item?.salesOrderDetails?.length > 0 ? (
                        item.salesOrderDetails.map((detail, i) => {
                          const qty = Number(detail?.displayQty ?? 0);

                          const price = Number(detail?.salePrice ?? 0);

                          const line = qty * price;

                          return (
                            <div key={`sale-${i}`} className="text-xs">
                              {detail?.productName ||
                                detail?.shortName ||
                                "Product"}
                              {" - "}
                              {qty.toLocaleString()}
                              {" × "}
                              {price.toLocaleString()}
                              {" = "}
                              {line.toLocaleString()}
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-xs">—</span>
                      )}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item?.voucherNo}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item?.voucherType}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item?.voucherDate}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {debit.toLocaleString()}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {credit.toLocaleString()}
                    </td>

                    <td className="border border-gray-300 p-2 text-center font-bold">
                      {runningBalance.toLocaleString()}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item?.note}
                    </td>
                  </tr>,
                );
              });

              /*
              |--------------------------------------------------------------------------
              | Pending Total
              |--------------------------------------------------------------------------
              */
              rows.push(
                <tr key="pending-total" className="font-bold">
                  <td
                    colSpan="7"
                    className="border border-gray-300 p-2 text-right"
                  >
                    Total
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    {totalDebit.toLocaleString()}
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    {totalCredit.toLocaleString()}
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    {runningBalance.toLocaleString()}
                  </td>

                  <td className="border border-gray-300 p-2"></td>
                </tr>,
              );

              return rows;
            })()}
          </tbody>
        </table>
      </div>
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Summary Calculation
  |--------------------------------------------------------------------------
  */

  const hasApproved = (ledgerData?.reportData?.length || 0) > 0;

  const hasPending = (ledgerData?.pendingReportData?.length || 0) > 0;

  const pendingSummary = calcTotals(ledgerData?.pendingReportData || [], 0);

  const approvedEndBalance = (() => {
    let balance = Number(ledgerData?.previousBalance || 0);

    (ledgerData?.reportData || []).forEach((item) => {
      balance += Number(item?.debit || 0) - Number(item?.credit || 0);
    });

    return balance;
  })();

  const finalBalance = approvedEndBalance + pendingSummary.net;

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
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/fz-del-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <br />
      <h4 className="print-black">Fertilizer Dealer Ledger</h4>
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
                    className={`font-bold text-black${
                      isDarkMode
                        ? "text-black bg-gray-700"
                        : "text-black bg-blue-100"
                    }`}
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
      {/* ====================================================== */}
      {/* Pending Sale / Payment */}
      {/* ====================================================== */}

      {hasPending ? (
        renderPendingLedgerTable(ledgerData?.pendingReportData || [])
      ) : (
        <p className="mt-4 text-center">No pending data available.</p>
      )}

      {/* ====================================================== */}
      {/* Balance Summary */}
      {/* ====================================================== */}

      {(hasApproved || hasPending) && (
        <div className="mt-4 border border-gray-300 p-3">
          <table className="w-full border-collapse">
            <tbody>
              <tr>
                <td className="border border-gray-300 p-2 font-bold">
                  Approved End Balance
                </td>

                <td className="border border-gray-300 p-2 text-right font-bold">
                  {approvedEndBalance.toLocaleString()}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 p-2 font-bold">
                  Pending Net (Debit - Credit)
                </td>

                <td className="border border-gray-300 p-2 text-right font-bold">
                  {pendingSummary.net.toLocaleString()}
                </td>
              </tr>

              <tr>
                <td className="border border-gray-300 p-2 text-base font-bold">
                  Final Balance
                </td>

                <td className="border border-gray-300 p-2 text-right text-base font-bold">
                  {finalBalance.toLocaleString()}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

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

export default PrintFzDealerLedger;
