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
// specific components
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import LbOrderService from "@/services/LbOrderService";

const COMPANY_OPTIONS = [
  { value: "all", label: "All" },
  { value: 3, label: "Demo Trading Ltd." },
  { value: 7, label: "Fair Farms" },
];
const BIRD_OPTION_ALL = { value: "all", label: "All", order: 1 };
const BIRD_OPTION_LIVE = { value: 2, label: "Live Bird", order: 2 };
const BIRD_OPTION_CULL = { value: 3, label: "Cull Bird", order: 3 };

const PermissionOptionRegister = ({ option, setOptions }) => {
  useEffect(() => {
    setOptions((prev) => {
      const exists = prev.some((item) => item.value === option.value);

      if (exists) return prev;

      return [...prev, option].sort((a, b) => a.order - b.order);
    });

    return () => {
      setOptions((prev) => prev.filter((item) => item.value !== option.value));
    };
  }, [option, setOptions]);

  return null;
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
    // =========================
    // Live Bird Sale
    // =========================
    case "lbsalesdelivery":
    case "lbsalesorder":

    // =========================
    // Cull Bird Sale
    // =========================
    case "cullbirdsalesdelivery":
    case "cullbirdsalesorder":
      return `/lb-order-invoice?id=${voucherRecordId}`;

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
    // Live Bird Return
    // =========================
    case "lbsalesreturn":
      return `/lb-sales-return-details/${voucherRecordId}`;

    // =========================
    // Cull Bird Return
    // =========================
    case "cullbirdsalesreturn":
      return `/lb-sales-return-details/${voucherRecordId}`;

    default:
      return null;
  }
};

const LbDealerLedgerIndex = () => {
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
    pendingReportData: [],
  });
  const [heads, setHeads] = useState([]);
  const [head, setHead] = useState(null);

  const [birdCategoryOptions, setBirdCategoryOptions] = useState([]);
  const [categoryOpt, setCategoryOpt] = useState(null);

  const [fromDate, setStart] = useState(null);
  const [toDate, setEnd] = useState(dayjs());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [companyOpt, setCompanyOpt] = useState(COMPANY_OPTIONS[0]);
  const dispatch = useDispatch();

  const handleLbVoucherClick = async (event, item) => {
    const voucherType = String(item?.voucherType || "")
      .replace(/\s+/g, "")
      .toLowerCase();

    /*
    |--------------------------------------------------------------------------
    | Only Delivered Live / Cull Bird Order
    |--------------------------------------------------------------------------
    */
    const isDeliveredOrder = [
      "lbsalesdelivery",
      "cullbirdsalesdelivery",
    ].includes(voucherType);

    /*
    |--------------------------------------------------------------------------
    | PaymentReceive / Journal / Return
    |--------------------------------------------------------------------------
    */
    if (!isDeliveredOrder) {
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Stop default wrong voucher ID URL
    |--------------------------------------------------------------------------
    */
    event.preventDefault();

    /*
    |--------------------------------------------------------------------------
    | Open blank tab immediately
    |--------------------------------------------------------------------------
    */
    const invoiceTab = window.open("", "_blank");

    try {
      /*
      |--------------------------------------------------------------------------
      | Voucher No
      |--------------------------------------------------------------------------
      */
      const voucherNo = String(item?.voucherNo || "").trim();

      if (!voucherNo) {
        invoiceTab?.close();

        toast.error("Invalid voucher number!");

        return;
      }

      /*
      |--------------------------------------------------------------------------
      | Search actual LB Order by Voucher / feedId
      |--------------------------------------------------------------------------
      */
      const response = await new LbOrderService().getAll(
        voucherNo, // feedId
        "", // dealer
        "", // booking
        "", // salesPoint
        "", // salesPerson
        "", // category
        "", // childCategory
        "", // product
        "delivered", // status
        "", // start date
        "", // end date
        1, // page
        10, // limit
      );

      /*
      |--------------------------------------------------------------------------
      | Order List
      |--------------------------------------------------------------------------
      */
      const orders = Array.isArray(response?.mergedData)
        ? response.mergedData
        : [];

      /*
      |--------------------------------------------------------------------------
      | Find exact voucher
      |--------------------------------------------------------------------------
      */
      const order = orders.find(
        (row) =>
          String(row?.feedId ?? row?.birdId ?? row?.voucherNo ?? "").trim() ===
          voucherNo,
      );

      /*
      |--------------------------------------------------------------------------
      | Order not found
      |--------------------------------------------------------------------------
      */
      if (!order?.id) {
        invoiceTab?.close();

        toast.error("Delivered Live/Cull Bird order not found!");

        return;
      }

      /*
      |--------------------------------------------------------------------------
      | Sector Normalize
      |--------------------------------------------------------------------------
      */
      const sectorObj =
        order?.sector && typeof order.sector === "object" ? order.sector : null;

      /*
      |--------------------------------------------------------------------------
      | Transport Info Normalize
      |--------------------------------------------------------------------------
      */
      let transportText = "";

      if (
        order?.outTransportInfo &&
        typeof order.outTransportInfo === "object"
      ) {
        const transportSource =
          order?.outTransportInfo?.original &&
          typeof order.outTransportInfo.original === "object"
            ? order.outTransportInfo.original
            : order.outTransportInfo;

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
        transportText = order?.outTransportInfo || "";
      }

      /*
      |--------------------------------------------------------------------------
      | Normalize Company
      |--------------------------------------------------------------------------
      */
      const companyData =
        order?.company && typeof order.company === "object"
          ? order.company
          : order?.company;

      /*
      |--------------------------------------------------------------------------
      | Final Invoice Data
      |--------------------------------------------------------------------------
      */
      const invoiceData = {
        ...order,

        /*
        |--------------------------------------------------------------------------
        | Important:
        | sector must be string
        |--------------------------------------------------------------------------
        */
        sector:
          sectorObj?.name ||
          (typeof order?.sector === "string" ? order.sector : ""),

        /*
        |--------------------------------------------------------------------------
        | Depot / Sector description
        |--------------------------------------------------------------------------
        */
        description: order?.description || sectorObj?.description || "",

        /*
        |--------------------------------------------------------------------------
        | Transport must be string
        |--------------------------------------------------------------------------
        */
        outTransportInfo: transportText,

        /*
        |--------------------------------------------------------------------------
        | Keep Company
        |--------------------------------------------------------------------------
        */
        company: companyData,
      };

      /*
      |--------------------------------------------------------------------------
      | Save same key used by LiveBirdOrderInvoice
      |--------------------------------------------------------------------------
      */
      localStorage.setItem("lbOrder", JSON.stringify(invoiceData));

      const invoiceUrl = `/lb-order-invoice?id=${order.id}`;

      /*
      |--------------------------------------------------------------------------
      | Open Invoice
      |--------------------------------------------------------------------------
      */
      if (invoiceTab) {
        invoiceTab.location.href = invoiceUrl;
      } else {
        window.open(invoiceUrl, "_blank");
      }
    } catch (error) {
      /*
      |--------------------------------------------------------------------------
      | Error
      |--------------------------------------------------------------------------
      */
      invoiceTab?.close();

      console.error("Failed to open Live/Cull Bird invoice:", error);

      toast.error("Failed to load Live/Cull Bird invoice!");
    }
  };

  async function getSupplements(selectedCategoryId = "all") {
    try {
      const sendCategoryId =
        selectedCategoryId && selectedCategoryId !== "all"
          ? selectedCategoryId
          : "";
      const headData = await new AccountLedgerNameService().getLbDLedgerNames(
        sendCategoryId,
      );
      const ahds = headData?.map((ahd) => ({
        label: `${ahd?.name} ${
          ahd?.dealerGroup ? `(${ahd?.dealerGroup})` : ""
        }`,
        value: ahd?.id,
        dealerId: ahd?.dealerId,
        dealerGroup: ahd?.dealerGroup,
        saleCategoryId: ahd?.saleCategoryId,
      }));
      setHeads(ahds || []);
    } catch (err) {
      toast.error("Failed to load ChartOfHeads!");
      console.error(err);
    }
  }

  async function getData(
    selectedHeadId,
    selectedFromDate,
    selectedToDate,
    selectedCompanyId,
    selectedCategoryId,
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

        // all হলে null যাবে, backend তখন [3,7] ধরবে
        companyId:
          selectedCompanyId && selectedCompanyId !== "all"
            ? Number(selectedCompanyId)
            : null,

        // all হলে null যাবে, backend তখন Live + Cull দুইটাই ধরবে
        categoryId:
          selectedCategoryId && selectedCategoryId !== "all"
            ? Number(selectedCategoryId)
            : null,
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
        categoryId: data?.categoryId || null,
      });
    } catch (err) {
      setError("Failed to load ledger data. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    // getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  /*
  |--------------------------------------------------------------------------
  | Permission wise default Bird Type set
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    if (!birdCategoryOptions.length) {
      setCategoryOpt(null);
      setHeads([]);
      setHead(null);
      return;
    }

    const selectedExists = birdCategoryOptions.some(
      (item) => item.value === categoryOpt?.value,
    );

    if (!selectedExists) {
      setCategoryOpt(birdCategoryOptions[0]);
    }
  }, [birdCategoryOptions, categoryOpt?.value]);

  /*
  |--------------------------------------------------------------------------
  | Bird Type change hole ledger dropdown reload
  |--------------------------------------------------------------------------
  */
  useEffect(() => {
    if (!categoryOpt) return;

    getSupplements(categoryOpt?.value);
    setHead(null);
  }, [categoryOpt?.value]);

  return (
    <div>
      {/* Permission wise dropdown option register */}
      <Renderer permissions={[permissions.liveBirdDelLedger.all]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_ALL}
          setOptions={setBirdCategoryOptions}
        />
      </Renderer>

      <Renderer permissions={[permissions.liveBirdDelLedger.live]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_LIVE}
          setOptions={setBirdCategoryOptions}
        />
      </Renderer>

      <Renderer permissions={[permissions.liveBirdDelLedger.cull]}>
        <PermissionOptionRegister
          option={BIRD_OPTION_CULL}
          setOptions={setBirdCategoryOptions}
        />
      </Renderer>
      <h5>Live & Cull Bird Dealer Ledger</h5>
      <SearchFilterCard className="my-4 grid grid-cols-1 gap-3 p-4 md:grid-cols-5">
        <div>
          <label>Bird Type</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={categoryOpt}
            options={birdCategoryOptions}
            onChange={(selected) =>
              setCategoryOpt(selected || birdCategoryOptions[0] || null)
            }
            placeholder="Select Bird Type"
            isDisabled={!birdCategoryOptions.length}
          />

          {!birdCategoryOptions.length && (
            <p className="mt-1 text-xs text-red-500">
              You do not have permission for this ledger.
            </p>
          )}
        </div>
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
          <label>Company</label>
          <ReactSelect
            className="react-select"
            classNamePrefix="select"
            value={companyOpt}
            options={COMPANY_OPTIONS}
            onChange={setCompanyOpt}
            placeholder="Select Company"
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
              getData(
                head?.value,
                fromDate,
                toDate,
                companyOpt?.value,
                categoryOpt?.value,
              )
            }
          >
            Load Data
          </Button>
        </div>
      </SearchFilterCard>
      {/*  */}
      <div className="my-2 flex justify-end">
        <Link
          to={`/_print/lb-del-ledger-print?selectedHeadId=${
            head?.value || ""
          }&fromDate=${dayjs(fromDate).format("YYYY-MM-DD")}&toDate=${dayjs(
            toDate,
          ).format("YYYY-MM-DD")}&companyId=${
            companyOpt?.value === "all" ? "" : companyOpt?.value || ""
          }&categoryId=${
            categoryOpt?.value === "all" ? "" : categoryOpt?.value || ""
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

                      {/* Voucher No */}
                      <td className="whitespace-nowrap border border-gray-300 p-2 text-center">
                        {getVoucherDetailsLink(item) ? (
                          <Link
                            to={getVoucherDetailsLink(item)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(event) =>
                              handleLbVoucherClick(event, item)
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
                12;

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
      {/* ============================= */}
      {/* Pending Sale / Payment */}
      {/* ============================= */}

      {ledgerData?.pendingReportData?.length > 0 ? (
        <div className="mt-6">
          <div className="text-md mb-2 text-center font-semibold">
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
          | BF
          |--------------------------------------------------------------------------
          */
                rows.push(
                  <tr key="pending-bf">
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
                  const debit = Number(item?.debit || 0);
                  const credit = Number(item?.credit || 0);

                  runningBalance += debit - credit;

                  totalDebit += debit;
                  totalCredit += credit;

                  const isPaymentReceive =
                    String(item?.voucherType || "")
                      .replace(/\s+/g, "")
                      .toLowerCase() === "paymentreceive";

                  rows.push(
                    <tr key={`pending-${item.id}-${index}`}>
                      {/* SN */}
                      <td className="border border-gray-300 p-2 text-center">
                        {index + 1}
                      </td>

                      {/* ID */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item.chartOfHeadId}
                      </td>

                      {/* Company */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item.nameEn}
                      </td>

                      {/* D/B Name + Details */}
                      <td className="border border-gray-300 p-2 text-center">
                        <span className="text-md font-bold">{item.name}</span>

                        <br />

                        {/* Payment Receive */}
                        {isPaymentReceive ? (
                          item?.paymentLines?.length > 0 ? (
                            item.paymentLines.map((payment, i) => (
                              <div key={`payment-${i}`} className="text-sm">
                                {payment?.shortName || payment?.bankName || "—"}
                                {" — "}
                                {Number(payment?.amount || 0).toLocaleString()}
                              </div>
                            ))
                          ) : (
                            <span className="text-sm text-gray-500">—</span>
                          )
                        ) : item?.salesOrderDetails?.length > 0 ? (
                          /*
                    |--------------------------------------------------------------------------
                    | Live/Cull Bird Pending Sale Products
                    |--------------------------------------------------------------------------
                    */
                          item.salesOrderDetails.map((detail, i) => {
                            const qty = Number(detail?.displayQty ?? 0);

                            const price = Number(detail?.salePrice ?? 0);

                            const line = qty * price;

                            return (
                              <div
                                key={`pending-product-${i}`}
                                className="text-sm"
                              >
                                {detail?.productName || "Product"}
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
                          <span className="text-sm text-gray-500">—</span>
                        )}
                      </td>

                      {/* Voucher No */}
                      {/* <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {item.voucherNo}
                      </td> */}

                      {/* Voucher No */}
                      <td className="border border-gray-300 p-2 text-center">
                        {getVoucherDetailsLink(item) ? (
                          <Link
                            to={getVoucherDetailsLink(item)}
                            target="_blank"
                            rel="noopener noreferrer"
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
                        {item.voucherType}
                      </td>

                      {/* Voucher Date */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item.voucherDate}
                      </td>

                      {/* Debit */}
                      <td className="border border-gray-300 p-2 text-center">
                        {debit.toLocaleString()}
                      </td>

                      {/* Credit */}
                      <td className="border border-gray-300 p-2 text-center">
                        {credit.toLocaleString()}
                      </td>

                      {/* Running Balance */}
                      <td className="border border-gray-300 p-2 text-center text-blue-600">
                        {runningBalance.toLocaleString()}
                      </td>

                      {/* Note */}
                      <td className="border border-gray-300 p-2 text-center">
                        {item.note}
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
      ) : (
        <p className="mt-4">No pending data available.</p>
      )}
    </div>
  );
};

export default LbDealerLedgerIndex;
