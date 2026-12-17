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
import DeliveryDetailsModal from "../chicks-sales/DeliveryDetailsModal";
import ChicksSaleService from "@/services/ChicksSaleService.js";

const TYPE_OPTIONS = [
  { value: "chicks", label: "Chicks" },
  { value: "feed", label: "Feed" },
  { value: "all", label: "Feed & Chicks" },
];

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
    case "paymentreceive":
      return `/details-pr-info/${voucherRecordId}`;

    case "journalentry":
      return `/details-jr-entries/${voucherRecordId}`;

    case "chickssalesreturn":
      return `/cs-return-details/${voucherRecordId}`;

    default:
      return null;
  }
};

const ChicksDealerLedgerIndex = () => {
  const [ledgerData, setLedgerData] = useState({
    dealer: null,
    closingBalance: 0,
    previousBalance: 0,
    previousBalances: { feed: 0, chicks: 0, total: 0 },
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

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const dispatch = useDispatch();

  async function getSupplements() {
    try {
      const headData =
        await new AccountLedgerNameService().getChicksDLedgerNames();
      const ahds = headData?.map((ahd) => ({
        label: `${ahd?.name} (${ahd?.code})`,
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
        type: selectedType || "chicks",
      };

      const data = await new DealerLedgerService().chicksDealerLedgerReport(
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

  const nf = (n) => Number(n || 0).toLocaleString();

  const isPaymentReceive = (it) =>
    /^PRI/i.test(String(it?.voucherNo || "")) ||
    /paymentrecei?ve/i.test(String(it?.voucherType || ""));

  //
  const openChicksSalesOrderModal = async (item) => {
    const orderId =
      item?.salesOrderDetails?.[0]?.salesOrderId ||
      getVoucherRecordId(item?.voucherNo);

    if (!orderId) {
      toast.error("Chicks Sales Order ID পাওয়া যায়নি");
      return;
    }

    try {
      const response = await new ChicksSaleService().getOne(orderId);
      const order = response?.data || response;

      const modalRow = {
        id: order.id,
        saleId: order.chicksId,
        sector: order.sector?.name || "",
        deliveryDate: order.invoiceDate,
        totalAmount: order.totalAmount,
        dueAmount: order.dueAmount,
        paymentType: order.paymentType,
        paymentStatus: order.paymentStatus,
        transportCost: order.transportCost,
        othersCost: order.othersCost,
        discount: order.discount,
        fDiscount: order.fDiscount,
        vat: order.vat,
        cZone: order.cZone?.zoneName || "",

        mainDelivery: {
          dealer: {
            id: order.dealer?.id,
            tradeName: order.dealer?.tradeName,
            phone: order.dealer?.phone,
          },

          dAddress: order.dealer?.zoneName || "",

          delivery_details: (order.chicks_details || []).map((detail) => ({
            product: detail.product,
            sQty: detail.saleQty,
            recQty: detail.dQty,
            dQty: detail.dQty,
            salePrice: detail.salePrice,
            invoiceName: detail.invoiceName,
            batchNo: detail.batchNo,
          })),
        },
      };

      setSelectedRow(modalRow);
      setIsModalOpen(true);
    } catch (error) {
      console.error(error);
      toast.error("Chicks Sales Order details load করা যায়নি");
    }
  };
  //

  //  Reusable renderer for Approved/Pending (same columns)
  const renderLedgerTable = (rowsData, opts = {}) => {
    const title = opts?.title || "";
    const showBF = opts?.showBF ?? true;
    const startingBalance = Number(opts?.startingBalance || 0);

    if (!Array.isArray(rowsData) || rowsData.length === 0) return null;

    return (
      <div className="mt-6">
        {title ? (
          <div className="text-md mb-2 text-center font-semibold">{title}</div>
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
                  <tr key="bf-initial">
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
                const debit = Number(item.debit) || 0;
                const credit = Number(item.credit) || 0;

                const voucherDetailsLink = getVoucherDetailsLink(item);

                const openInNewTab = [
                  "paymentreceive",
                  "journalentry",
                  "chickssalesreturn",
                ].includes(
                  String(item?.voucherType || "")
                    .replace(/\s+/g, "")
                    .toLowerCase(),
                );

                const voucherType = String(item?.voucherType || "")
                  .replace(/\s+/g, "")
                  .toLowerCase();

                const isChicksSalesOrder = voucherType === "chickssalesorder";

                runningBalance += debit - credit;
                totalDebit += debit;
                totalCredit += credit;

                out.push(
                  <tr key={`${item.id}-${index}`}>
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
                      <span className="text-md text-center font-bold">
                        {item.name}
                      </span>
                      <br />

                      {isPaymentReceive(item) ? (
                        item.paymentLines?.length ? (
                          item.paymentLines.map((p, i) => (
                            <div key={i} className="text-sm">
                              {p.shortName || p.bankName || "—"} —{" "}
                              {nf(p.amount)}
                            </div>
                          ))
                        ) : (
                          <span className="text-sm text-gray-500">—</span>
                        )
                      ) : item.returnDetails?.length ? (
                        item.returnDetails.map((d, i) => {
                          const qty = Number(d.displayQty || 0);
                          const price = Number(d.salePrice || 0);
                          const line = qty * price;
                          const pname =
                            d.productName || d.shortName || "Product";
                          return (
                            <div key={`ret-${i}`} className="text-sm">
                              {pname} - {qty} × {price} = {nf(line)}
                            </div>
                          );
                        })
                      ) : item.salesOrderDetails?.length ? (
                        item.salesOrderDetails.map((d, i) => {
                          const qty = Number(d.displayQty || 0);
                          const price = Number(d.salePrice || 0);
                          const line = qty * price;
                          const pname =
                            d.productName || d.shortName || "Product";
                          return (
                            <div key={`so-${i}`} className="text-sm">
                              {pname} - {qty} × {price} = {nf(line)}
                            </div>
                          );
                        })
                      ) : (
                        <span className="text-sm text-gray-500">—</span>
                      )}
                    </td>

                    {/* <td className="border border-gray-300 p-2 text-center text-blue-600">
                      {item.voucherNo}
                    </td> */}
                    <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
                      {isChicksSalesOrder ? (
                        <button
                          type="button"
                          onClick={() => openChicksSalesOrderModal(item)}
                          className="font-medium text-blue-600 transition hover:text-blue-800 hover:underline dark:text-blue-500 dark:hover:text-blue-300"
                        >
                          {item.voucherNo}
                        </button>
                      ) : voucherDetailsLink ? (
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
                    <td className="border border-gray-300 p-2 text-center">
                      {item.voucherType}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {item.voucherDate}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {debit.toLocaleString()}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {credit.toLocaleString()}
                    </td>
                    <td className="border border-gray-300 p-2 text-center text-blue-600">
                      {runningBalance.toLocaleString()}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      {item.note}
                    </td>
                  </tr>,
                );
              });

              out.push(
                <tr key="total">
                  <td
                    colSpan="7"
                    className="border border-gray-300 p-2 text-right font-semibold"
                  >
                    Total
                  </td>
                  <td className="border border-gray-300 p-2 text-center font-semibold">
                    {totalDebit.toLocaleString()}
                  </td>
                  <td className="border border-gray-300 p-2 text-center font-semibold">
                    {totalCredit.toLocaleString()}
                  </td>
                  <td className="border border-gray-300 p-2 text-center font-semibold">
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
    );
  };

  // =========================
  //  Final Balance Calculation
  // =========================
  const t = typeOpt?.value || "chicks";

  const approvedBF =
    t === "all"
      ? Number(ledgerData?.previousBalances?.total || 0)
      : Number(ledgerData?.previousBalance || 0);

  const approvedSum = calcTotals(ledgerData?.reportData || [], approvedBF);

  // pending BF always 0 (as you wanted)
  const pendingSum = calcTotals(ledgerData?.pendingReportData || [], 0);

  //  Final = ApprovedEnd - PendingNet
  // const finalBalance = approvedSum.endBalance - pendingSum.net;

  //  Final = ApprovedEnd + PendingNet
  const finalBalance = approvedSum.endBalance + pendingSum.net;

  const safeFrom = fromDate ? dayjs(fromDate).format("YYYY-MM-DD") : "";
  const safeTo = toDate ? dayjs(toDate).format("YYYY-MM-DD") : "";

  const hasApproved = (ledgerData?.reportData?.length || 0) > 0;
  const hasPending = (ledgerData?.pendingReportData?.length || 0) > 0;

  return (
    <div>
      <h4>Chicks Dealer Ledger</h4>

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
            onClick={() =>
              getData(head?.value, fromDate, toDate, typeOpt?.value)
            }
          >
            Load Data
          </Button>
        </div>
      </SearchFilterCard>

      {/* Print */}
      {/* <div className="my-2 flex justify-end">
        <Link
          to={`/_print/ch-del-ledger-print?selectedHeadId=${
            head?.value || ""
          }&fromDate=${safeFrom}&toDate=${safeTo}&type=${typeOpt?.value || "chicks"}`}
        >
          <Button
            text="Print Dealer Ledger"
            icon="heroicons:printer"
            className="btn-sm bg-success-500"
            textColor="text-black"
          />
        </Link>
      </div> */}

      {/*  */}
      <div className="my-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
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
                {Number(ledgerData?.closingBalance || 0).toLocaleString()}
              </span>
            </div>
          </div>
        ) : (
          <div />
        )}

        <Link
          to={`/_print/ch-del-ledger-print?selectedHeadId=${
            head?.value || ""
          }&fromDate=${safeFrom}&toDate=${safeTo}&type=${typeOpt?.value || "chicks"}`}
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
      {/* error */}
      {error && <p className="text-red-500">{error}</p>}

      {/* all type previous badges */}
      {(() => {
        const prevFeed = Number(ledgerData?.previousBalances?.feed || 0);
        const prevChicks = Number(ledgerData?.previousBalances?.chicks || 0);
        const prevTotal = Number(ledgerData?.previousBalances?.total || 0);

        if ((typeOpt?.value || "chicks") !== "all") return null;

        return (
          <div className="my-2 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center rounded-md border border-blue-300 bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
              Previous Balance (Feed): {prevFeed.toLocaleString()}
            </span>
            <span className="inline-flex items-center rounded-md border border-amber-300 bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
              Previous Balance (Chicks): {prevChicks.toLocaleString()}
            </span>
            <span className="inline-flex items-center rounded-md border border-gray-300 bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
              Starting Balance (Total): {prevTotal.toLocaleString()}
            </span>
          </div>
        );
      })()}

      {/* keep your previous line */}
      <h6>Previous Balance: {Number(ledgerData?.previousBalance || 0)}</h6>

      {/*  Approved Table */}
      {hasApproved ? (
        renderLedgerTable(ledgerData.reportData, {
          title: "",
          showBF: true,
          startingBalance: approvedBF,
        })
      ) : (
        <p>No approved data available.</p>
      )}

      {/*  Pending Table */}
      {hasPending ? (
        renderLedgerTable(ledgerData.pendingReportData, {
          title: "Pending Sale / Payment",
          showBF: true,
          startingBalance: 0,
        })
      ) : (
        <p className="mt-4">No pending data available.</p>
      )}

      {/*  Final Balance Summary (Approved - PendingNet) */}
      {(hasApproved || hasPending) && (
        <div className="mt-4 rounded-xl border border-gray-300 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold">
              Approved End Balance:{" "}
              <span className="text-blue-600">
                {approvedSum.endBalance.toLocaleString()}
              </span>
            </div>

            <div className="text-sm font-semibold">
              Pending Net (Debit - Credit):{" "}
              <span className="text-orange-600">
                {pendingSum.net.toLocaleString()}
              </span>
            </div>

            {/* <div className="text-base font-bold">
              Final Balance (Approved - Pending):{" "}
              <span className="text-green-600">
                {finalBalance.toLocaleString()}
              </span>
            </div> */}
            <div className="text-base font-bold">
              {/* Final Balance (Approved - Pending):{" "} */}
              Final Balance:{" "}
              <span className="text-green-600">
                {finalBalance.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
      {/*  */}
      {isModalOpen && selectedRow && (
        <DeliveryDetailsModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedRow(null);
          }}
          row={selectedRow}
        />
      )}
    </div>
  );
};

export default ChicksDealerLedgerIndex;
