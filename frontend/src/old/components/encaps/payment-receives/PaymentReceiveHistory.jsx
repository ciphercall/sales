import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService.js";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService.js";

const PAYMENT_MODE_MAP = {
  1: "Cash",
  2: "Online Banking",
  3: "Online Transfer",
  4: "Mobile Banking",
  5: "Pay Order",
  6: "Check",
  7: "DD",
  8: "TT",
};

const STATUS_MAP = {
  0: { label: "Pending", cls: "text-yellow-600 dark:text-yellow-400" },
  1: { label: "Approved", cls: "text-green-600 dark:text-green-400" },
  2: { label: "Rejected", cls: "text-red-600 dark:text-red-400" },
};

// Type-specific config: labels, empty text, default voucher label, service call
const TYPE_CONFIG = {
  received: {
    title: "Receive History",
    emptyHint:
      "‘Payment For’ এবং ‘Receiver’ নির্বাচন করলে সংশ্লিষ্ট সর্বশেষ ১০টি পেমেন্ট প্রদর্শিত হবে।",
    receiverLabel: "Receiver",
    defaultVoucher: "Payment Receive",
    fetch: ({ paymentFor, chartOfHeadId, companyId }) =>
      new PaymentReceiveInfoService().getLast10ByForAndHead({
        paymentFor,
        chartOfHeadId,
        companyId: companyId || undefined,
      }),
  },
  payable: {
    title: "Payable History",
    emptyHint:
      "‘Payment For’ এবং ‘Payee’ নির্বাচন করলে সংশ্লিষ্ট সর্বশেষ ১০টি পেমেন্ট প্রদর্শিত হবে।",
    receiverLabel: "Payee",
    defaultVoucher: "Payment Payable",
    fetch: ({ paymentFor, chartOfHeadId, companyId }) =>
      new PaymentPayableInfoService().getLast10ByPayAndHead({
        paymentFor,
        chartOfHeadId,
        companyId: companyId || undefined,
      }),
  },
};

const formatAmount = (v) => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return "0.00";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const PaymentReceiveHistory = ({
  paymentFor,
  chartOfHeadId,
  companyId,
  type,
}) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  const config = TYPE_CONFIG[type];

  const canLoad = useMemo(() => {
    return (
      !!config &&
      String(paymentFor || "").trim() !== "" &&
      String(chartOfHeadId || "").trim() !== ""
    );
  }, [config, paymentFor, chartOfHeadId]);

  useEffect(() => {
    if (!config) {
      // Unknown/missing type prop — fail loudly in dev instead of silently no-op-ing
      console.warn(
        `PaymentReceiveHistory: unsupported type="${type}". Expected "received" or "payable".`,
      );
      setRows([]);
      return;
    }

    const fetchHistory = async () => {
      if (!canLoad) {
        setRows([]);
        return;
      }

      setLoading(true);
      try {
        const data = await config.fetch({
          paymentFor,
          chartOfHeadId,
          companyId,
        });
        setRows(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(err);
        toast.error("Failed to load payment history!");
        setRows([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [canLoad, paymentFor, chartOfHeadId, companyId, type]);

  if (!config) return null;

  console.log("date", rows);

  return (
    <div className="w-full rounded-lg border border-gray-400 p-3 py-5 shadow-xl dark:border-blue-500 lg:w-[25%]">
      <style>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <div className="flex items-center justify-between">
        <h5>{config.title}</h5>
        {loading ? (
          <span className="text-xs text-gray-500">Loading...</span>
        ) : null}
      </div>

      {!canLoad ? (
        <div className="mt-4 rounded border border-dashed border-gray-400 p-3 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          {config.emptyHint}
        </div>
      ) : (
        <ol className="scrollbar-hide relative mt-6 h-[calc(100vh-100px)] overflow-y-auto border-s border-gray-300 dark:border-gray-700">
          {rows?.length ? (
            rows.map((item) => {
              const d =
                item?.recDate || item?.paidDate
                  ? dayjs(item.recDate || item?.paidDate).format("DD MMM, YYYY")
                  : "-";
              const modeName =
                PAYMENT_MODE_MAP[item?.paymentMode] || item?.paymentMode || "-";
              const voucher = item?.voucherNo || config.defaultVoucher;
              const payFor =
                item?.paymentforname || item?.paymentForName || "Payment";
              const otherPartyName =
                item?.chartofheadname ||
                item?.payername ||
                item?.payeename ||
                "-";

              const st = STATUS_MAP[item?.status] || {
                label: String(item?.status ?? "-"),
                cls: "text-gray-600 dark:text-gray-400",
              };

              return (
                <li key={item?.id} className="mb-6 ms-4">
                  <div className="absolute -start-1.5 mt-1.5 h-3 w-3 rounded-full border border-white bg-gray-300 dark:border-gray-900 dark:bg-gray-700" />

                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <time className="mb-1 block text-sm font-normal leading-none text-gray-500 dark:text-gray-500">
                        {d}
                      </time>

                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {payFor}
                          </h3>
                          <h3 className="mt-1 truncate text-sm font-semibold text-blue-900 dark:text-white">
                            {voucher}
                          </h3>
                        </div>

                        <p className="shrink-0 text-sm font-semibold text-green-600 dark:text-green-400">
                          ৳ {formatAmount(item?.amount)}
                        </p>
                      </div>

                      <div className="mt-2 grid grid-cols-[74px_1fr] gap-x-2 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
                        <span className="font-medium text-gray-600 dark:text-gray-300">
                          {config.receiverLabel}
                        </span>
                        <span
                          className="whitespace-normal break-words"
                          title={otherPartyName}
                        >
                          {otherPartyName}
                        </span>

                        <span className="font-medium text-gray-600 dark:text-gray-300">
                          Mode
                        </span>
                        <span
                          className="whitespace-normal break-words"
                          title={`${modeName}${
                            item?.bankname
                              ? ` - ${item.bankname}`
                              : item?.shortname
                                ? ` - ${item.shortname}`
                                : ""
                          }`}
                        >
                          {modeName}
                          {item?.shortname
                            ? ` - ${item.shortname}`
                            : item?.bankname
                              ? ` - ${item.bankname}`
                              : ""}
                        </span>

                        <span className="font-medium text-gray-600 dark:text-gray-300">
                          Ref
                        </span>
                        <span
                          className="whitespace-normal break-words"
                          title={`${item?.ref || "-"} | Trx: ${item?.trxId || "-"}`}
                        >
                          {item?.ref || "-"}
                          {item?.trxId ? ` | Trx: ${item.trxId}` : ""}
                        </span>

                        {item?.checkNo || item?.checkDate ? (
                          <>
                            <span className="font-medium text-gray-600 dark:text-gray-300">
                              Check
                            </span>
                            <span className="whitespace-normal break-words">
                              {item?.checkNo ? `${item.checkNo}` : "-"}
                              {" | "}
                              {item?.checkDate
                                ? dayjs(item.checkDate).format("DD MMM, YYYY")
                                : "-"}
                            </span>
                          </>
                        ) : null}

                        <span className="font-medium text-gray-600 dark:text-gray-300">
                          C By
                        </span>
                        <span
                          className="whitespace-normal break-words"
                          title={item?.createdbyname || ""}
                        >
                          {item?.createdbyname || "-"}
                        </span>

                        <span className="font-medium text-gray-600 dark:text-gray-300">
                          A By
                        </span>
                        <span
                          className="whitespace-normal break-words"
                          title={item?.appbyname || ""}
                        >
                          {item?.appbyname || "-"}
                        </span>
                      </div>

                      <div className="mt-2 text-xs">
                        <span className={`font-semibold ${st.cls}`}>
                          Status: {st.label}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })
          ) : (
            <li className="ms-4 mt-4 text-sm text-gray-500 dark:text-gray-400">
              No history found.
            </li>
          )}
        </ol>
      )}
    </div>
  );
};

export default PaymentReceiveHistory;
