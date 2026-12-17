import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import React, { useState, useEffect } from "react";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Button from "@/components/ui/Button";
import DealerLedgerService from "@/services/DealerLedgerService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import { Link } from "react-router-dom";
import FeedOrderService from "@/services/FeedOrderService";

const TYPE_OPTIONS = [
  { value: "fertilizer", label: "Fertilizer" },
  // { value: "chicks", label: "Chicks" },
  // { value: "all", label: "Feed & Chicks" },
];

// Pending totals calculator
const calcTotals = (rows, startingBalance = 0) => {
  let totalDebit = 0;
  let totalCredit = 0;
  let endBalance = Number(startingBalance || 0);

  (rows || []).forEach((r) => {
    const debit = Number(r?.debit || 0);
    const credit = Number(r?.credit || 0);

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

/*
|--------------------------------------------------------------------------
| Voucher No - original record ID find out
|--------------------------------------------------------------------------
*/
const getVoucherRecordId = (voucherNo) => {
  const value = String(voucherNo || "").trim();

  if (!value) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | Voucher structure
  |--------------------------------------------------------------------------
  | Prefix + YY + MM + Record ID
  */
  const match = value.match(/^[A-Za-z]+(\d{2})(\d{2})(\d+)$/);

  if (!match) {
    return null;
  }

  const recordId = Number(match[3]);

  return Number.isFinite(recordId) && recordId > 0 ? recordId : null;
};

const getVoucherDetailsLink = (item) => {
  const voucherType = String(item?.voucherType || "")
    .replace(/\s+/g, "")
    .toLowerCase();

  const voucherRecordId = getVoucherRecordId(item?.voucherNo);

  if (!voucherRecordId) {
    return null;
  }

  switch (voucherType) {
    case "salesorder":
      return `/fz-order-invoice?id=${voucherRecordId}`;

    // =========================
    // Payment Receive
    // =========================
    case "paymentreceive":
      return `/details-pr-info/${voucherRecordId}`;

    // =========================
    // Journal
    // =========================
    case "journalentry":
      return `/details-jr-entries/${voucherRecordId}`;

    // =========================
    // Fertilizer  Return
    // =========================
    case "fertilizersalesreturn":
      return `/fz-sales-return-details/${voucherRecordId}`;

    default:
      return null;
  }
};

const FzDealerLedgerIndex = () => {
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
    pendingReportData: [],
  });
  const [heads, setHeads] = useState([]);
  const [head, setHead] = useState(null);
  const [fromDate, setStart] = useState(null);
  const [toDate, setEnd] = useState(dayjs());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [typeOpt, setTypeOpt] = useState(TYPE_OPTIONS[0]);
  const dispatch = useDispatch();

  const handleFzVoucherClick = async (event, item) => {
    const voucherType = String(item?.voucherType || "")
      .replace(/\s+/g, "")
      .toLowerCase();

    /*
    |--------------------------------------------------------------------------
    | Only Fertilizer SalesOrder
    |--------------------------------------------------------------------------
    */
    if (voucherType !== "salesorder") {
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Stop default Link
    |--------------------------------------------------------------------------
    */
    event.preventDefault();

    /*
    |--------------------------------------------------------------------------
    | Get actual Feed Order ID from FSO voucher
    |--------------------------------------------------------------------------
    | Example:
    | FSO26053756 => 3756
    |--------------------------------------------------------------------------
    */
    const voucherRecordId = getVoucherRecordId(item?.voucherNo);

    if (!voucherRecordId) {
      toast.error("Invalid Fertilizer Order voucher number!");
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Open blank tab before await
    |--------------------------------------------------------------------------
    */
    const invoiceTab = window.open("", "_blank");

    try {
      /*
      |--------------------------------------------------------------------------
      | Fertilizer is also FeedOrder
      |--------------------------------------------------------------------------
      */
      const orderData = await new FeedOrderService().getOne(voucherRecordId);

      if (!orderData || Number(orderData?.id) !== Number(voucherRecordId)) {
        invoiceTab?.close();

        toast.error("Fertilizer Order data could not be loaded!");

        return;
      }

      /*
      |--------------------------------------------------------------------------
      | Normalize Sector
      |--------------------------------------------------------------------------
      */
      const sectorObj =
        orderData?.sector && typeof orderData.sector === "object"
          ? orderData.sector
          : null;

      /*
      |--------------------------------------------------------------------------
      | Normalize Transport Info
      |--------------------------------------------------------------------------
      */
      let transportText = "";

      if (
        orderData?.outTransportInfo &&
        typeof orderData.outTransportInfo === "object"
      ) {
        const transportSource =
          orderData?.outTransportInfo?.original &&
          typeof orderData.outTransportInfo.original === "object"
            ? orderData.outTransportInfo.original
            : orderData.outTransportInfo;

        transportText = [
          transportSource?.driverName,
          transportSource?.driverPhone,
          transportSource?.driverPlace ?? transportSource?.address,
        ]
          .filter(
            (value) => value !== null && value !== undefined && value !== "",
          )
          .join(", ");
      } else {
        transportText = orderData?.outTransportInfo || "";
      }

      /*
      |--------------------------------------------------------------------------
      | Prepare Invoice Data
      |--------------------------------------------------------------------------
      */
      const invoiceData = {
        ...orderData,

        sector:
          sectorObj?.name ||
          (typeof orderData?.sector === "string" ? orderData.sector : ""),

        description: orderData?.description || sectorObj?.description || "",

        outTransportInfo: transportText,
      };

      /*
      |--------------------------------------------------------------------------
      | IMPORTANT
      |--------------------------------------------------------------------------
      | FZ Order is FeedOrder based.
      | Invoice component uses feedOrder localStorage.
      |--------------------------------------------------------------------------
      */
      localStorage.setItem("feedOrder", JSON.stringify(invoiceData));

      /*
      | Keeping this also causes no problem if any FZ component uses it.
      */
      localStorage.setItem("fzOrder", JSON.stringify(invoiceData));

      /*
      |--------------------------------------------------------------------------
      | Correct Invoice URL
      |--------------------------------------------------------------------------
      */
      const invoiceUrl = `/fz-order-invoice?id=${orderData.id}`;

      if (invoiceTab) {
        invoiceTab.location.href = invoiceUrl;
      } else {
        window.open(invoiceUrl, "_blank");
      }
    } catch (error) {
      invoiceTab?.close();

      console.error("Failed to open Fertilizer invoice:", error);

      toast.error("Failed to load Fertilizer invoice!");
    }
  };

  async function getSupplements() {
    try {
      const headData = await new AccountLedgerNameService().getFzDLedgerNames();
      const ahds = headData?.map((ahd) => ({
        label: ahd?.name,
        value: ahd?.id,
      }));
      setHeads(ahds);
    } catch (err) {
      toast.error("Failed to load ChartOfHeads!");
      console.error(err);
    }
  }

  async function getData(
    selectedHeadId,
    selectedFromDate,
    selectedToDate,
    selectedType,
  ) {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        chartOfHeadId: selectedHeadId || null,
        fromDate: selectedFromDate
          ? dayjs(selectedFromDate).format("YYYY-MM-DD")
          : "",
        toDate: dayjs(selectedToDate).format("YYYY-MM-DD"),
        type: selectedType || "fertilizer",
      };
      const data = await new DealerLedgerService().fzDealerLedgerReport(
        payload,
      );
      setLedgerData(data);
    } catch (err) {
      setError("Failed to load ledger data. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  const renderPendingLedgerTable = (rowsData, opts = {}) => {
    const title = opts?.title || "";
    const showBF = opts?.showBF ?? true;
    const startingBalance = Number(opts?.startingBalance || 0);

    if (!Array.isArray(rowsData) || rowsData.length === 0) {
      return null;
    }

    return (
      <div className="mt-6">
        {title ? (
          <div className="text-md mb-2 text-center font-semibold">{title}</div>
        ) : null}

        <div className="w-full overflow-x-auto rounded-lg border border-gray-300">
          <table className="w-full min-w-[1100px] table-auto border-collapse text-xs">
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

                const rows = [];

                /*
                |--------------------------------------------------------------------------
                | BF
                |--------------------------------------------------------------------------
                */
                if (showBF) {
                  rows.push(
                    <tr key="pending-bf">
                      <td
                        colSpan="7"
                        className="border border-gray-300 p-2 text-center"
                      >
                        BF
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        0
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        0
                      </td>

                      <td className="border border-gray-300 p-2 text-center font-bold text-blue-600">
                        {runningBalance.toLocaleString()}
                      </td>

                      <td className="border border-gray-300 p-2"></td>
                    </tr>,
                  );
                }

                /*
                |--------------------------------------------------------------------------
                | Pending rows
                |--------------------------------------------------------------------------
                */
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
                      <td className="border border-gray-300 p-2 text-center align-top">
                        <div className="text-[12px] font-bold leading-4">
                          {item?.name}
                        </div>

                        {/* Pending Payment Receive */}
                        {isPaymentReceive ? (
                          item?.paymentLines?.length > 0 ? (
                            item.paymentLines.map((payment, i) => (
                              <div
                                key={`payment-${i}`}
                                className="text-[11px] leading-4"
                              >
                                {payment?.shortName || payment?.bankName || "—"}
                                {" — "}
                                {Number(payment?.amount || 0).toLocaleString()}
                              </div>
                            ))
                          ) : (
                            <span className="text-[11px] text-gray-500">—</span>
                          )
                        ) : item?.salesOrderDetails?.length > 0 ? (
                          /*
                          |--------------------------------------------------------------------------
                          | Pending Fertilizer Sale Product
                          |--------------------------------------------------------------------------
                          */
                          item.salesOrderDetails.map((detail, i) => {
                            const qty = Number(detail?.displayQty ?? 0);

                            const price = Number(detail?.salePrice ?? 0);

                            const line = qty * price;

                            return (
                              <div
                                key={`sale-${i}`}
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
                          })
                        ) : (
                          <span className="text-[11px] text-gray-500">—</span>
                        )}
                      </td>

                      {/* Voucher No */}
                      {/* <td className="whitespace-nowrap border border-gray-300 p-2 text-center text-blue-600">
                        {item?.voucherNo}
                      </td> */}

                      <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
                        {getVoucherDetailsLink(item) ? (
                          <Link
                            to={getVoucherDetailsLink(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) =>
                              handleFzVoucherClick(event, item)
                            }
                            className="font-medium text-blue-600 transition hover:text-blue-800 hover:underline dark:text-blue-500 dark:hover:text-blue-300"
                          >
                            {item.voucherNo}
                          </Link>
                        ) : (
                          <span className="text-blue-600 dark:text-blue-500">
                            {item.voucherNo}
                          </span>
                        )}
                      </td>

                      {/* Voucher Type */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.voucherType}
                      </td>

                      {/* Voucher Date */}
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {item?.voucherDate}
                      </td>

                      {/* Debit */}
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {debit.toLocaleString()}
                      </td>

                      {/* Credit */}
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {credit.toLocaleString()}
                      </td>

                      {/* Running Balance */}
                      <td className="border border-gray-300 p-2 text-center font-bold text-blue-600">
                        {runningBalance.toLocaleString()}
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
                | Total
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

                    <td className="border border-gray-300 p-2 text-center text-blue-600">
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
      </div>
    );
  };

  const hasApproved = (ledgerData?.reportData?.length || 0) > 0;

  const hasPending = (ledgerData?.pendingReportData?.length || 0) > 0;

  const pendingSummary = calcTotals(ledgerData?.pendingReportData || [], 0);

  /*
|--------------------------------------------------------------------------
| Existing Approved End Balance
|--------------------------------------------------------------------------
*/
  const approvedSummary = (() => {
    let balance = Number(ledgerData?.previousBalance || 0);

    (ledgerData?.reportData || []).forEach((item) => {
      balance += Number(item?.debit || 0) - Number(item?.credit || 0);
    });

    return balance;
  })();

  const finalBalance = approvedSummary + pendingSummary.net;

  return (
    <div>
      <h5>Fertilizer Dealer Ledger</h5>
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-4">
        <div>
          <label>Select Chart Of Head</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={head}
            options={heads}
            onChange={setHead}
          />
        </div>
        <div>
          <label>Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={typeOpt}
            options={TYPE_OPTIONS}
            onChange={setTypeOpt}
            // placeholder="Fertilizer / Chicks / All"
            placeholder="Fertilizer"
          />
        </div>
        <div>
          <label>From Date</label>
          <Flatpickr
            value={fromDate}
            className="form-control py-2"
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label>To Date</label>
          <Flatpickr
            value={toDate}
            className="form-control py-2"
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className="flex items-end">
          <Button
            className={`btn-sm ${searchButtonClass}`}
            isLoading={loading}
            onClick={() =>
              getData(head?.value, fromDate, toDate, typeOpt?.value)
            }
          >
            Load Data
          </Button>
        </div>
      </SearchFilterCard>
      {/*  */}
      <div className="my-2 flex justify-end">
        <Link
          to={`/_print/fz-del-ledger-print?selectedHeadId=${
            head?.value || ""
          }&fromDate=${dayjs(fromDate).format("YYYY-MM-DD")}&toDate=${dayjs(
            toDate,
          ).format("YYYY-MM-DD")}&type=${typeOpt?.value || "fertilizer"}`}
        >
          <Button
            text="Print Dealer Ledger"
            icon="heroicons:printer"
            className={`btn-sm ${secondaryFilterButtonClass}`}
            textColor="text-black"
          />
        </Link>
      </div>

      {/*  */}
      {error && <p className="text-red-500">{error}</p>}
      <h6>Previous Balance: {ledgerData.previousBalance}</h6>
      <br />
      <div>
        {ledgerData.reportData.length > 0 ? (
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
                      {/* <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {item.voucherNo}
                      </td> */}
                      <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
                        {getVoucherDetailsLink(item) ? (
                          <Link
                            to={getVoucherDetailsLink(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) =>
                              handleFzVoucherClick(event, item)
                            }
                            className="font-medium text-blue-600 transition hover:text-blue-800 hover:underline dark:text-blue-500 dark:hover:text-blue-300"
                          >
                            {item.voucherNo}
                          </Link>
                        ) : (
                          <span className="text-blue-600 dark:text-blue-500">
                            {item.voucherNo}
                          </span>
                        )}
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
        renderPendingLedgerTable(ledgerData?.pendingReportData || [], {
          title: "Pending Sale / Payment",
          showBF: true,
          startingBalance: 0,
        })
      ) : (
        <p className="mt-4">No pending data available.</p>
      )}

      {/* ====================================================== */}
      {/* Final Balance */}
      {/* ====================================================== */}

      {(hasApproved || hasPending) && (
        <div className="mt-4 rounded-xl border border-gray-300 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold">
              Approved End Balance:{" "}
              <span className="text-blue-600">
                {approvedSummary.toLocaleString()}
              </span>
            </div>

            <div className="text-sm font-semibold">
              Pending Net (Debit - Credit):{" "}
              <span className="text-orange-600">
                {pendingSummary.net.toLocaleString()}
              </span>
            </div>

            <div className="text-base font-bold">
              Final Balance:{" "}
              <span className="text-green-600">
                {finalBalance.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FzDealerLedgerIndex;
