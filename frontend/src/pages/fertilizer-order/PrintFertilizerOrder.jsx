import React, { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import FeedOrderService from "@/services/FeedOrderService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";
import { sectorLabel } from "@/services/SectorService";
const PrintFertilizerOrder = () => {
  const [feedorders, setFeedOrders] = useState([]);
  const [searchParams] = useSearchParams();
  const [returns, setReturns] = useState({}); // Initialize returns as an object

  const fetchSalesOrders = async (params = null) => {
    try {
      const page = 1;
      const limit = 10000;

      const data = await new FeedOrderService().getAllFZ(
        params?.get("feedId"),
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

  const groupedSalesDetails = feedorders.reduce((acc, sor) => {
    sor.feed_details?.forEach((detail) => {
      const productName = detail.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          qty: 0,
          bagQty: 0,
          totalPrice: 0,
          unit: detail.unit?.name || "N/A",
        };
      }
      acc[productName].qty += Number(detail.qty) || 0;
      acc[productName].bagQty += Number(detail.bagQty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.qty) || 0) * (Number(detail.salePrice) || 0);
    });

    // Subtract return values
    sor.feed_returns?.forEach((ret) => {
      const productName = ret.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          qty: 0,
          bagQty: 0,
          totalPrice: 0,
          unit: ret.unit?.name || "N/A",
        };
      }
      acc[productName].qty -= Number(ret.return_qty) || 0;
      acc[productName].bagQty -= Number(ret.return_bag_qty) || 0;
      acc[productName].totalPrice -=
        (Number(ret.return_qty) || 0) * (Number(ret.sale_price) || 0);
    });

    return acc;
  }, {});

  // Calculating  Total Quantity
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

          {/* .print\\:hidden {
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
            .print\\:hidden {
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
        <Link to="/fz-orders">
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
        Fertilizer Sales Statement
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
            <Renderer permissions={[permissions.fertilizerOrder.salesDetails]}>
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
              <td>{`(${sor?.dealer?.dealerCode || "N/A"}) ${
                sor?.dealer?.tradeName || "N/A"
              }`}</td>

              <Renderer
                permissions={[permissions.fertilizerOrder.salesDetails]}
              >
                {/* <td className='text-xs'> */}
                <td className="min-w-[120px] text-sm">
                  {/* Fz Details */}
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

                  {/* Fz Returns */}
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
                {sor.vat || "N/A"}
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

            {/* <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {feedorders?.reduce(
                (prev, curr) => prev + Number(curr?.dueAmount || 'N/A'),
                0
              )}
            </td>
            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {feedorders?.reduce(
                (prev, curr) => prev + Number(curr?.totalAmount || 'N/A'),
                0
              )}
            </td> */}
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
            <table className="w-full table-auto border">
              <tbody>
                {Object.entries(groupedSalesDetails).map(
                  ([productName, product]) => (
                    <tr key={productName} className="border-b font-bold">
                      <td colSpan="3">
                        {productName}: {product.bagQty} Bag ({product.qty}{" "}
                        {product.unit})
                      </td>
                      <td>
                        AVP:{" "}
                        {product.qty > 0
                          ? (product.totalPrice / product.qty).toFixed(2)
                          : "N/A"}
                        /-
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
              </tbody>
            </table>
          </Renderer>
        </div>

        {/* Right: Sales Returns (60%) */}
        <div className="w-3/5 text-sm">
          <h6
            className="mb-2 text-center font-bold"
            style={{ color: "#dc2626", fontWeight: "bold", fontSize: "16px" }} // Tailwind text-red-600
          >
            Sales Returns
          </h6>
          <Renderer permissions={[permissions.fertilizerOrder.salesReturns]}>
            <table className="w-full table-auto border">
              <thead>
                <tr>
                  <th className="text-center">Id</th>
                  <th className="text-center">Date</th>
                  <th className="text-center">Dealer</th>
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
                          <td>{common.dealername}</td>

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

export default PrintFertilizerOrder;
