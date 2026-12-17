import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import DealerLedgerService from "@/services/DealerLedgerService";

const COMPANY_LABELS = {
  3: "Demo Trading Ltd.",
  7: "Fair Farms",
};

const PrintLbDealerLedger = () => {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);

  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    closingBalance: 0,
    reportData: [],
    pendingReportData: [],
    dealer: null,
    companyIds: [],
  });

  const selectedHeadId = searchParams.get("selectedHeadId");
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");
  const companyIdParam = searchParams.get("companyId");
  const categoryIdParam = searchParams.get("categoryId");

  const companyLabel =
    companyIdParam && COMPANY_LABELS[companyIdParam]
      ? COMPANY_LABELS[companyIdParam]
      : "All";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      try {
        const payload = {
          chartOfHeadId: selectedHeadId || null,
          fromDate,
          toDate,

          // companyId empty হলে backend all [3,7] ধরবে
          companyId: companyIdParam ? Number(companyIdParam) : null,
          categoryId: categoryIdParam ? Number(categoryIdParam) : null,
        };

        const data = await new DealerLedgerService().lbDealerLedgerReport(
          payload,
        );

        setLedgerData({
          previousBalance: data?.previousBalance || 0,
          closingBalance: data?.closingBalance || 0,
          reportData: data?.reportData || [],
          pendingReportData: data?.pendingReportData || [],
          dealer: data?.dealer || null,
          companyIds: data?.companyIds || [],
        });
      } catch (err) {
        console.log("Error fetching live bird ledger print data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedHeadId, fromDate, toDate, companyIdParam, categoryIdParam]);

  const formatNumber = (value) => {
    return Number(value || 0).toLocaleString();
  };

  const renderSalesDetails = (item) => {
    if (!item?.salesOrderDetails || item.salesOrderDetails.length === 0) {
      return <span className="text-sm">null</span>;
    }

    return item.salesOrderDetails.map((detail, idx) => {
      const qty = Number(detail.displayQty ?? detail.qty ?? 0);
      const pcsQty = Number(detail.pcsQty ?? 0);
      const price = Number(detail.salePrice ?? 0);
      const line = qty * price;

      return (
        <div key={idx} className="text-sm leading-5">
          {detail.productName} - {qty} KG
          {pcsQty ? ` (${pcsQty.toLocaleString()} PCS)` : ""} × {price} ={" "}
          {line.toLocaleString()}
        </div>
      );
    });
  };

  const dealerLedgerTitle = useMemo(() => {
    const types = new Set();

    (ledgerData?.reportData || []).forEach((item) => {
      const voucherNo = String(item?.voucherNo || "");
      const voucherType = String(item?.voucherType || "");
      const note = String(item?.note || "");
      const dealerName = String(item?.name || ledgerData?.dealer?.name || "");

      const detailsText = (item?.salesOrderDetails || [])
        .map((detail) => detail?.productName || "")
        .join(" ");

      // Live Bird detect
      if (
        voucherNo.startsWith("LFO") ||
        /live\s*bird/i.test(voucherType) ||
        /live\s*bird/i.test(note) ||
        /\[LB\]/i.test(note) ||
        /live\s*bird/i.test(dealerName) ||
        /live\s*bird/i.test(detailsText)
      ) {
        types.add("live");
      }

      // Cull Bird detect
      if (
        voucherNo.startsWith("CLO") ||
        /cull\s*bird/i.test(voucherType) ||
        /cull\s*bird/i.test(note) ||
        /cull\s*bird/i.test(dealerName) ||
        /cull\s*bird/i.test(detailsText)
      ) {
        types.add("cull");
      }
    });

    // যদি reportData empty থাকে, dealer name দিয়ে fallback detect
    if (types.size === 0) {
      const dealerName = String(ledgerData?.dealer?.name || "");

      if (/cull\s*bird|cullbird/i.test(dealerName)) {
        types.add("cull");
      }

      if (/live\s*bird|livebird|lb/i.test(dealerName)) {
        types.add("live");
      }
    }

    if (types.has("live") && types.has("cull")) {
      return "Live & Cull Bird Dealer Ledger";
    }

    if (types.has("cull")) {
      return "Cull Bird Dealer Ledger";
    }

    if (types.has("live")) {
      return "Live Bird Dealer Ledger";
    }

    return "Bird Dealer Ledger";
  }, [ledgerData]);

  return (
    <div className="print-black p-4">
      <style>
        {`
          @media print {
            @page {
              size: A4 landscape;
              margin: 10mm;
            }

            body {
              color: black !important;
              background: white !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }

            .print-black,
            .print-black * {
              color: black !important;
            }

            table {
              width: 100% !important;
              border-collapse: collapse !important;
              page-break-inside: auto;
            }

            thead {
              display: table-header-group;
            }

            tfoot {
              display: table-footer-group;
            }

            tr {
              page-break-inside: avoid;
              page-break-after: auto;
            }

            th,
            td {
              border: 1px solid black !important;
              color: black !important;
              padding: 4px !important;
              font-size: 11px !important;
              vertical-align: top !important;
            }

            .no-print {
              display: none !important;
            }

            .print-title {
              text-align: center !important;
              font-size: 18px !important;
              font-weight: bold !important;
              margin: 8px 0 !important;
            }

            .print-filter {
              font-size: 12px !important;
              margin-bottom: 8px !important;
            }
          }
        `}
      </style>

      <LetterHead />

      <div className="no-print mb-4 flex gap-4">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Link to="/lb-del-ledgers">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      {/* <h4 className="print-title">Live Bird Dealer Ledger</h4> */}
      <h4 className="print-title mb-2 text-center text-xl font-bold">
        {dealerLedgerTitle}
      </h4>
      <br />
      <div className="print-filter grid grid-cols-2 gap-2 md:grid-cols-4">
        <div>
          <b>Dealer:</b> {ledgerData?.dealer?.name || "N/A"}
        </div>
        <div>
          <b>Company:</b> {companyLabel}
        </div>
        <div>
          <b>From:</b> {fromDate || "N/A"}
        </div>
        <div>
          <b>To:</b> {toDate || "N/A"}
        </div>
      </div>

      <div className="mb-2">
        <b>Previous Balance:</b> {formatNumber(ledgerData.previousBalance)}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : ledgerData?.reportData?.length > 0 ? (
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
              let runningBalance = Number(ledgerData.previousBalance || 0);
              let totalDebit = 0;
              let totalCredit = 0;

              const rows = [];

              rows.push(
                <tr key="bf-row">
                  <td
                    className="border border-gray-300 p-2 text-center font-bold"
                    colSpan="7"
                  >
                    BF
                  </td>
                  <td className="border border-gray-300 p-2 text-center">0</td>
                  <td className="border border-gray-300 p-2 text-center">0</td>
                  <td className="border border-gray-300 p-2 text-center font-bold">
                    {formatNumber(runningBalance)}
                  </td>
                  <td className="border border-gray-300 p-2"></td>
                </tr>,
              );

              ledgerData.reportData.forEach((item, index) => {
                const debit = Number(item.debit) || 0;
                const credit = Number(item.credit) || 0;

                runningBalance += debit - credit;
                totalDebit += debit;
                totalCredit += credit;

                rows.push(
                  <tr key={`${item.voucherNo}-${index}`}>
                    <td className="border border-gray-300 p-2 text-center">
                      {index + 1}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item.chartOfHeadId}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item.nameEn}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      <b>{item.name}</b>
                      <br />
                      {renderSalesDetails(item)}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item.voucherNo}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item.voucherType}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item.voucherDate}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {formatNumber(debit)}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {formatNumber(credit)}
                    </td>

                    <td className="border border-gray-300 p-2 text-center font-bold">
                      {formatNumber(runningBalance)}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {item.note}
                    </td>
                  </tr>,
                );
              });

              rows.push(
                <tr key="total-row" className="font-bold">
                  <td
                    colSpan="7"
                    className="border border-gray-300 p-2 text-right"
                  >
                    Total
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    {formatNumber(totalDebit)}
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    {formatNumber(totalCredit)}
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    {formatNumber(runningBalance)}
                  </td>

                  <td className="border border-gray-300 p-2"></td>
                </tr>,
              );

              return rows;
            })()}
          </tbody>
        </table>
      ) : (
        <p>No data available.</p>
      )}

      {/* ===================================================== */}
      {/* Pending Sale / Payment */}
      {/* ===================================================== */}

      {ledgerData?.pendingReportData?.length > 0 && (
        <div className="mt-6">
          <div className="mb-2 text-center text-base font-bold">
            Pending Sale / Payment
          </div>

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
                  <tr key="pending-bf-row">
                    <td
                      className="border border-gray-300 p-2 text-center font-bold"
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

                    <td className="border border-gray-300 p-2 text-center font-bold">
                      0
                    </td>

                    <td className="border border-gray-300 p-2"></td>
                  </tr>,
                );

                /*
          |--------------------------------------------------------------------------
          | Pending Rows
          |--------------------------------------------------------------------------
          */
                ledgerData.pendingReportData.forEach((item, index) => {
                  const debit = Number(item?.debit) || 0;

                  const credit = Number(item?.credit) || 0;

                  runningBalance += debit - credit;

                  totalDebit += debit;
                  totalCredit += credit;

                  const voucherType = String(item?.voucherType || "")
                    .replace(/\s+/g, "")
                    .toLowerCase();

                  const isPaymentReceive =
                    voucherType === "paymentreceive" ||
                    /^PRI/i.test(String(item?.voucherNo || ""));

                  rows.push(
                    <tr key={`pending-${item?.id}-${index}`}>
                      {/* SN */}
                      <td className="border border-gray-300 p-2 text-center">
                        {index + 1}
                      </td>

                      {/* ID */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.chartOfHeadId}
                      </td>

                      {/* Company */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.nameEn}
                      </td>

                      {/* D/B Name */}
                      <td className="border border-gray-300 p-2 text-center">
                        <b>{item?.name}</b>

                        <br />

                        {/* ========================= */}
                        {/* Pending Payment Receive */}
                        {/* ========================= */}

                        {isPaymentReceive ? (
                          item?.paymentLines?.length > 0 ? (
                            item.paymentLines.map((payment, i) => (
                              <div
                                key={`pending-payment-${i}`}
                                className="text-sm leading-5"
                              >
                                {payment?.shortName || payment?.bankName || "—"}
                                {" — "}
                                {formatNumber(payment?.amount)}
                              </div>
                            ))
                          ) : (
                            <span className="text-sm">—</span>
                          )
                        ) : item?.salesOrderDetails?.length > 0 ? (
                          /*
                      |--------------------------------------------------------------------------
                      | Pending Live/Cull Sale Details
                      |--------------------------------------------------------------------------
                      */
                          item.salesOrderDetails.map((detail, idx) => {
                            const qty = Number(
                              detail?.displayQty ?? detail?.qty ?? 0,
                            );

                            const pcsQty = Number(detail?.pcsQty ?? 0);

                            const price = Number(detail?.salePrice ?? 0);

                            const line = qty * price;

                            return (
                              <div
                                key={`pending-sale-${idx}`}
                                className="text-sm leading-5"
                              >
                                {detail?.productName || "Product"}
                                {" - "}
                                {formatNumber(qty)}
                                {" KG"}

                                {pcsQty
                                  ? ` (${pcsQty.toLocaleString()} PCS)`
                                  : ""}

                                {" × "}
                                {formatNumber(price)}
                                {" = "}
                                {formatNumber(line)}
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-sm">—</span>
                        )}
                      </td>

                      {/* Voucher No */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.voucherNo}
                      </td>

                      {/* Voucher Type */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.voucherType}
                      </td>

                      {/* Voucher Date */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.voucherDate}
                      </td>

                      {/* Debit */}
                      <td className="border border-gray-300 p-2 text-center">
                        {formatNumber(debit)}
                      </td>

                      {/* Credit */}
                      <td className="border border-gray-300 p-2 text-center">
                        {formatNumber(credit)}
                      </td>

                      {/* Running Balance */}
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {formatNumber(runningBalance)}
                      </td>

                      {/* Note */}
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
                  <tr key="pending-total-row" className="font-bold">
                    <td
                      colSpan="7"
                      className="border border-gray-300 p-2 text-right"
                    >
                      Total
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {formatNumber(totalDebit)}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {formatNumber(totalCredit)}
                    </td>

                    <td className="border border-gray-300 p-2 text-center">
                      {formatNumber(runningBalance)}
                    </td>

                    <td className="border border-gray-300 p-2"></td>
                  </tr>,
                );

                return rows;
              })()}
            </tbody>
          </table>
        </div>
      )}

      <div className="print-black mt-10 grid grid-cols-3 gap-6">
        <Signature name="Prepared By" />
        <Signature name="Authorized By" />
        <Signature name="Approved By" />
      </div>
    </div>
  );
};

export default PrintLbDealerLedger;
