// src/pages/_print/PrintChicksDealerLedger.jsx

import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";

import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";

import DealerLedgerService from "@/services/DealerLedgerService";

const TYPE_LABELS = {
  chicks: "Chicks",
  feed: "Feed",
  all: "Feed & Chicks",
};

//  helper totals calculator
const calcTotals = (rows, startingBalance = 0) => {
  let totalDebit = 0;
  let totalCredit = 0;
  let endBalance = Number(startingBalance || 0);

  (rows || []).forEach((r) => {
    const d = Number(r?.debit || 0);
    const c = Number(r?.credit || 0);
    totalDebit += d;
    totalCredit += c;
    endBalance += d - c;
  });

  return {
    totalDebit,
    totalCredit,
    endBalance,
    net: totalDebit - totalCredit, // debit - credit
  };
};

const PrintChicksDealerLedger = () => {
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [ledgerData, setLedgerData] = useState({
    dealer: null,
    closingBalance: 0,
    previousBalance: 0,
    previousBalances: { feed: 0, chicks: 0, total: 0 },
    reportData: [],
    pendingReportData: [],
  });

  const type = (searchParams.get("type") || "chicks").toLowerCase();
  const selectedHeadId = searchParams.get("selectedHeadId") || "";
  const fromDate = searchParams.get("fromDate") || "";
  const toDate = searchParams.get("toDate") || "";

  const fromDateLabel = fromDate ? dayjs(fromDate).format("DD MMM, YYYY") : "";
  const toDateLabel = toDate ? dayjs(toDate).format("DD MMM, YYYY") : "";

  // number format
  const nf = (n) => Number(n || 0).toLocaleString();

  const isPaymentReceive = (it) =>
    /^PRI/i.test(String(it?.voucherNo || "")) ||
    /paymentrecei?ve/i.test(String(it?.voucherType || ""));

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const payload = {
          chartOfHeadId: selectedHeadId || null,
          fromDate,
          toDate,
          type,
        };

        const data = await new DealerLedgerService().chicksDealerLedgerReport(
          payload,
        );

        setLedgerData({
          dealer: data?.dealer || null,
          closingBalance: Number(data?.closingBalance || 0),
          previousBalance: Number(data?.previousBalance || 0),
          previousBalances: {
            feed: Number(data?.previousBalances?.feed || 0),
            chicks: Number(data?.previousBalances?.chicks || 0),
            total: Number(data?.previousBalances?.total || 0),
          },
          reportData: Array.isArray(data?.reportData) ? data.reportData : [],
          pendingReportData: Array.isArray(data?.pendingReportData)
            ? data.pendingReportData
            : [],
        });
      } catch (err) {
        console.log("Error fetching print ledger data:", err);
      }
      setLoading(false);
    };

    fetchData();
  }, [selectedHeadId, fromDate, toDate, type]);

  // =========================
  //  Final Balance Calculation (same as Index)
  // =========================
  const approvedBF =
    type === "all"
      ? Number(ledgerData?.previousBalances?.total || 0)
      : Number(ledgerData?.previousBalance || 0);

  const approvedSum = useMemo(
    () => calcTotals(ledgerData?.reportData || [], approvedBF),
    [ledgerData?.reportData, approvedBF],
  );

  const pendingSum = useMemo(
    () => calcTotals(ledgerData?.pendingReportData || [], 0),
    [ledgerData?.pendingReportData],
  );

  // Final = ApprovedEnd - PendingNet
  // const finalBalance = approvedSum.endBalance - pendingSum.net;

  //  Final = ApprovedEnd + PendingNet
  const finalBalance = approvedSum.endBalance + pendingSum.net;

  const prevFeed = Number(ledgerData?.previousBalances?.feed || 0);
  const prevChicks = Number(ledgerData?.previousBalances?.chicks || 0);
  const prevTotal = Number(ledgerData?.previousBalances?.total || 0);

  //  reusable table renderer (Approved / Pending same columns)
  const renderLedgerTable = (rowsData, opts = {}) => {
    const title = opts?.title || "";
    const showBF = opts?.showBF ?? true;
    const startingBalance = Number(opts?.startingBalance || 0);

    if (!Array.isArray(rowsData) || rowsData.length === 0) return null;

    return (
      <div className="mt-4">
        {title ? (
          <div className="mb-2 text-center text-sm font-semibold">{title}</div>
        ) : null}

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
              let runningBalance = startingBalance;
              let totalDebit = 0;
              let totalCredit = 0;
              const out = [];

              if (showBF) {
                out.push(
                  <tr key={`${title}-bf`}>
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
                    <td className="border border-gray-300 p-2 text-center">
                      {nf(runningBalance)}
                    </td>
                    <td className="border border-gray-300 p-2" />
                  </tr>,
                );
              }

              rowsData.forEach((item, index) => {
                const debit = Number(item?.debit || 0);
                const credit = Number(item?.credit || 0);

                runningBalance += debit - credit;
                totalDebit += debit;
                totalCredit += credit;

                out.push(
                  <tr key={`${item?.id}-${index}-${title}`}>
                    <td className="border border-gray-300 p-2 text-center">
                      {index + 1}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {item?.chartOfHeadId}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {item?.nameEn}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      <span className="font-bold">{item?.name}</span>
                      <br />

                      {isPaymentReceive(item) ? (
                        item?.paymentLines?.length ? (
                          item.paymentLines.map((p, i) => (
                            <div key={i} className="text-sm">
                              {p.shortName || p.bankName || "—"} —{" "}
                              {nf(p.amount)}
                            </div>
                          ))
                        ) : (
                          <span className="text-sm">—</span>
                        )
                      ) : item?.returnDetails?.length ? (
                        item.returnDetails.map((d, i) => {
                          const qty = Number(d?.displayQty || 0);
                          const price = Number(d?.salePrice || 0);
                          const line = qty * price;
                          const pname =
                            d?.productName || d?.shortName || "Product";
                          return (
                            <div key={`ret-${i}`} className="text-sm">
                              {pname} - {qty} × {price} = {nf(line)}
                            </div>
                          );
                        })
                      ) : item?.salesOrderDetails?.length ? (
                        item.salesOrderDetails.map((d, i) => {
                          const qty = Number(d?.displayQty || 0);
                          const price = Number(d?.salePrice || 0);
                          const line = qty * price;
                          const pname =
                            d?.productName || d?.shortName || "Product";
                          return (
                            <div key={`so-${i}`} className="text-sm">
                              {pname} - {qty} × {price} = {nf(line)}
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-sm">—</span>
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
                      {nf(debit)}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {nf(credit)}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {nf(runningBalance)}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {item?.note}
                    </td>
                  </tr>,
                );
              });

              out.push(
                <tr key={`${title}-total`} className="font-semibold">
                  <td
                    colSpan="7"
                    className="border border-gray-300 p-2 text-right"
                  >
                    Total
                  </td>
                  <td className="border border-gray-300 p-2 text-center">
                    {nf(totalDebit)}
                  </td>
                  <td className="border border-gray-300 p-2 text-center">
                    {nf(totalCredit)}
                  </td>
                  <td className="border border-gray-300 p-2 text-center">
                    {nf(runningBalance)}
                  </td>
                  <td className="border border-gray-300 p-2" />
                </tr>,
              );

              return out;
            })()}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="print-black">
      {/*  Print CSS */}
      <style>
        {`
        @media print {
          body { color: black !important; background: white !important; }
          .print-black { color: black !important; }
          table, th, td { color: black !important; border-color: black !important; }
          .no-print { display: none !important; }
        }
      `}
      </style>

      <LetterHead />

      {/* Controls */}
      <div className="no-print flex gap-3">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/ch-del-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      {/* Title */}
      <div className="mb-2 mt-3">
        <h5 className="text-center">Chicks Dealer Ledger</h5>
        <div className="mt-1 text-sm">
          <span className="mr-3">
            <b>Type:</b> {TYPE_LABELS[type] || "Chicks"}
          </span>
          {fromDateLabel && toDateLabel ? (
            <span>
              <b>Period:</b> {fromDateLabel} — {toDateLabel}
            </span>
          ) : null}
        </div>
      </div>
      {/*  Due Limit + Closing Balance */}
      <div className="border-black my-2 flex flex-wrap items-center gap-4 py-2 text-sm font-semibold">
        <div>
          Due Limit:{" "}
          <span className="font-bold">
            {nf(ledgerData?.dealer?.dueLimit || 0)}
          </span>
        </div>
        <div className="bg-black h-4 w-px" />
        <div>
          Closing Balance:{" "}
          <span className="font-bold">
            {nf(ledgerData?.closingBalance || 0)}
          </span>
        </div>
      </div>
      {/* type=all badges */}
      {type === "all" && (
        <div className="my-2 flex flex-wrap items-center gap-3">
          <span className="border-black inline-flex items-center rounded-md border px-3 py-1 text-sm font-semibold">
            Previous Balance (Feed): {nf(prevFeed)}
          </span>
          <span className="border-black inline-flex items-center rounded-md border px-3 py-1 text-sm font-semibold">
            Previous Balance (Chicks): {nf(prevChicks)}
          </span>
          <span className="border-black inline-flex items-center rounded-md border px-3 py-1 text-sm font-semibold">
            Starting Balance (Total): {nf(prevTotal)}
          </span>
        </div>
      )}

      <h6 className="mb-2">
        Previous Balance:{" "}
        {nf(
          type === "all" ? prevTotal : Number(ledgerData?.previousBalance || 0),
        )}
      </h6>

      {loading ? <p>Loading...</p> : null}

      {/*  Approved Table */}
      {renderLedgerTable(ledgerData?.reportData || [], {
        title: "",
        showBF: true,
        startingBalance: approvedBF,
      }) || <p>No approved data available.</p>}

      {/*  Pending Table */}
      {renderLedgerTable(ledgerData?.pendingReportData || [], {
        title: "Pending Sale / Payment",
        showBF: true,
        startingBalance: 0,
      }) || <p className="mt-3">No pending data available.</p>}

      {/*  Final Summary */}
      {(ledgerData?.reportData?.length > 0 ||
        ledgerData?.pendingReportData?.length > 0) && (
        <div className="border-black mt-4 rounded border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div>
              <b>Approved End Balance:</b> {nf(approvedSum.endBalance)}
            </div>
            <div>
              <b>Pending Net (Debit - Credit):</b> {nf(pendingSum.net)}
            </div>
            <div className="text-base">
              {/* <b>Final Balance (Approved - Pending):</b> {nf(finalBalance)} */}
              <b>Final Balance:</b> {nf(finalBalance)}
            </div>
          </div>
        </div>
      )}

      {/* Signature */}
      <div className="mt-8 grid grid-cols-3 gap-6">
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

export default PrintChicksDealerLedger;
