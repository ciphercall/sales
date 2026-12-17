import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import dayjs from "dayjs";
import SalesOrderService from "@/services/SalesOrderService.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";
import Signature from "@/old/components/ui/Signature.jsx";
import { sectorLabel } from "@/services/SectorService.js";

const PrintOrder = () => {
  const [salesorders, setSalesOrders] = useState([]);
  const [searchParams] = useSearchParams();
  const [returns, setReturns] = useState({}); // Initialize returns as an object

  // const fetchSalesOrders = async (params = null) => {
  //   try {
  //     const data = await new SalesOrderService().getAll(
  //       params?.get('saleId'),
  //       params?.get('filterDealer'),
  //       params?.get('filterBooking'),
  //       params?.get('filterSalesPoint'),
  //       params?.get('filterSalesPerson'),
  //       params?.get('filterChildCategory'),
  //       params?.get('filterProduct'),
  //       params?.get('filterStatus'),
  //       params?.get('start'),
  //       params?.get('end')
  //     );
  //     setSalesOrders(data);
  //   } catch (error) {
  //     console.error('Failed to fetch sales orders:', error);
  //   }
  // };

  const fetchSalesOrders = async (params = null) => {
    try {
      const page = 1;
      const limit = 10000;

      const data = await new SalesOrderService().getAll(
        params?.get("saleId"),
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
      setSalesOrders(data.mergedData);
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

  // Grouping sales details by product and calculating average price
  const groupedSalesDetails = salesorders.reduce((acc, sor) => {
    sor.sales_details?.forEach((detail) => {
      const productName = detail.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          qty: 0,
          totalPrice: 0,
          unit: detail.unit?.name || "N/A",
        };
      }
      acc[productName].qty += Number(detail.qty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.qty) || 0) * (Number(detail.salePrice) || 0);
    });

    // Subtract return values
    sor.egg_returns?.forEach((ret) => {
      const productName = ret.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          qty: 0,
          totalPrice: 0,
          unit: ret.unit?.name || "N/A",
        };
      }
      acc[productName].qty -= Number(ret.return_qty) || 0;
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
        <Link to="/old-egg-sales/sales-orders">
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
        Egg Sales Order
      </h2>
      {/* Table */}
      <table className="mt-4">
        <thead>
          <tr>
            <th>ID</th>
            <th>S ID & S Point</th>
            <th>INV&DUE Date</th>
            <th>Dealer</th>
            <Renderer permissions={[permissions.salesOrder.salesDetails]}>
              <th className="text-center">Sales Details</th>
            </Renderer>

            {/* <th>Sales Point</th> */}
            <th>Due Amount</th>
            <th>Total Amount</th>
            <th>Dis & VAt</th>
            <th>Sales Person</th>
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
          {salesorders.map((sor, i) => (
            <tr key={i}>
              <td>{sor.id || "N/A"}</td>
              <td>
                <strong>SID:</strong>
                {sor.saleId || "N/A"} <br /> <strong>SPOint:</strong>{" "}
                {sectorLabel(sor?.sector, "N/A")}
              </td>
              <td className="min-w-[100px] text-sm">
                <strong>Inv D:</strong>{" "}
                {dayjs(sor.invoiceDate).format("DD-MM-YYYY")}
                <br />
                <strong>Du D:</strong> {dayjs(sor.dueDate).format("DD-MM-YYYY")}
              </td>
              <td>{`(${sor?.dealer?.dealerCode || "N/A"}) ${
                sor?.dealer?.tradeName || "N/A"
              }`}</td>
              <Renderer permissions={[permissions.salesOrder.salesDetails]}>
                {/* <td className='text-xs'> */}
                <td className="min-w-[210px] text-sm">
                  {sor.sales_details?.map((detail, index) => (
                    <div key={index}>
                      {index + 1}. {detail.product?.shortName || "N/A"}:{" "}
                      {detail.qty || "N/A"} {detail.unit?.name || "N/A"} *{" "}
                      {detail.salePrice || "N/A"}/-
                    </div>
                  ))}
                  {/* sale Returns */}
                  {sor.egg_returns?.length > 0 && (
                    <div className="mt-2">
                      <div className="font-semibold text-red-600 underline">
                        Returns
                      </div>
                      {sor.egg_returns.map((ret, rIndex) => (
                        <div
                          key={`return-${rIndex}`}
                          className="mt-1 text-sm text-red-600"
                        >
                          {rIndex + 1}. {ret.product?.shortName || "N/A"}:{" "}
                          {ret.return_qty || "N/A"} Pice ×{" "}
                          {ret.sale_price || "N/A"} ={" "}
                          {ret.return_amount || "N/A"}
                        </div>
                      ))}
                    </div>
                  )}
                </td>
              </Renderer>
              {/* Due Amount with Return Deduction */}
              {/* <td>
                {(() => {
                  const due = parseFloat(sor.dueAmount || 0);
                  const totalReturn = sor.egg_returns?.reduce(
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
              </td> */}
              {/* Due Amount with Return Deduction (+credit hint) */}
              <td>
                {(() => {
                  const num = (v) =>
                    v == null || v === "" ? 0 : Number(v) || 0;

                  const due = num(sor.dueAmount);
                  const totalReturn = (sor.egg_returns ?? []).reduce(
                    (sum, ret) =>
                      sum +
                      num(
                        ret.return_amount ??
                          num(ret.return_qty) * num(ret.sale_price),
                      ),
                    0,
                  );

                  const result = due - totalReturn;
                  const credit = result < 0 ? Math.abs(result) : 0;
                  return (
                    <div>
                      {due.toFixed(2)}
                      {totalReturn > 0 && (
                        <>
                          <span className="text-red-600">
                            {" "}
                            - {totalReturn.toFixed(2)}
                          </span>{" "}
                          <span className="font-semibold text-green-600">
                            {Math.max(result, 0).toFixed(2)}
                          </span>
                        </>
                      )}

                      {credit > 0 && (
                        <div className="mt-1 text-xs font-semibold text-blue-600">
                          Credit/Refundable: {credit.toFixed(2)}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </td>

              {/* Total Amount with Return Deduction */}
              <td>
                {(() => {
                  const total = parseFloat(sor.totalAmount || 0);
                  const totalReturn = sor.egg_returns?.reduce(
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
            {/* <td colSpan='4' style={{ textAlign: 'center' }}>
              <strong>Sales Details</strong>
            </td> */}
            <td colSpan="5"></td>
            <td className="border border-slate-600 pt-2 text-center dark:border-slate-700">
              {salesorders?.reduce(
                (prev, curr) => prev + Number(curr?.dueAmount || "N/A"),
                0,
              )}
            </td>
            {/* <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {salesorders?.reduce(
                (prev, curr) => prev + Number(curr?.totalAmount || 'N/A'),
                0
              )}
            </td> */}
            <td className="border border-slate-600 pt-2 text-center dark:border-slate-700">
              {salesorders
                ?.reduce((prev, curr) => {
                  const total = parseFloat(curr?.totalAmount || 0);
                  const totalReturn = curr.egg_returns?.reduce(
                    (sum, ret) => sum + parseFloat(ret.return_amount || 0),
                    0,
                  );
                  return prev + (total - totalReturn);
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
          <Renderer permissions={[permissions.salesOrder.salesDetails]}>
            <table className="w-full table-auto border">
              <tbody>
                {Object.entries(groupedSalesDetails).map(
                  ([productName, product]) => (
                    <tr key={productName} className="font-bold">
                      <td colSpan="3">
                        {productName}: {product.qty} {product.unit}
                      </td>
                      <td>
                        AVP:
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
                    Total Quantity: {overallTotalQty}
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
          <Renderer permissions={[permissions.salesOrder.salesReturns]}>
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
                      const common = returnsArray[0]; // All have same return_id, invoiceDate etc.

                      return (
                        <tr key={key}>
                          <td>
                            <strong>S:</strong> {common.egg_order_code || "N/A"}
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

                          {/* Product List Column */}
                          <td colSpan={3}>
                            <table className="w-full table-auto border-collapse border">
                              {/* <thead>
                                <tr>
                                  <th>Product</th>
                                  <th>Qty</th>
                                  <th>Price</th>
                                </tr>
                              </thead> */}
                              <tbody>
                                {returnsArray.map((ret, idx) => (
                                  <tr key={`${ret.productId}-${idx}`}>
                                    <td>{ret.productname}</td>
                                    <td>
                                      <strong>S:</strong> {ret.qty || "N/A"}{" "}
                                      Pice
                                      <br />
                                      <strong>R:</strong> {ret.rQty || "N/A"}{" "}
                                      Pice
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
                                            (Total) -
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
      {/* Signature Section */}
      <div className="mt-6 hidden w-full justify-between text-sm print:flex">
        <div className="text-center">
          <Signature name="Prepared By" />
        </div>
        <div className="text-center">
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintOrder;
