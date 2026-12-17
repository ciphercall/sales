import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import dayjs from "dayjs";
import FeedOrderService from "@/services/FeedOrderService.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import { sectorLabel } from "@/services/SectorService.js";
const PrintFeedOrder = () => {
  const [feedorders, setFeedOrders] = useState([]);
  const [searchParams] = useSearchParams();
  const [returns, setReturns] = useState({}); // Initialize returns as an object
  const fetchSalesOrders = async (params = null) => {
    try {
      const page = 1;
      const limit = 10000;
      const data = await new FeedOrderService().getAll(
        params?.get("feedId"),
        params?.get("filterZone"),
        params?.get("filterDealer"),
        params?.get("filterBooking"),
        params?.get("filterSalesPoint"),
        params?.get("filterSalesPerson"),
        params?.get("filterChildCategory"),
        params?.get("filterProduct"),
        params?.get("filterStatus"),
        params?.get("start"),
        params?.get("end"),
        page,
        limit,
      );
      console.log("Data from FeedOrderService:", data);
      setFeedOrders(data.mergedData);
      setReturns(data.returns || {});
    } catch (error) {
      console.error("Failed to fetch feed orders:", error);
    }
  };
  const handlePrint = () => {
    window.print();
  };
  useEffect(() => {
    fetchSalesOrders(searchParams);
  }, [searchParams]);
  console.log("Final returns data before render:", returns);
  // return total
  const toNum = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  };
  const fmt2 = (v) => toNum(v).toFixed(2);
  const fmtMoney = (v) =>
    toNum(v).toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const fmtQty = (v) =>
    toNum(v).toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  // row-level return qty (bag / kg)
  const getReturnBag = (ret) => toNum(ret?.rBagQty ?? ret?.return_bag_qty ?? 0);
  const getReturnKg = (ret) => toNum(ret?.rQty ?? ret?.return_qty ?? 0);
  // row-level return amount
  const getReturnAmount = (ret) => {
    if (ret?.return_amount !== undefined && ret?.return_amount !== null) {
      return toNum(ret.return_amount);
    }
    if (
      ret?.totalReturnAmount !== undefined &&
      ret?.totalReturnAmount !== null
    ) {
      return toNum(ret.totalReturnAmount);
    }
    return getReturnKg(ret) * toNum(ret?.salePrice ?? ret?.sale_price ?? 0);
  };
  const getGroupReturnSummary = (arr = []) =>
    arr.reduce(
      (acc, ret) => {
        acc.amount += getReturnAmount(ret);
        acc.bag += getReturnBag(ret);
        acc.kg += getReturnKg(ret);
        return acc;
      },
      { amount: 0, bag: 0, kg: 0 },
    );
  const salesReturnSummary = useMemo(() => {
    if (!returns || typeof returns !== "object") {
      return { amount: 0, bag: 0, kg: 0 };
    }
    return Object.values(returns).reduce(
      (acc, arr) => {
        if (!Array.isArray(arr)) return acc;
        const g = getGroupReturnSummary(arr);
        acc.amount += g.amount;
        acc.bag += g.bag;
        acc.kg += g.kg;
        return acc;
      },
      { amount: 0, bag: 0, kg: 0 },
    );
  }, [returns]);
  //
  //returnSplitSummary
  // Return breakdown: previous-sales return vs current-range-sales return
  const returnSplitSummary = useMemo(() => {
    const s = searchParams.get("start");
    const e = searchParams.get("end");
    const startD = dayjs(s).startOf("day");
    const endD = dayjs(e).endOf("day");
    const out = {
      prev: { amount: 0, bag: 0, kg: 0 }, // invoiceDate < start
      curr: { amount: 0, bag: 0, kg: 0 }, // invoiceDate within range
      unknown: { amount: 0, bag: 0, kg: 0 }, // invoiceDate invalid/other
    };
    if (!returns || typeof returns !== "object") return out;
    Object.values(returns).forEach((arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((ret) => {
        const inv = dayjs(ret?.invoiceDate);
        const bag = getReturnBag(ret);
        const kg = getReturnKg(ret);
        const amount = getReturnAmount(ret);
        if (!inv.isValid()) {
          out.unknown.bag += bag;
          out.unknown.kg += kg;
          out.unknown.amount += amount;
          return;
        }
        if (inv.isBefore(startD)) {
          out.prev.bag += bag;
          out.prev.kg += kg;
          out.prev.amount += amount;
          return;
        }
        if (
          inv.isSame(startD) ||
          (inv.isAfter(startD) && inv.isBefore(endD)) ||
          inv.isSame(endD)
        ) {
          out.curr.bag += bag;
          out.curr.kg += kg;
          out.curr.amount += amount;
          return;
        }
        // invoiceDate > end
        out.unknown.bag += bag;
        out.unknown.kg += kg;
        out.unknown.amount += amount;
      });
    });
    return out;
  }, [returns, searchParams]);
  // Current range Gross Sale (invoice range sales only, NO return subtraction)
  const salesGrossSummary = useMemo(() => {
    return (feedorders || []).reduce(
      (acc, sor) => {
        (sor?.feed_details || []).forEach((d) => {
          acc.bag += toNum(d?.bagQty);
          acc.kg += toNum(d?.qty);
          // amount by bagQty * salePrice
          acc.amount += toNum(d?.bagQty) * toNum(d?.salePrice);
        });
        return acc;
      },
      { bag: 0, kg: 0, amount: 0 },
    );
  }, [feedorders]);
  //  Net: current sales - current invoice returns
  const netCurrentInvoice = useMemo(() => {
    return {
      bag: toNum(salesGrossSummary.bag) - toNum(returnSplitSummary.curr.bag),
      kg: toNum(salesGrossSummary.kg) - toNum(returnSplitSummary.curr.kg),
      amount:
        toNum(salesGrossSummary.amount) - toNum(returnSplitSummary.curr.amount),
    };
  }, [salesGrossSummary, returnSplitSummary]);
  //  Net: current sales - (current invoice returns + previous invoice returns)
  const netMonthImpact = useMemo(() => {
    const totalPrevCurrBag =
      toNum(returnSplitSummary.curr.bag) + toNum(returnSplitSummary.prev.bag);
    const totalPrevCurrKg =
      toNum(returnSplitSummary.curr.kg) + toNum(returnSplitSummary.prev.kg);
    const totalPrevCurrAmt =
      toNum(returnSplitSummary.curr.amount) +
      toNum(returnSplitSummary.prev.amount);
    return {
      bag: toNum(salesGrossSummary.bag) - totalPrevCurrBag,
      kg: toNum(salesGrossSummary.kg) - totalPrevCurrKg,
      amount: toNum(salesGrossSummary.amount) - totalPrevCurrAmt,
    };
  }, [salesGrossSummary, returnSplitSummary]);
  //returnSplitSummary end
  // const groupedSalesDetails = feedorders.reduce((acc, sor) => {
  //   sor.feed_details?.forEach((detail) => {
  //     const productName = detail.product?.productName || "N/A";
  //     if (!acc[productName]) {
  //       acc[productName] = {
  //         qty: 0,
  //         bagQty: 0,
  //         totalPrice: 0,
  //         unit: detail.unit?.name || "N/A",
  //       };
  //     }
  //     acc[productName].qty += Number(detail.qty) || 0;
  //     acc[productName].bagQty += Number(detail.bagQty) || 0;
  //     acc[productName].totalPrice +=
  //       (Number(detail.qty) || 0) * (Number(detail.salePrice) || 0);
  //   });
  //   // Subtract return values
  //   sor.feed_returns?.forEach((ret) => {
  //     const productName = ret.product?.productName || "N/A";
  //     if (!acc[productName]) {
  //       acc[productName] = {
  //         qty: 0,
  //         bagQty: 0,
  //         totalPrice: 0,
  //         unit: ret.unit?.name || "N/A",
  //       };
  //     }
  //     acc[productName].qty -= Number(ret.return_qty) || 0;
  //     acc[productName].bagQty -= Number(ret.return_bag_qty) || 0;
  //     acc[productName].totalPrice -=
  //       (Number(ret.return_qty) || 0) * (Number(ret.sale_price) || 0);
  //   });
  //   return acc;
  // }, {});
  // new commission calculation
  const groupedSalesDetails = feedorders.reduce((acc, sor) => {
    sor.feed_details?.forEach((detail) => {
      const productName = detail.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          qty: 0,
          bagQty: 0,
          totalPrice: 0,
          totalIncentiveBalance: 0,
          minIncentivePrice: null,
          maxIncentivePrice: null,
          unit: detail.unit?.name || "N/A",
        };
      }
      const qty = Number(detail.qty) || 0;
      const bagQty = Number(detail.bagQty) || 0;
      const salePrice = Number(detail.salePrice) || 0;
      //const incentiveBalance = Number(detail.incentiveBalance) || salePrice;
      const incentiveBalance =
        detail.incentiveBalance != null
          ? Number(detail.incentiveBalance)
          : salePrice;
      // Minimum and maximum incentive-adjusted price per bag.
      // Keep Avg Inc and returns calculations unchanged.
      if (
        bagQty > 0 &&
        Number.isFinite(incentiveBalance) &&
        ((detail.incentiveBalance != null && detail.incentiveBalance !== "") ||
          (detail.salePrice != null && detail.salePrice !== ""))
      ) {
        const current = acc[productName];
        current.minIncentivePrice =
          current.minIncentivePrice == null
            ? incentiveBalance
            : Math.min(current.minIncentivePrice, incentiveBalance);
        current.maxIncentivePrice =
          current.maxIncentivePrice == null
            ? incentiveBalance
            : Math.max(current.maxIncentivePrice, incentiveBalance);
      }

      acc[productName].qty += qty;
      acc[productName].bagQty += bagQty;
      acc[productName].totalPrice += qty * salePrice;
      acc[productName].totalIncentiveBalance += bagQty * incentiveBalance;
    });
    sor.feed_returns?.forEach((ret) => {
      const productName = ret.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          qty: 0,
          bagQty: 0,
          totalPrice: 0,
          totalIncentiveBalance: 0,
          minIncentivePrice: null,
          maxIncentivePrice: null,
          unit: ret.unit?.name || "N/A",
        };
      }
      const returnQty = Number(ret.return_qty) || 0;
      const returnBagQty = Number(ret.return_bag_qty) || 0;
      const returnSalePrice = Number(ret.sale_price) || 0;
      const matchedDetail = sor.feed_details?.find(
        (d) => Number(d?.product?.id) === Number(ret?.product?.id),
      );
      const returnIncentiveBalance =
        Number(matchedDetail?.incentiveBalance) || 0;
      acc[productName].qty -= returnQty;
      acc[productName].bagQty -= returnBagQty;
      acc[productName].totalPrice -= returnQty * returnSalePrice;
      acc[productName].totalIncentiveBalance -=
        returnBagQty * returnIncentiveBalance;
    });
    return acc;
  }, {});
  // Calculating Total Quantity
  const overallTotalQty = Object.values(groupedSalesDetails).reduce(
    (acc, product) => acc + product.qty,
    0,
  );
  const overallTotalBagQty = Object.values(groupedSalesDetails).reduce(
    (acc, product) => acc + product.bagQty,
    0,
  );
  // Date range
  const dateRangeText = React.useMemo(() => {
    const s = searchParams.get("start");
    const e = searchParams.get("end");
    const fmt = (d) => dayjs(d).format("MMMM D, YYYY");
    const hasValid = (d) => !!d && dayjs(d).isValid();
    if (hasValid(s) && hasValid(e)) return `${fmt(s)} - ${fmt(e)}`;
    if (hasValid(s)) return fmt(s);
    if (hasValid(e)) return fmt(e);
    return "";
  }, [searchParams]);
  return (
    <div className="text-black bg-white">
      {/* Inline CSS */}
      <style>
        {`
          body {
            background-color: white !important;
            color: black !important;
          }
          {/* .print\\\\:hidden {
            display: none !important;
          } */}
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th,
          td {
            border: 1px solid black;
            padding: 8px;
            text-align: left;
          }
          th {
            background-color: #f4f4f4;
          }
          tr:nth-child(even) {
            background-color: #f9f9f9;
          }
          tr:nth-child(odd) {
            background-color: white;
          }
          @media print {
            .print\\\\:hidden {
              display: none !important;
            }
          }
        `}
      </style>
      {/* Action Buttons */}
      <div className="mb-4 flex gap-4 print:hidden">
        <Button
          onClick={handlePrint}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/old-feed-sales/feed-orders">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      {/* Letter Head */}
      <LetterHead />
      <h2
        className="mb-2 text-center text-xl font-bold"
        style={{ color: "#000000", fontWeight: "bold" }}
      >
        Feed Sales Statement
      </h2>
      {dateRangeText && (
        <p className="print:text-black mb-4 text-center text-sm font-bold">
          {dateRangeText}
        </p>
      )}
      {/* Table */}
      <table className="mt-4">
        <thead>
          <tr>
            <th>ID</th>
            <th>S ID & S Point</th>
            <th>INV&DUE Date</th>
            <th>Dealer</th>
            <Renderer permissions={[permissions.feedOrder.salesDetails]}>
              <th className="text-center">Sales Details</th>
            </Renderer>
            {/* <th>Sales Point</th> */}
            <th>Due Amount</th>
            <th>Total Amount</th>
            <th>Dis & VAt</th>
            <th>Sales Person</th>
            {/* <th>Commission</th> */}
            {/* <th>Transport Type</th>
            <th>Transport Cost</th>
            <th>Others Cost</th>
            <th>Depot Cost</th>
            <th>OutTransportInfo</th>
            <th>Billing Address</th>
            <th>Delivery Address</th> */}
            {/* <th>Discount Type</th> */}
            {/* <th>fDiscount</th>
            <th>VAT</th> */}
            {/* <th>pOverRideBy</th> */}
            <th>Note</th>
            <th>Payment Status</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {feedorders.map((sor, i) => (
            <tr key={i}>
              <td>{sor.id || "N/A"}</td>
              <td>
                <strong>SID:</strong>
                {sor.feedId || "N/A"} <br /> <strong>SPOint:</strong>{" "}
                {sectorLabel(sor?.sector, "N/A")}
              </td>
              <td className="min-w-[80px] text-sm">
                <strong>Inv D:</strong>{" "}
                {dayjs(sor.invoiceDate).format("DD-MM-YYYY")}
                <br />
                <strong>Du D:</strong> {dayjs(sor.dueDate).format("DD-MM-YYYY")}
              </td>
              {/* <td>{`(${sor?.dealer?.dealerCode || "N/A"}) ${
                sor?.dealer?.tradeName || "N/A"
              }`}</td> */}
            <td>
              <div className="font-semibold">
                {sor?.dealer?.tradeName || "N/A"}
              </div>

              <div className="text-xs">
                ({sor?.dealer?.dealerCode || "N/A"})
                {" — "}
                <strong>{sor?.dealer?.zoneName || "No Zone"}</strong>
              </div>
            </td>
              <Renderer permissions={[permissions.feedOrder.salesDetails]}>
                {/* <td className='text-xs'> */}
                <td className="min-w-[120px] text-sm">
                  {/* Feed Details */}
                  {sor.feed_details?.map((detail, index) => (
                    <div key={`feed-${index}`}>
                      {index + 1}. {detail.product?.shortName || "N/A"}:{" "}
                      <strong>
                        {detail.bagQty || "N/A"} Bag ({detail.qty || "N/A"}{" "}
                        {detail.unit?.name || "N/A"}) ×{" "}
                        {detail.salePrice || "N/A"} /-
                      </strong>
                    </div>
                  ))}
                  {/* Feed Returns */}
                  {sor.feed_returns?.length > 0 && (
                    <div className="mt-2">
                      <div className="font-semibold text-red-600 underline">
                        Returns
                      </div>
                      {sor.feed_returns.map((ret, rIndex) => (
                        <div
                          key={`return-${rIndex}`}
                          className="mt-1 text-sm text-red-600"
                        >
                          {rIndex + 1}. {ret.product?.shortName || "N/A"}:{" "}
                          {ret.return_bag_qty || "N/A"} Bag ×{" "}
                          {ret.sale_price || "N/A"} ={" "}
                          {ret.return_amount || "N/A"}
                        </div>
                      ))}
                    </div>
                  )}
                </td>
              </Renderer>
              {/* Due Amount with Return Deduction */}
              <td>
                {(() => {
                  const due = parseFloat(sor.dueAmount || 0);
                  const totalReturn = sor.feed_returns?.reduce(
                    (sum, ret) => sum + parseFloat(ret.return_amount || 0),
                    0,
                  );
                  const result = due - totalReturn;
                  return (
                    <div>
                      {due.toFixed(2)}
                      {totalReturn > 0 && (
                        <>
                          <span className="text-red-600">
                            {" "}
                            - {totalReturn.toFixed(2)}
                          </span>{" "}
                          ={" "}
                          <span className="font-semibold text-green-600">
                            {result.toFixed(2)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })()}
              </td>
              {/* Total Amount with Return Deduction */}
              <td>
                {(() => {
                  const total = parseFloat(sor.totalAmount || 0);
                  const totalReturn = sor.feed_returns?.reduce(
                    (sum, ret) => sum + parseFloat(ret.return_amount || 0),
                    0,
                  );
                  const result = total - totalReturn;
                  return (
                    <div>
                      {total.toFixed(2)}
                      {totalReturn > 0 && (
                        <>
                          <span className="text-red-600">
                            {" "}
                            - {totalReturn.toFixed(2)}
                          </span>{" "}
                          ={" "}
                          <span className="font-semibold text-green-600">
                            {result.toFixed(2)}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })()}
              </td>
              {/* <td>{sor.dueAmount || 'N/A'}</td>
              <td>{sor.totalAmount || 'N/A'}</td> */}
              <td>
                <strong>Dis(%):</strong>
                {sor.discount || "N/A"} <br /> <strong>FDis:</strong>
                {sor.fDiscount || "N/A"} <br /> <strong>Vat(%):</strong>
                {sor.vat || "N/A"} <br /> <strong>TransportBy:</strong>
                {sor.transportBy || "N/A"}
              </td>
              {/* <td>{sectorLabel(sor?.sector, 'N/A')}</td> */}
              <td>{sor?.employeeName || "N/A"}</td>
              {/* <td>{`${sor?.commission?.commissionNo || 'N/A'}`}</td> */}
              {/* <td>{sor.transportType || 'N/A'}</td>
              <td>{sor.transportCost || 'N/A'}</td>
              <td>
                {sor?.othersCost?.othersName || 'N/A'}{' '}
                {sor?.othersCost?.othersMoney || ''}
              </td>
              <td>{sor.depotCost || 'N/A'}</td>
              <td>
                {sor?.outTransportInfo?.driverName || 'N/A'},{' '}
                {sor?.outTransportInfo?.driverPhone || 'N/A'},{' '}
                {sor?.outTransportInfo?.driverPlace || 'N/A'}
              </td>
              <td>{sor.billingAddress || 'N/A'}</td>
              <td>{sor.deliveryAddress || 'N/A'}</td> */}
              {/* <td>{sor.discountType || 'N/A'}</td> */}
              {/* <td>{sor.fDiscount || 'N/A'}</td>
              <td>{sor.vat || 'N/A'}</td> */}
              {/* <td>{sor.pOverRideBy || 'N/A'}</td> */}
              <td>{sor.note || "N/A"}</td>
              <td>
                <span
                  className={`${
                    sor.paymentStatus === "Paid"
                      ? "text-green-600"
                      : sor.paymentStatus === "DUE"
                        ? "text-red-600"
                        : "text-blue-600"
                  }`}
                >
                  {sor.paymentStatus || "N/A"}
                </span>
              </td>
              <td>{sor.status || "N/A"}</td>
            </tr>
          ))}
          <tr className="border border-slate-600 dark:border-slate-700">
            <td colSpan="5"></td>
            <td className="border border-slate-600 pt-2 text-center dark:border-slate-700">
              {feedorders
                ?.reduce((prev, curr) => {
                  const due = parseFloat(curr?.dueAmount || 0);
                  const returnAmount = curr?.feed_returns?.reduce(
                    (sum, ret) => sum + parseFloat(ret?.return_amount || 0),
                    0,
                  );
                  return prev + (due - returnAmount);
                }, 0)
                .toFixed(2)}
            </td>
            <td className="border border-slate-600 pt-2 text-center dark:border-slate-700">
              {feedorders
                ?.reduce((prev, curr) => {
                  const total = parseFloat(curr?.totalAmount || 0);
                  const returnAmount = curr?.feed_returns?.reduce(
                    (sum, ret) => sum + parseFloat(ret?.return_amount || 0),
                    0,
                  );
                  return prev + (total - returnAmount);
                }, 0)
                .toFixed(2)}
            </td>
          </tr>
        </tbody>
      </table>
      <div className="mt-4 flex gap-4">
        {/* Left: Sales Details (40%) */}
        <div className="w-2/5 text-sm">
          <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#16a34a", fontWeight: "bold", fontSize: "16px" }} // Tailwind text-green-600
          >
            Sales Details
          </h6>
          <Renderer permissions={[permissions.feedOrder.salesDetails]}>
            <table
              className="w-full table-fixed border"
              style={{ fontSize: "11px" }}
            >
              <tbody>
                {Object.entries(groupedSalesDetails).map(
                  ([productName, product]) => (
                    <tr key={productName} className="border-b font-bold">
                      <td
                        style={{
                          width: "46%",
                          padding: "4px",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {productName}: {product.bagQty} Bag ({product.qty}{" "}
                        {product.unit})
                      </td>
                      <td style={{ width: "17%", padding: "4px" }}>
                        AVP:{" "}
                        {product.qty > 0
                          ? (product.totalPrice / product.qty).toFixed(2)
                          : "N/A"}
                        /-
                      </td>
                      {/*  */}
                      <td style={{ width: "17%", padding: "4px" }}>
                        Avg Inc:{" "}
                        {product.bagQty > 0
                          ? (
                              product.totalIncentiveBalance / product.bagQty
                            ).toFixed(2)
                          : "N/A"}
                        /-
                      </td>
                      <td
                        style={{
                          width: "20%",
                          padding: "4px",
                          fontSize: "10px",
                        }}
                      >
                        <div style={{ whiteSpace: "nowrap" }}>
                          Min:{" "}
                          {product.minIncentivePrice == null
                            ? "—"
                            : product.minIncentivePrice.toFixed(2)}
                        </div>
                        <div style={{ whiteSpace: "nowrap" }}>
                          Max:{" "}
                          {product.maxIncentivePrice == null
                            ? "—"
                            : product.maxIncentivePrice.toFixed(2)}
                        </div>
                      </td>
                    </tr>
                  ),
                )}
                <tr className="font-bold">
                  <td colSpan="4" style={{ textAlign: "center" }}>
                    Total Quantity: {overallTotalBagQty.toFixed(2)} Bag (
                    {overallTotalQty} Kg)
                  </td>
                </tr>
                {/*  Return Breakdown (Previous sales return vs Current range sales return) */}
                <tr>
                  <td colSpan="4" style={{ padding: "6px" }}>
                    <div
                      style={{
                        border: "1px solid #000",
                        padding: "6px",
                        borderRadius: "4px",
                      }}
                    >
                      <table
                        className="w-full border-collapse"
                        style={{ fontSize: "12px", tableLayout: "fixed" }}
                      >
                        <colgroup>
                          <col style={{ width: "58%" }} />
                          <col style={{ width: "22%" }} />
                          <col style={{ width: "20%" }} />
                        </colgroup>
                        <thead>
                          <tr>
                            <th
                              colSpan={3}
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                                color: "#dc2626",
                              }}
                            >
                              Return Breakdown (Invoice Date Basis)
                            </th>
                          </tr>
                          <tr>
                            <th
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Particulars
                            </th>
                            <th
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                              }}
                            >
                              Qty (Bag/Kg)
                            </th>
                            <th
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                              }}
                            >
                              Amount
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {/* Previous return */}
                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Previous Sales Return
                              <div style={{ fontSize: "11px", color: "#555" }}>
                                (Invoice before{" "}
                                {dayjs(searchParams.get("start")).format(
                                  "DD-MM-YYYY",
                                )}
                                )
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                              }}
                            >
                              {fmtQty(returnSplitSummary.prev.bag)} Bag (
                              {fmtQty(returnSplitSummary.prev.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                              }}
                            >
                              {fmtMoney(returnSplitSummary.prev.amount)}
                            </td>
                          </tr>
                          {/* Current return */}
                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Current Range Sales Return
                              <div style={{ fontSize: "11px", color: "#555" }}>
                                (Invoice within selected range)
                              </div>
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                              }}
                            >
                              {fmtQty(returnSplitSummary.curr.bag)} Bag (
                              {fmtQty(returnSplitSummary.curr.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                              }}
                            >
                              {fmtMoney(returnSplitSummary.curr.amount)}
                            </td>
                          </tr>
                          {(returnSplitSummary.unknown.bag > 0 ||
                            returnSplitSummary.unknown.kg > 0 ||
                            returnSplitSummary.unknown.amount > 0) && (
                            <tr>
                              <td
                                style={{
                                  border: "1px solid #000",
                                  padding: "4px",
                                }}
                              >
                                Others / Unknown
                              </td>
                              <td
                                style={{
                                  border: "1px solid #000",
                                  padding: "4px",
                                  textAlign: "center",
                                }}
                              >
                                {fmtQty(returnSplitSummary.unknown.bag)} Bag (
                                {fmtQty(returnSplitSummary.unknown.kg)} Kg)
                              </td>
                              <td
                                style={{
                                  border: "1px solid #000",
                                  padding: "4px",
                                  textAlign: "right",
                                }}
                              >
                                {fmtMoney(returnSplitSummary.unknown.amount)}
                              </td>
                            </tr>
                          )}
                          {/* Total return */}
                          <tr
                            style={{
                              fontWeight: "bold",
                              background: "#f4f4f4",
                            }}
                          >
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Total Return
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                              }}
                            >
                              {fmtQty(salesReturnSummary.bag)} Bag (
                              {fmtQty(salesReturnSummary.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                              }}
                            >
                              {fmtMoney(salesReturnSummary.amount)}
                            </td>
                          </tr>
                          <tr>
                            <th
                              colSpan={3}
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                                color: "#0f172a",
                                background: "#eef2ff",
                              }}
                            >
                              Net View (Current Sales Basis)
                            </th>
                          </tr>
                          {/* Gross sales */}
                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Current Range Sales (Gross)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                              }}
                            >
                              {fmtQty(salesGrossSummary.bag)} Bag (
                              {fmtQty(salesGrossSummary.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                              }}
                            >
                              {fmtMoney(salesGrossSummary.amount)}
                            </td>
                          </tr>
                          {/* Less current returns */}
                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Less: Current Range Return (Invoice within range)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                                color: "#dc2626",
                              }}
                            >
                              - {fmtQty(returnSplitSummary.curr.bag)} Bag (
                              {fmtQty(returnSplitSummary.curr.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                                color: "#dc2626",
                              }}
                            >
                              - {fmtMoney(returnSplitSummary.curr.amount)}
                            </td>
                          </tr>
                          {/* Net current invoices */}
                          <tr
                            style={{
                              fontWeight: "bold",
                              background: "#f8fafc",
                            }}
                          >
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Net Sales (Only current invoices)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                                color: "#16a34a",
                              }}
                            >
                              {fmtQty(netCurrentInvoice.bag)} Bag (
                              {fmtQty(netCurrentInvoice.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                                color: "#16a34a",
                              }}
                            >
                              {fmtMoney(netCurrentInvoice.amount)}
                            </td>
                          </tr>
                          {/* Less previous returns */}
                          <tr>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Less: Previous Sales Return (Invoice before start)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                                color: "#dc2626",
                              }}
                            >
                              - {fmtQty(returnSplitSummary.prev.bag)} Bag (
                              {fmtQty(returnSplitSummary.prev.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                                color: "#dc2626",
                              }}
                            >
                              - {fmtMoney(returnSplitSummary.prev.amount)}
                            </td>
                          </tr>
                          {/* Net impact this month */}
                          <tr
                            style={{
                              fontWeight: "bold",
                              background: "#eef2ff",
                            }}
                          >
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                              }}
                            >
                              Net Impact This Month (after old returns)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "center",
                              }}
                            >
                              {fmtQty(netMonthImpact.bag)} Bag (
                              {fmtQty(netMonthImpact.kg)} Kg)
                            </td>
                            <td
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                textAlign: "right",
                              }}
                            >
                              {fmtMoney(netMonthImpact.amount)}
                            </td>
                          </tr>
                          {/* Note */}
                          <tr>
                            {/* <td
                              colSpan={3}
                              style={{
                                border: "1px solid #000",
                                padding: "4px",
                                fontSize: "11px",
                                color: "#444",
                              }}
                            >
                              Note: Sales Details total quantity invoice-based
                              (sales range) — previous month sales return Sales
                              Details থেকে subtract হয় না।
                            </td> */}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </Renderer>
        </div>
        {/* Right: Sales Returns (60%) */}
        <div className="w-3/5 text-sm">
          {/* <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#dc2626", fontWeight: "bold", fontSize: "16px" }} // Tailwind text-red-600
          >
            Sales Returns
          </h6> */}
          <div className="mb-2 flex items-center justify-center gap-2">
            <h6
              className="m-0 text-center font-bold"
              style={{ color: "#dc2626", fontWeight: "bold", fontSize: "16px" }}
            >
              Sales Returns
            </h6>
            <span
              className="rounded border px-2 py-[2px] text-xs font-semibold"
              style={{ borderColor: "#dc2626", color: "#dc2626" }}
            >
              Return Total: {fmtMoney(salesReturnSummary.amount)} |{" "}
              {fmtQty(salesReturnSummary.bag)} Bag (
              {fmtQty(salesReturnSummary.kg)} Kg)
            </span>
          </div>
          <Renderer permissions={[permissions.feedOrder.salesReturns]}>
            <table className="w-full table-auto border">
              <thead>
                <tr>
                  <th className="text-center">Id</th>
                  <th className="text-center">Date</th>
                  <th className="text-center">Dealer & Purpose</th>
                  <th className="text-center">Product</th>
                  <th className="text-center">Qty</th>
                  <th className="text-center">Price</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(returns).length > 0 ? (
                  Object.entries(returns).map(([key, returnsArray]) => {
                    if (
                      returnsArray &&
                      Array.isArray(returnsArray) &&
                      returnsArray.length > 0
                    ) {
                      const common = returnsArray[0]; // Common info from first product
                      console.log("COMMON RETURN OBJ:", common);
                      console.log("COMMON KEYS:", Object.keys(common || {}));
                      return (
                        <tr key={key}>
                          <td>
                            <strong>S:</strong>{" "}
                            {common.feed_order_code || "N/A"}
                            <br />
                            <strong>R:</strong> {common.saleReturnId || "N/A"}
                          </td>
                          <td>
                            <strong>In:</strong>{" "}
                            {dayjs(common.invoiceDate).format("DD-MM-YYYY")}
                            <br />
                            <strong>Re:</strong>{" "}
                            {dayjs(common.returnDate).format("DD-MM-YYYY")}
                          </td>
                          <td>
                            {common.dealername || "-"}
                            <br />
                            <strong>RP:</strong> {common.returnPurpose || "-"}
                          </td>
                          {/* <td>{common.dealername}</td> */}
                          {/* Product list shown inside one cell */}
                          <td colSpan={3}>
                            <table className="w-full border-collapse border">
                              {/* <thead>
                                <tr className='bg-gray-100'>
                                  <th>Product</th>
                                  <th>Qty</th>
                                  <th>Price & Statement</th>
                                </tr>
                              </thead> */}
                              <tbody>
                                {returnsArray.map((ret, index) => (
                                  <tr key={`${ret.productId}-${index}`}>
                                    <td>{ret.productname}</td>
                                    <td>
                                      <strong>S:</strong> {ret.bagQty || "N/A"}{" "}
                                      Bag ({ret.qty || "N/A"} Kg)
                                      <br />
                                      <strong>R:</strong> {ret.rBagQty || "N/A"}{" "}
                                      Bag ({ret.rQty || "N/A"} Kg)
                                    </td>
                                    <td>
                                      <div>
                                        <strong>Sale Price:</strong>{" "}
                                        {ret.salePrice ?? "N/A"}
                                      </div>
                                      <div>
                                        {ret.totalAmount != null &&
                                        ret.totalReturnAmount != null ? (
                                          <>
                                            <strong>Statement:</strong>
                                            <br />
                                            {parseFloat(
                                              ret.totalAmount,
                                            ).toFixed(2)}{" "}
                                            (Total) -{" "}
                                            {parseFloat(
                                              ret.totalReturnAmount,
                                            ).toFixed(2)}{" "}
                                            (Return) ={" "}
                                            <strong>
                                              {(
                                                parseFloat(ret.totalAmount) -
                                                parseFloat(
                                                  ret.totalReturnAmount,
                                                )
                                              ).toFixed(2)}
                                            </strong>
                                          </>
                                        ) : (
                                          "N/A"
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      );
                    } else {
                      return (
                        <tr key={key}>
                          <td colSpan="6">
                            Invalid returns data for key: {key}
                          </td>
                        </tr>
                      );
                    }
                  })
                ) : (
                  <tr>
                    <td colSpan="6">No returns data available</td>
                  </tr>
                )}
              </tbody>
            </table>
          </Renderer>
        </div>
      </div>
    </div>
  );
};
export default PrintFeedOrder;
