import {
  searchButtonClass,
  secondaryFilterButtonClass,
} from "@/components/filters/searchFilterStyles";
import SearchFilterCard from "@/components/filters/SearchFilterCard";
import React, { useState, useEffect, useMemo } from "react";
import ReactSelect from "react-select";
import Flatpickr from "react-flatpickr";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { useDispatch } from "react-redux";
import { handleSidebarCollapsed } from "@/store/layout";
import Button from "@/components/ui/Button";
import DealerLedgerService from "@/services/DealerLedgerService";
import AccountLedgerNameService from "@/services/AccountLedgerNameService";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import DealerCommissionSummary from "./components/DealerCommissionSummary";
import DealerProductBagSummary from "./components/DealerProductBagSummary";
import FeedOrderService from "@/services/FeedOrderService";
import { paymentModeMapping } from "@/util/data";

const TYPE_OPTIONS = [
  { value: "feed", label: "Feed" },
  { value: "chicks", label: "Chicks" },
  { value: "all", label: "Feed & Chicks" },
];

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
      return `/feed-order-invoice?id=${voucherRecordId}`;

    case "paymentreceive":
      return `/details-pr-info/${voucherRecordId}`;

    case "journalentry":
      return `/details-jr-entries/${voucherRecordId}`;

    case "feedsalesreturn":
      return `/feed-sales-return-details/${voucherRecordId}`;

    default:
      return null;
  }
};

const FeedDealerLedgerIndex = () => {
  //
  const navigate = useNavigate();
  const saveLedgerReturnState = (item) => {
    sessionStorage.setItem(
      "feedDealerLedgerReturn",
      JSON.stringify({
        headId: head?.value || null,
        headLabel: head?.label || "",
        fromDate: fromDate ? dayjs(fromDate).format("YYYY-MM-DD") : "",
        toDate: toDate ? dayjs(toDate).format("YYYY-MM-DD") : "",
        type: typeOpt?.value || "feed",
        typeLabel: typeOpt?.label || "Feed",
        voucherNo: item?.voucherNo || "",
      }),
    );
  };
  const handleVoucherClick = async (event, item, voucherDetailsLink) => {
    saveLedgerReturnState(item);

    const voucherType = String(item?.voucherType || "")
      .replace(/\s+/g, "")
      .toLowerCase();

    if (voucherType !== "salesorder") {
      return;
    }

    event.preventDefault();

    const voucherRecordId = getVoucherRecordId(item?.voucherNo);

    if (!voucherRecordId) {
      toast.error("Invalid Feed Order voucher number!");
      return;
    }

    try {
      const orderData = await new FeedOrderService().getOne(voucherRecordId);

      if (!orderData || Number(orderData?.id) !== Number(voucherRecordId)) {
        toast.error("Feed Order data could not be loaded!");
        return;
      }

      // FeedOrderInvoice renders `sector` directly as text.
      // getOne() returns sector as an object: { id, name, description }.
      // Normalize only the display fields before saving to localStorage,
      // so FeedOrderInvoice itself does not need any change.
      const invoiceData = {
        ...orderData,

        sector:
          orderData?.sector && typeof orderData.sector === "object"
            ? orderData.sector?.name || ""
            : orderData?.sector || "",

        description:
          orderData?.description ||
          (orderData?.sector && typeof orderData.sector === "object"
            ? orderData.sector?.description || ""
            : ""),

        outTransportInfo:
          orderData?.outTransportInfo &&
          typeof orderData.outTransportInfo === "object"
            ? Object.values(orderData.outTransportInfo)
                .filter(
                  (value) =>
                    value !== null && value !== undefined && value !== "",
                )
                .join(", ")
            : orderData?.outTransportInfo || "",
      };

      localStorage.setItem("feedOrder", JSON.stringify(invoiceData));

      navigate(voucherDetailsLink);
    } catch (error) {
      console.error("Failed to open Feed Order invoice:", error);

      toast.error("Failed to load Feed Order invoice!");
    }
  };

  //

  const [searchParams] = useSearchParams();

  const [ledgerData, setLedgerData] = useState({
    dealer: null,
    previousBalance: 0,
    // closingBalance: 0,
    reportClosingBalance: 0,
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
  const [commissionSummary, setCommissionSummary] = useState([]);

  async function getSupplements() {
    try {
      const headData =
        await new AccountLedgerNameService().getFeedDLedgerNames();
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
        type: selectedType || "feed",
      };

      const data = await new DealerLedgerService().feedDealerLedgerReport(
        payload,
      );
      setLedgerData(data);

      // const dealerId = data?.reportData?.[0]?.partyId;
      // if (selectedType === "feed" && dealerId) {
      const dealerId = data?.dealer?.id || data?.reportData?.[0]?.partyId;
      const normalizedType = (selectedType || "feed").toLowerCase();

      if ((normalizedType === "feed" || normalizedType === "all") && dealerId) {
        const summary =
          await new DealerLedgerService().getDealerCommissionSummary(dealerId);
        setCommissionSummary(summary);
      } else {
        setCommissionSummary([]);
      }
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
  //
  useEffect(() => {
    if (searchParams.get("restore") !== "1") return;

    const raw = sessionStorage.getItem("feedDealerLedgerReturn");

    if (!raw) return;

    try {
      const saved = JSON.parse(raw);

      if (!saved?.headId) return;

      const savedHead = {
        value: saved.headId,
        label: saved.headLabel,
      };

      const savedType = {
        value: saved.type || "feed",
        label: saved.typeLabel || "Feed",
      };

      setHead(savedHead);
      setStart(saved.fromDate || null);
      setEnd(saved.toDate || dayjs());
      setTypeOpt(savedType);

      getData(saved.headId, saved.fromDate, saved.toDate, saved.type || "feed");
    } catch (error) {
      console.error("Failed to restore dealer ledger:", error);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ledgerData?.reportData?.length) return;

    const raw = sessionStorage.getItem("feedDealerLedgerReturn");
    if (!raw) return;

    try {
      const saved = JSON.parse(raw);
      const voucherNo = saved?.voucherNo;

      if (!voucherNo) return;

      setTimeout(() => {
        const row = document.getElementById(`voucher-${voucherNo}`);

        if (row) {
          row.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }, 200);
    } catch (error) {
      console.error(error);
    }
  }, [ledgerData?.reportData]);
  //

  const isDarkMode = document.documentElement.classList.contains("dark");
  const nf = (n) => Number(n || 0).toLocaleString();

  // mt,yt commission
  const targetTotals = useMemo(() => {
    return (commissionSummary || []).reduce(
      (acc, row) => {
        acc.mt += Number(row?.monthlyTargetQuantity || 0);
        acc.yt += Number(row?.yearlyTargetQuantity || 0);
        return acc;
      },
      { mt: 0, yt: 0 },
    );
  }, [commissionSummary]);

  //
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
        .replace(/\s+/g, "") // "Sales Order"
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

        // only SalesOrder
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

  // Pending table - kept separate so existing approved/commission table stays unchanged
  const renderPendingLedgerTable = (rowsData, opts = {}) => {
    const title = opts?.title || "";
    const showBF = opts?.showBF ?? true;
    const startingBalance = Number(opts?.startingBalance || 0);

    if (!Array.isArray(rowsData) || rowsData.length === 0) return null;

    return (
      <div className="mt-6">
        {title ? (
          <div className="text-md mb-2 text-center font-semibold">{title}</div>
        ) : null}

        <div className="ledger-scroll w-full overflow-x-auto rounded-lg border border-gray-300">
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
                const out = [];

                if (showBF) {
                  out.push(
                    <tr key="pending-bf-initial">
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
                      <td className="border border-gray-300 p-2" />
                    </tr>,
                  );
                }

                rowsData.forEach((item, index) => {
                  const debit = Number(item?.debit || 0);
                  const credit = Number(item?.credit || 0);
                  const voucherDetailsLink = getVoucherDetailsLink(item);

                  const voucherTypeNormalized = String(item?.voucherType || "")
                    .replace(/\s+/g, "")
                    .toLowerCase();

                  const openInNewTab = [
                    "paymentreceive",
                    "journalentry",
                    "feedsalesreturn",
                  ].includes(voucherTypeNormalized);

                  const isPaymentReceive =
                    /^PRI/i.test(String(item?.voucherNo || "")) ||
                    /paymentrecei?ve/i.test(String(item?.voucherType || ""));

                  runningBalance += debit - credit;
                  totalDebit += debit;
                  totalCredit += credit;

                  out.push(
                    <tr
                      key={`pending-${item?.id ?? index}-${index}`}
                      id={`voucher-${item?.voucherNo}`}
                    >
                      <td className="border border-gray-300 p-2 text-center">
                        {index + 1}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.chartOfHeadId}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.nameEn}
                      </td>

                      <td className="border border-gray-300 p-2 text-center align-top">
                        <div className="text-[12px] font-bold leading-4">
                          {item?.name}
                        </div>

                        {isPaymentReceive ? (
                          item?.paymentLines?.length ? (
                            item.paymentLines.map((p, i) => (
                              <div
                                key={`pr-${i}`}
                                className="text-[11px] leading-4"
                              >
                                {p?.shortName || p?.bankName || "—"} —{" "}
                                {nf(p?.amount)}
                              </div>
                            ))
                          ) : (
                            <span className="text-[11px] text-gray-500">—</span>
                          )
                        ) : item?.returnDetails?.length ? (
                          item.returnDetails.map((d, i) => {
                            const qty = Number(d?.displayQty || 0);
                            const price = Number(d?.salePrice || 0);
                            const line = qty * price;
                            const pname =
                              d?.productName || d?.shortName || "Product";

                            return (
                              <div
                                key={`ret-${i}`}
                                className="text-[11px] leading-4"
                              >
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
                              <div
                                key={`so-${i}`}
                                className="text-[11px] leading-4"
                              >
                                {pname} - {qty} × {price} = {nf(line)}
                              </div>
                            );
                          })
                        ) : (
                          <span className="text-[11px] text-gray-500">—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
                        {voucherDetailsLink ? (
                          <Link
                            to={voucherDetailsLink}
                            target={openInNewTab ? "_blank" : "_self"}
                            rel={
                              openInNewTab ? "noopener noreferrer" : undefined
                            }
                            onClick={(event) =>
                              handleVoucherClick(
                                event,
                                item,
                                voucherDetailsLink,
                              )
                            }
                            className="font-medium text-blue-600 transition hover:text-blue-800 hover:underline dark:text-blue-500 dark:hover:text-blue-300"
                          >
                            {item?.voucherNo}
                          </Link>
                        ) : (
                          <span className="text-blue-600 dark:text-blue-500">
                            {item?.voucherNo}
                          </span>
                        )}
                      </td>

                      <td className="border border-gray-300 p-2 text-center">
                        {item?.voucherType}
                      </td>
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {item?.voucherDate}
                      </td>
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {debit.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 p-2 text-center font-bold">
                        {credit.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 p-2 text-center font-bold text-blue-600">
                        {runningBalance.toLocaleString()}
                      </td>
                      <td className="border border-gray-300 p-2 text-center">
                        {item?.note}
                      </td>
                    </tr>,
                  );
                });

                out.push(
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
                    <td className="border border-gray-300 p-2" />
                  </tr>,
                );

                return out;
              })()}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  //  rows + summary
  const computed = useMemo(() => {
    const reportData = ledgerData?.reportData || [];
    if (reportData.length === 0) {
      return { rows: [], summary: null };
    }

    let runningBalance = Number(ledgerData.previousBalance) || 0;
    let totalDebit = 0;
    let totalCredit = 0;

    let comRunningBalance = 0;
    let totalComDr = 0;
    let totalComCr = 0;

    const rows = [];

    rows.push(
      <tr key="bf-initial">
        <td className="border border-gray-300 p-2 text-center" colSpan={7}>
          BF
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          0
        </td>
        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          0
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center text-blue-600">
          {runningBalance.toLocaleString()}
        </td>

        <td className="border border-gray-300 p-2"></td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          0
        </td>
        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          0
        </td>
        <td className="whitespace-nowrap border border-gray-300 p-2 text-center text-blue-600">
          {comRunningBalance.toLocaleString()}
        </td>
      </tr>,
    );

    reportData.forEach((item, index) => {
      const debit = Number(item.debit) || 0;
      const credit = Number(item.credit) || 0;

      const voucherType = String(item.voucherType || "").trim();
      //
      const voucherDetailsLink = getVoucherDetailsLink(item);

      const openInNewTab = [
        "paymentreceive",
        "journalentry",
        "feedsalesreturn",
      ].includes(
        String(item?.voucherType || "")
          .replace(/\s+/g, "")
          .toLowerCase(),
      );

      const isComDrEntry = voucherType === "FeedSaleCommissionReturnAdjust";
      const isComCrEntry = voucherType === "FeedSaleCommission";
      const isCommission = isComDrEntry || isComCrEntry;

      let showDebit = debit;
      let showCredit = credit;

      let comDr = 0;
      let comCr = 0;

      if (isComDrEntry) {
        comDr = debit;
        showDebit = 0;
      }

      if (isComCrEntry) {
        comCr = credit;
        showCredit = 0;
      }

      // main balance এ commission যাবে না
      if (!isCommission) {
        runningBalance += showDebit - showCredit;
        totalDebit += showDebit;
        totalCredit += showCredit;
      }

      // commission balance আলাদা
      comRunningBalance += comDr - comCr;
      totalComDr += comDr;
      totalComCr += comCr;

      rows.push(
        // <tr key={item.id ?? `${item.voucherNo}-${index}`}>
        <tr
          key={item.id ?? `${item.voucherNo}-${index}`}
          id={`voucher-${item.voucherNo}`}
        >
          <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
            {index + 1}
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
            {item.chartOfHeadId}
          </td>

          {/* <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
            {item.nameEn}
          </td> */}

          <td className="border border-gray-300 p-2 text-center">
            <div className="font-medium">{item?.nameEn || "—"}</div>

            {item?.sectorName ? (
              <div className="mt-1 text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                {item.sectorName}
              </div>
            ) : null}
          </td>

          {/* <td className="w-[230px] border border-gray-300 p-2 text-center align-top">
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
              <div className="text-[11px] text-gray-500">null</div>
            )}
          </td> */}

          <td className="w-[230px] border border-gray-300 p-2 text-center align-top">
            {/* Dealer Name */}
            <div className="text-[12px] font-bold leading-4">
              {item?.name || "—"}
            </div>

            {/* Approved Payment Receive Details */}
            {item?.voucherType === "PaymentReceive" && item?.paymentDetails ? (
              <div className="mt-1 space-y-0.5 text-[11px] leading-4">
                {/* Bank Name */}
                <div className="font-semibold text-cyan-500">
                  {item.paymentDetails.bankShortName ||
                    item.paymentDetails.bankName ||
                    "—"}
                </div>

                {/* Payment Mode */}
                {item?.paymentDetails?.paymentMode != null &&
                  item.paymentDetails.paymentMode !== "" && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      P Mode:{" "}
                      {paymentModeMapping[item.paymentDetails.paymentMode] ||
                        "Unknown"}
                    </div>
                  )}

                {/* Transaction ID */}
                {item.paymentDetails.transactionId &&
                  String(item.paymentDetails.transactionId) !== "0" && (
                    <div>Trx: {item.paymentDetails.transactionId}</div>
                  )}

                {/* Received Amount */}
                <div className="font-semibold text-emerald-500">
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
            ) : item?.salesOrderDetails?.length > 0 ? (
              /* Existing Sales Order Details */
              <div className="mt-1 space-y-0.5">
                {item.salesOrderDetails.map((d, idx) => {
                  const productName = d?.productName || "Product";
                  const qty = Number(d?.displayQty ?? d?.bagQty ?? 0);
                  const price = Number(d?.salePrice ?? 0);

                  return (
                    <div key={idx} className="text-[11px] leading-4 opacity-90">
                      {productName} - {qty} × {price} ={" "}
                      {(qty * price).toLocaleString("en-BD")}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-gray-500">—</div>
            )}
          </td>

          {/* <td className="whitespace-nowrap border border-gray-300 p-2 text-center text-blue-600">
            {item.voucherNo}
          </td> */}

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
            {voucherDetailsLink ? (
              <Link
                to={voucherDetailsLink}
                target={openInNewTab ? "_blank" : "_self"}
                rel={openInNewTab ? "noopener noreferrer" : undefined}
                onClick={(event) =>
                  handleVoucherClick(event, item, voucherDetailsLink)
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

          <td className="w-[90px] border border-gray-300 p-2 text-center">
            <div className="mx-auto max-w-[75px] whitespace-normal break-words text-xs leading-4">
              {item.voucherType}
            </div>
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold">
            {item.voucherDate}
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold">
            {Number(showDebit).toLocaleString()}
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold">
            {Number(showCredit).toLocaleString()}
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold text-blue-600">
            {isCommission ? "0" : Number(runningBalance).toLocaleString()}
          </td>

          <td className="w-[110px] border border-gray-300 p-2 text-center">
            <div className="mx-auto max-w-[95px] whitespace-normal break-words text-xs leading-4">
              {item.note}
            </div>
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold">
            {Number(comDr).toLocaleString()}
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold">
            {Number(comCr).toLocaleString()}
          </td>

          <td className="whitespace-nowrap border border-gray-300 p-2 text-center font-bold text-blue-600">
            {Number(comRunningBalance).toLocaleString()}
          </td>
        </tr>,
      );
    });

    rows.push(
      <tr
        key="total"
        className={`font-bold ${isDarkMode ? "bg-gray-800 text-gray-300" : ""}`}
      >
        <td colSpan={7} className="border border-gray-300 p-2 text-right">
          Total
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          {Number(totalDebit).toLocaleString()}
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          {Number(totalCredit).toLocaleString()}
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center text-blue-600">
          {Number(runningBalance).toLocaleString()}
        </td>

        <td className="border border-gray-300 p-2 text-right">Total Com</td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          {Number(totalComDr).toLocaleString()}
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
          {Number(totalComCr).toLocaleString()}
        </td>

        <td className="whitespace-nowrap border border-gray-300 p-2 text-center text-blue-600">
          {Number(comRunningBalance).toLocaleString()}
        </td>
      </tr>,
    );

    return {
      rows,
      summary: {
        runningBalance,
        comRunningBalance,
        totalComDr,
        totalComCr,
      },
    };
  }, [ledgerData.reportData, ledgerData.previousBalance, isDarkMode]);

  // Pending/Final balance
  const hasApproved = (ledgerData?.reportData?.length || 0) > 0;
  const hasPending = (ledgerData?.pendingReportData?.length || 0) > 0;
  const pendingSummary = calcTotals(ledgerData?.pendingReportData || [], 0);
  const approvedEndBalance = computed?.summary
    ? Number(computed.summary.runningBalance || 0)
    : Number(ledgerData?.previousBalance || 0);
  const finalBalance = approvedEndBalance + pendingSummary.net;
  return (
    <div>
      {/*  Inline CSS: scrollbar hide (no extra css file) */}
      <style>{`
        .ledger-scroll{
          scrollbar-width: none;      /* Firefox */
          -ms-overflow-style: none;   /* IE/Edge old */
        }
        .ledger-scroll::-webkit-scrollbar{
          height: 0px;                /* Chrome/Safari */
          width: 0px;
        }
      `}</style>

      <h4>Feed Dealer Ledger</h4>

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
            placeholder="Feed / Chicks / All"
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
            onClick={() => {
              if (!head?.value) {
                toast.error("Please select Chart Of Head first");
                return;
              }
              getData(head.value, fromDate, toDate, typeOpt?.value);
            }}
          >
            Load Data
          </Button>
        </div>
      </SearchFilterCard>

      <div className="my-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {/* {ledgerData?.dealer?.dueLimit !== undefined ? (
          <div className="rounded-md border border-amber-500 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            Due Limit:
            <span className="ml-2 font-bold">
              {Number(ledgerData.dealer.dueLimit).toLocaleString()}
            </span>
          </div>
        ) : (
          <div />
        )} */}

        {ledgerData?.dealer?.dueLimit !== undefined ? (
          <div className="flex flex-wrap items-center gap-4 rounded-md border border-amber-500 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
            <div>
              Due Limit:{" "}
              <span className="ml-1 font-bold">
                {Number(ledgerData?.dealer?.dueLimit || 0).toLocaleString()}
              </span>
            </div>

            <div className="h-4 w-px bg-amber-400/60" />

            <div>
              Closing Balance:{" "}
              <span className="ml-1 font-bold">
                {/* {Number(ledgerData?.closingBalance || 0).toLocaleString()} */}
                {Number(ledgerData?.reportClosingBalance || 0).toLocaleString()}
              </span>
            </div>

            <div className="h-4 w-px bg-amber-400/60" />
            <div>
              Total Bag:{" "}
              <span className="ml-1 font-bold">
                {Number(totalSaleBag || 0).toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="h-4 w-px bg-amber-400/60" />

            <div>
              Total MT:{" "}
              <span className="ml-1 font-bold">
                {Number(targetTotals.mt || 0).toLocaleString()}
              </span>
            </div>

            <div className="h-4 w-px bg-amber-400/60" />

            <div>
              Total YT:{" "}
              <span className="ml-1 font-bold">
                {Number(targetTotals.yt || 0).toLocaleString()}
              </span>
            </div>
          </div>
        ) : (
          <div />
        )}

        <Link
          to={`/_print/f-del-ledger-print?selectedHeadId=${
            head?.value || ""
          }&fromDate=${
            fromDate ? dayjs(fromDate).format("YYYY-MM-DD") : ""
          }&toDate=${dayjs(toDate).format("YYYY-MM-DD")}&type=${
            typeOpt?.value || "feed"
          }`}
        >
          <Button
            text="Print Dealer Ledger"
            icon="heroicons:printer"
            className={`btn-sm ${secondaryFilterButtonClass}`}
            textColor="text-black"
          />
        </Link>
      </div>

      <DealerCommissionSummary data={commissionSummary} />

      <DealerProductBagSummary data={productBagSummary} />

      {error && <p className="text-red-500">{error}</p>}

      <h6>
        Previous Balance: {Number(ledgerData.previousBalance).toLocaleString()}
      </h6>
      <br />

      <div>
        {ledgerData?.reportData?.length > 0 ? (
          <>
            <div className="ledger-scroll w-full overflow-x-auto rounded-lg border border-gray-300">
              <table className="w-full min-w-[1200px] table-auto border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      SN
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      ID
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Company
                    </th>
                    <th className="w-[230px] whitespace-nowrap border border-gray-300 p-2">
                      D/B Name
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Voucher No
                    </th>
                    <th className="w-[90px] whitespace-nowrap border border-gray-300 p-2">
                      Voucher Type
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Voucher Date
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Debit
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Credit
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Balance
                    </th>
                    <th className="w-[110px] whitespace-nowrap border border-gray-300 p-2">
                      Note
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Com DR
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Com CR
                    </th>
                    <th className="whitespace-nowrap border border-gray-300 p-2">
                      Com Balance
                    </th>
                  </tr>
                </thead>

                <tbody>{computed.rows}</tbody>
              </table>
            </div>

            {/* net calculation */}
            {/* {computed.summary && (
              <div
                className={`mt-2 rounded-lg p-2 text-left text-sm ${
                  isDarkMode ? "bg-gray-900/30 text-gray-200" : ""
                }`}
              >
                <span className="font-semibold">Net Balance:</span>{" "}
                <span className="font-bold text-blue-600">
                  {Number(computed.summary.netBalance).toLocaleString()}
                </span>
                <span className="ml-2 opacity-80">
                  ({Number(computed.summary.runningBalance).toLocaleString()}{" "}
                  {computed.summary.sign}{" "}
                  {Number(computed.summary.absCom).toLocaleString()})
                </span>
              </div>
            )} */}

            {computed.summary && (
              <div
                className={`mt-2 rounded-lg p-2 text-left text-sm ${
                  isDarkMode ? "bg-gray-900/30 text-gray-200" : ""
                }`}
              >
                <div>
                  <span className="font-semibold">Main Balance:</span>{" "}
                  <span className="font-bold text-blue-600">
                    {Number(computed.summary.runningBalance).toLocaleString()}
                  </span>
                </div>

                <div className="mt-1">
                  <span className="font-semibold">Commission Balance:</span>{" "}
                  <span className="font-bold text-amber-500">
                    {Number(
                      computed.summary.comRunningBalance,
                    ).toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          <p>No data available.</p>
        )}
      </div>
      {/* Pending Table*/}
      {hasPending ? (
        renderPendingLedgerTable(ledgerData.pendingReportData, {
          title: "Pending Sale / Payment",
          showBF: true,
          startingBalance: 0,
        })
      ) : (
        <p className="mt-4">No pending data available.</p>
      )}

      {/* Final balance summary: approved main balance + pending net */}
      {(hasApproved || hasPending) && (
        <div className="mt-4 rounded-xl border border-gray-300 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold">
              Approved End Balance:{" "}
              <span className="text-blue-600">
                {approvedEndBalance.toLocaleString()}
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

export default FeedDealerLedgerIndex;
