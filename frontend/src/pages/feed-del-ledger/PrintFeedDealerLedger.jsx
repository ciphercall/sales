import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import DealerLedgerService from "@/services/DealerLedgerService";
import DealerCommissionSummary from "./components/DealerCommissionSummary";
import DealerProductBagSummary from "./components/DealerProductBagSummary";
import { paymentModeMapping } from "@/util/data";
const TYPE_LABELS = {
  feed: "Feed",
  chicks: "Chicks",
  all: "Feed & Chicks",
};

// helper totals calculator pending calculation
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
    net: totalDebit - totalCredit,
  };
};

const PrintFeedDealerLedger = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);

  const [ledgerData, setLedgerData] = useState({
    dealer: null,
    previousBalance: 0,
    reportClosingBalance: 0,
    reportData: [],
    commissionSummary: [],
    pendingReportData: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const chartOfHeadId = searchParams.get("selectedHeadId");
        const fromDate = searchParams.get("fromDate");
        const toDate = searchParams.get("toDate");
        const type = (searchParams.get("type") || "feed").toLowerCase();

        const payload = {
          chartOfHeadId: chartOfHeadId || null,
          fromDate: fromDate,
          toDate: toDate,
          type,
        };

        const data = await new DealerLedgerService().feedDealerLedgerReport(
          payload,
        );

        // commission summary (feed only)
        // let commissionSummary = [];
        // const dealerId = data?.reportData?.[0]?.partyId;

        // if (type === "feed" && dealerId) {
        //   commissionSummary =
        //     await new DealerLedgerService().getDealerCommissionSummary(
        //       dealerId,
        //     );
        // }

        // commission summary (feed, feed & chicks only)
        let commissionSummary = [];
        const dealerId = data?.dealer?.id || data?.reportData?.[0]?.partyId;
        const normalizedType = (type || "feed").toLowerCase();

        if (
          (normalizedType === "feed" || normalizedType === "all") &&
          dealerId
        ) {
          commissionSummary =
            await new DealerLedgerService().getDealerCommissionSummary(
              dealerId,
            );
        }

        setLedgerData({
          dealer: data?.dealer || null,
          previousBalance: data?.previousBalance || 0,
          reportClosingBalance: data?.reportClosingBalance || 0,
          reportData: data?.reportData || [],
          commissionSummary,
          pendingReportData: Array.isArray(data?.pendingReportData)
            ? data.pendingReportData
            : [],
        });
      } catch (err) {
        console.log("Error fetching data:", err);
      }
      setLoading(false);
    };

    fetchData();
  }, [searchParams]);

  //  Total MT / YT for header
  const targetTotals = useMemo(() => {
    return (ledgerData?.commissionSummary || []).reduce(
      (acc, row) => {
        acc.mt += Number(row?.monthlyTargetQuantity || 0);
        acc.yt += Number(row?.yearlyTargetQuantity || 0);
        return acc;
      },
      { mt: 0, yt: 0 },
    );
  }, [ledgerData?.commissionSummary]);

  //
  // SalesOrder only: product-wise bag summary (print এর জন্য)
  const productBagSummary = useMemo(() => {
    const rows = ledgerData?.reportData || [];
    const map = {};

    const toNum = (v) => {
      if (v === null || v === undefined || v === "") return 0;
      if (typeof v === "string") return Number(v.replace(/,/g, "")) || 0;
      return Number(v) || 0;
    };

    rows.forEach((item) => {
      // only SalesOrder
      const voucherTypeNormalized = String(item?.voucherType || "")
        .replace(/\s+/g, "")
        .toLowerCase();

      if (voucherTypeNormalized !== "salesorder") return;

      const details = Array.isArray(item?.salesOrderDetails)
        ? item.salesOrderDetails
        : [];

      if (!details.length) return;

      details.forEach((detail) => {
        const name =
          detail?.shortName ||
          detail?.productShortName ||
          detail?.productName ||
          "Unknown Product";

        const qty = toNum(
          detail?.displayQty ??
            detail?.bagQty ??
            detail?.qty ??
            detail?.quantity ??
            0,
        );

        if (!map[name]) {
          map[name] = {
            shortName: name,
            totalBag: 0,
          };
        }

        map[name].totalBag += qty;
      });
    });

    return Object.values(map)
      .filter((x) => Number(x.totalBag) !== 0)
      .sort((a, b) => Number(b.totalBag) - Number(a.totalBag));
  }, [ledgerData?.reportData]);

  const totalSaleBag = useMemo(() => {
    return (productBagSummary || []).reduce(
      (acc, row) => acc + Number(row.totalBag || 0),
      0,
    );
  }, [productBagSummary]);

  // =========================================================
  // Pending Sale / Payment Print Table
  // =========================================================

  const renderPendingPrintTable = (rowsData = []) => {
    if (!Array.isArray(rowsData) || rowsData.length === 0) {
      return null;
    }

    let runningBalance = 0;
    let totalDebit = 0;
    let totalCredit = 0;

    return (
      <table className="border-black mt-2 w-full table-auto border-collapse border text-sm">
        <thead>
          <tr>
            <th className="border-black border p-1">SN</th>
            <th className="border-black border p-1">ID</th>
            <th className="border-black border p-1">Company</th>
            <th className="border-black border p-1">D/B Name</th>
            <th className="border-black border p-1">Voucher No</th>
            <th className="border-black border p-1">Voucher Type</th>
            <th className="border-black border p-1">Voucher Date</th>
            <th className="border-black border p-1">Debit</th>
            <th className="border-black border p-1">Credit</th>
            <th className="border-black border p-1">Balance</th>
            <th className="border-black border p-1">Note</th>
          </tr>
        </thead>

        <tbody>
          {/* BF */}
          <tr>
            <td colSpan={7} className="border-black border p-1 text-center">
              BF
            </td>

            <td className="border-black border p-1 text-center">0</td>

            <td className="border-black border p-1 text-center">0</td>

            <td className="border-black border p-1 text-center">0</td>

            <td className="border-black border p-1"></td>
          </tr>

          {rowsData.map((item, index) => {
            const debit = Number(item?.debit || 0);
            const credit = Number(item?.credit || 0);

            runningBalance += debit - credit;
            totalDebit += debit;
            totalCredit += credit;

            const voucherType = String(item?.voucherType || "")
              .replace(/\s+/g, "")
              .toLowerCase();

            const isPaymentReceive =
              voucherType === "paymentreceive" ||
              /^PRI/i.test(String(item?.voucherNo || ""));

            return (
              <tr key={`pending-print-${item?.id}-${index}`}>
                {/* SN */}
                <td className="border-black border p-1 text-center">
                  {index + 1}
                </td>

                {/* ID */}
                <td className="border-black border p-1 text-center">
                  {item?.chartOfHeadId}
                </td>

                {/* Company */}
                <td className="border-black border p-1 text-center">
                  {item?.nameEn}
                </td>

                {/* D/B Name */}
                <td className="border-black w-[230px] border p-1 text-center align-top">
                  <div className="text-[12px] font-bold leading-4">
                    {item?.name}
                  </div>

                  {/* Payment Receive */}
                  {isPaymentReceive ? (
                    item?.paymentLines?.length > 0 ? (
                      <div className="mt-1">
                        {item.paymentLines.map((p, i) => (
                          <div
                            key={`pending-pr-${i}`}
                            className="text-[11px] leading-4"
                          >
                            {p?.shortName || p?.bankName || "—"}
                            {" — "}
                            {Number(p?.amount || 0).toLocaleString()}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px]">—</div>
                    )
                  ) : item?.salesOrderDetails?.length > 0 ? (
                    /* Pending Sale Product */
                    <div className="mt-1">
                      {item.salesOrderDetails.map((detail, i) => {
                        const qty = Number(detail?.displayQty ?? 0);

                        const price = Number(detail?.salePrice ?? 0);

                        const line = qty * price;

                        return (
                          <div
                            key={`pending-sale-${i}`}
                            className="text-[11px] leading-4"
                          >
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
                      })}
                    </div>
                  ) : (
                    <div className="text-[11px]">—</div>
                  )}
                </td>

                {/* Voucher No */}
                <td className="border-black border p-1 text-center">
                  {item?.voucherNo}
                </td>

                {/* Voucher Type */}
                <td className="border-black border p-1 text-center">
                  {item?.voucherType}
                </td>

                {/* Date */}
                <td className="border-black border p-1 text-center font-bold">
                  {item?.voucherDate}
                </td>

                {/* Debit */}
                <td className="border-black border p-1 text-center font-bold">
                  {debit.toLocaleString()}
                </td>

                {/* Credit */}
                <td className="border-black border p-1 text-center font-bold">
                  {credit.toLocaleString()}
                </td>

                {/* Balance */}
                <td className="border-black border p-1 text-center font-bold">
                  {runningBalance.toLocaleString()}
                </td>

                {/* Note */}
                <td className="border-black border p-1 text-center">
                  {item?.note}
                </td>
              </tr>
            );
          })}

          {/* Total */}
          <tr className="font-bold">
            <td colSpan={7} className="border-black border p-1 text-right">
              Total
            </td>

            <td className="border-black border p-1 text-center">
              {totalDebit.toLocaleString()}
            </td>

            <td className="border-black border p-1 text-center">
              {totalCredit.toLocaleString()}
            </td>

            <td className="border-black border p-1 text-center">
              {runningBalance.toLocaleString()}
            </td>

            <td className="border-black border p-1"></td>
          </tr>
        </tbody>
      </table>
    );
  };

  //  running + commission running
  const computed = useMemo(() => {
    const reportData = ledgerData?.reportData || [];
    if (reportData.length === 0) return { rows: [], summary: null };

    let runningBalance = Number(ledgerData.previousBalance) || 0;
    let totalDebit = 0;
    let totalCredit = 0;

    // commission running + totals
    let comRunningBalance = 0;
    let totalComDr = 0;
    let totalComCr = 0;

    const rows = [];

    //  BF Row
    rows.push(
      <tr key="bf-initial">
        <td className="border-black border p-1 text-center" colSpan={7}>
          BF
        </td>

        <td className="border-black whitespace-nowrap border p-1 text-center">
          0
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center">
          0
        </td>

        <td className="border-black whitespace-nowrap border p-1 text-center">
          {runningBalance.toLocaleString()}
        </td>

        <td className="border-black border p-1"></td>

        <td className="border-black whitespace-nowrap border p-1 text-center">
          0
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center">
          0
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center">
          {comRunningBalance.toLocaleString()}
        </td>
      </tr>,
    );

    //  Transactions
    reportData.forEach((item, index) => {
      const debit = Number(item.debit) || 0;
      const credit = Number(item.credit) || 0;

      const isComDrEntry =
        item.voucherType === "FeedSaleCommissionReturnAdjust";
      const isComCrEntry = item.voucherType === "FeedSaleCommission";
      const isCommission = isComDrEntry || isComCrEntry;

      // main columns default
      let showDebit = debit;
      let showCredit = credit;

      // commission columns default
      let comDr = 0;
      let comCr = 0;

      //  move values into commission columns
      if (isComDrEntry) {
        comDr = debit;
        showDebit = 0;
      }
      if (isComCrEntry) {
        comCr = credit;
        showCredit = 0;
      }

      //  main balance only changes for non-commission rows
      if (!isCommission) {
        runningBalance += showDebit - showCredit;
      }

      //  Com Balance running
      comRunningBalance += comDr - comCr;

      // totals
      totalDebit += showDebit;
      totalCredit += showCredit;
      totalComDr += comDr;
      totalComCr += comCr;

      rows.push(
        <tr key={item.id ?? `${item.voucherNo}-${index}`}>
          <td className="border-black whitespace-nowrap border p-1 text-center">
            {index + 1}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center">
            {item.chartOfHeadId}
          </td>

          {/* <td className="border-black whitespace-nowrap border p-1 text-center">
            {item.nameEn}
          </td> */}

          <td className="border-black border p-1 text-center align-middle">
            <div className="font-medium">{item?.nameEn || "—"}</div>

            {item?.sectorName ? (
              <div className="print:text-black mt-1 text-[10px] font-semibold text-cyan-600">
                {item.sectorName}
              </div>
            ) : null}
          </td>
          {/*  D/B Name */}
          {/* <td className="border-black w-[230px] border p-1 text-center align-top">
            <div className="text-[12px] font-bold leading-4">{item.name}</div>

            {item.salesOrderDetails && item.salesOrderDetails.length > 0 ? (
              <div className="mt-1 space-y-0.5">
                {item.salesOrderDetails.map((detail, idx) => {
                  const qty = Number(detail.displayQty ?? 0);
                  const price = Number(detail.salePrice ?? 0);
                  const line = (qty * price).toLocaleString();
                  return (
                    <div key={idx} className="text-[11px] leading-4 opacity-90">
                      {detail.productName} - {qty} × {price} = {line}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] opacity-70">null</div>
            )}
        </td> */}

          {/* D/B Name */}
          <td className="border-black w-[230px] border p-1 text-center align-top">
            <div className="text-[12px] font-bold leading-4">
              {item?.name || "—"}
            </div>

            {String(item?.voucherType || "")
              .replace(/\s+/g, "")
              .toLowerCase() === "paymentreceive" && item?.paymentDetails ? (
              <div className="mt-1 space-y-0.5 text-[10px] leading-4">
                <div className="print:text-black font-semibold text-cyan-600">
                  {item.paymentDetails.bankShortName ||
                    item.paymentDetails.bankName ||
                    "—"}
                </div>

                {item.paymentDetails.paymentMode != null &&
                  item.paymentDetails.paymentMode !== "" && (
                    <div>
                      P Mode:{" "}
                      {paymentModeMapping[item.paymentDetails.paymentMode] ||
                        "Unknown"}
                    </div>
                  )}

                {item.paymentDetails.transactionId &&
                  String(item.paymentDetails.transactionId) !== "0" && (
                    <div>Trx: {item.paymentDetails.transactionId}</div>
                  )}

                <div className="print:text-black font-bold text-emerald-600">
                  Amount: ৳
                  {Number(item.paymentDetails.amount || 0).toLocaleString(
                    "en-BD",
                    {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    },
                  )}
                </div>
              </div>
            ) : item?.salesOrderDetails && item.salesOrderDetails.length > 0 ? (
              <div className="mt-1 space-y-0.5">
                {item.salesOrderDetails.map((detail, idx) => {
                  const qty = Number(detail.displayQty ?? 0);
                  const price = Number(detail.salePrice ?? 0);
                  const line = (qty * price).toLocaleString();

                  return (
                    <div key={idx} className="text-[11px] leading-4 opacity-90">
                      {detail.productName} - {qty} × {price} = {line}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] opacity-70">null</div>
            )}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center">
            {item.voucherNo}
          </td>

          {/*  Voucher Type  */}
          <td className="border-black w-[90px] border p-1 text-center">
            <div className="mx-auto max-w-[75px] whitespace-normal break-words text-sm leading-4">
              {item.voucherType}
            </div>
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {item.voucherDate}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {Number(showDebit).toLocaleString()}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {Number(showCredit).toLocaleString()}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {isCommission ? "0" : Number(runningBalance).toLocaleString()}
          </td>

          {/*  Note  */}
          <td className="border-black w-[110px] border p-1 text-center">
            {/* <div className="mx-auto max-w-[95px] whitespace-normal break-words text-[10px] leading-4"> */}
            <div className="mx-auto max-w-[95px] whitespace-normal break-words text-sm leading-4">
              {item.note}
            </div>
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {Number(comDr).toLocaleString()}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {Number(comCr).toLocaleString()}
          </td>

          <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
            {Number(comRunningBalance).toLocaleString()}
          </td>
        </tr>,
      );
    });

    //  Single Total row
    rows.push(
      <tr key="total" className="font-bold">
        <td colSpan={7} className="border-black border p-1 text-right">
          Total
        </td>

        <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
          {Number(totalDebit).toLocaleString()}
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
          {Number(totalCredit).toLocaleString()}
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
          {Number(runningBalance).toLocaleString()}
        </td>

        {/* Note  */}
        <td className="border-black border p-1 text-right">Total Com</td>

        <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
          {Number(totalComDr).toLocaleString()}
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
          {Number(totalComCr).toLocaleString()}
        </td>
        <td className="border-black whitespace-nowrap border p-1 text-center font-bold">
          {Number(comRunningBalance).toLocaleString()}
        </td>
      </tr>,
    );

    const netBalance = Number(runningBalance) + Number(comRunningBalance);
    const sign = comRunningBalance >= 0 ? "+" : "-";
    const absCom = Math.abs(Number(comRunningBalance));

    return {
      rows,
      summary: {
        runningBalance,
        comRunningBalance,
        totalComDr,
        totalComCr,
        netBalance,
        sign,
        absCom,
      },
    };
  }, [ledgerData.reportData, ledgerData.previousBalance]);

  const type = (searchParams.get("type") || "feed").toLowerCase();

  // =========================================================
  // Pending / Final Balance
  // =========================================================
  const hasPending = (ledgerData?.pendingReportData?.length || 0) > 0;

  const pendingSummary = calcTotals(ledgerData?.pendingReportData || [], 0);

  const approvedEndBalance = computed?.summary
    ? Number(computed.summary.runningBalance || 0)
    : Number(ledgerData?.previousBalance || 0);

  const finalBalance = approvedEndBalance + pendingSummary.net;

  return (
    <div className="print-black">
      {/*  Print CSS: landscape + small font  */}
      <style>{`
        @media print {
          @page { size: landscape; margin: 10mm; }
          body { color: black !important; background: white !important; }
          .print-black { color: black !important; }
          table, th, td { color: black !important; border-color: black !important; }

          .ledger-top-summary{
          display: flex !important;
          flex-wrap: nowrap !important;
          gap: 12px !important;
          align-items: center !important;
        }
        .ledger-top-summary .summary-item{
          white-space: nowrap !important;
        }
        }
      `}</style>

      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => window.print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/f-del-ledgers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <br />

      {/* Header */}
      {/* Title / Date */}
      <div className="text-center">
        <div className="text-base font-semibold">
          {TYPE_LABELS[type] || "Feed"} Dealer Ledger
        </div>
        <div className="mt-1 text-xs">
          {dayjs(searchParams.get("fromDate")).format("MMMM DD, YYYY")} –{" "}
          {dayjs(searchParams.get("toDate")).format("MMMM DD, YYYY")}
        </div>
      </div>
      <div className="my-2 grid grid-cols-12 items-center gap-2">
        {/* Left summary  */}
        <div className="col-span-8 text-left text-sm font-semibold">
          <div className="ledger-top-summary flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="summary-item whitespace-nowrap">
              Due Limit:{" "}
              <span className="font-bold">
                {Number(ledgerData?.dealer?.dueLimit || 0).toLocaleString()}
              </span>
            </div>

            <div className="bg-black/50 hidden h-3 w-px sm:block" />

            <div className="summary-item whitespace-nowrap">
              Closing Balance:{" "}
              <span className="font-bold">
                {Number(ledgerData?.reportClosingBalance || 0).toLocaleString()}
              </span>
            </div>

            <div className="bg-black/50 hidden h-3 w-px sm:block" />

            <div className="summary-item whitespace-nowrap">
              Total Bag:{" "}
              <span className="font-bold">
                {Number(totalSaleBag || 0).toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>

            <div className="bg-black/50 hidden h-3 w-px sm:block" />

            <div className="summary-item whitespace-nowrap">
              Total MT:{" "}
              <span className="font-bold">
                {Number(targetTotals?.mt || 0).toLocaleString()}
              </span>
            </div>

            <div className="bg-black/50 hidden h-3 w-px sm:block" />

            <div className="summary-item whitespace-nowrap">
              Total YT:{" "}
              <span className="font-bold">
                {Number(targetTotals?.yt || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Commission Summary */}
      <DealerCommissionSummary data={ledgerData.commissionSummary} />

      <DealerProductBagSummary data={productBagSummary} />

      <div className="mb-1 mt-2 text-base font-semibold">
        Previous Balance:{" "}
        <span className="font-bold">
          {Number(ledgerData?.previousBalance || 0).toLocaleString()}
        </span>
      </div>

      <div className="mt-2">
        {loading ? (
          <p>Loading...</p>
        ) : ledgerData?.reportData?.length > 0 ? (
          <>
            <table className="border-black w-full min-w-[1200px] table-auto border-collapse border text-sm">
              <thead>
                <tr>
                  <th className="border-black whitespace-nowrap border p-1">
                    SN
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    ID
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Company
                  </th>
                  <th className="border-black w-[230px] whitespace-nowrap border p-1">
                    D/B Name
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Voucher No
                  </th>
                  <th className="border-black w-[90px] whitespace-nowrap border p-1">
                    Voucher Type
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Voucher Date
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Debit
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Credit
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Balance
                  </th>
                  <th className="border-black w-[110px] whitespace-nowrap border p-1">
                    Note
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Com DR
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Com CR
                  </th>
                  <th className="border-black whitespace-nowrap border p-1">
                    Com Balance
                  </th>
                </tr>
              </thead>

              <tbody>{computed.rows}</tbody>
            </table>

            {/*  Net Balance  */}
            {computed.summary && (
              <div className="mt-2 text-sm">
                <span className="font-semibold">Net Balance:</span>{" "}
                <span className="font-bold">
                  {Number(computed.summary.netBalance).toLocaleString()}
                </span>
                <span className="ml-2 opacity-80">
                  ({Number(computed.summary.runningBalance).toLocaleString()}{" "}
                  {computed.summary.sign}{" "}
                  {Number(computed.summary.absCom).toLocaleString()})
                </span>
              </div>
            )}
          </>
        ) : (
          <p>No data available.</p>
        )}
      </div>
      {/* ====================================================== */}
      {/* Pending Sale / Payment */}
      {/* ====================================================== */}

      {hasPending && (
        <div className="mt-5">
          <div className="mb-1 text-center text-base font-bold">
            Pending Sale / Payment
          </div>

          {renderPendingPrintTable(ledgerData?.pendingReportData || [])}

          {/* Final Balance Summary */}
          <div className="border-black mt-2 grid grid-cols-3 border text-sm font-semibold">
            <div className="border-black border-r p-2">
              Approved End Balance:{" "}
              <span className="font-bold">
                {approvedEndBalance.toLocaleString()}
              </span>
            </div>

            <div className="border-black border-r p-2 text-center">
              Pending Net (Debit - Credit):{" "}
              <span className="font-bold">
                {pendingSummary.net.toLocaleString()}
              </span>
            </div>

            <div className="p-2 text-right">
              Final Balance:{" "}
              <span className="font-bold">{finalBalance.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Signature */}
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

export default PrintFeedDealerLedger;
