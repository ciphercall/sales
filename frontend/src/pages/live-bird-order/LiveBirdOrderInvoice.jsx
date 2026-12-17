import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import { FaRegFilePdf } from "react-icons/fa";
import { MdOutlineMail } from "react-icons/md";
import { FaCommentSms } from "react-icons/fa6";

// import images
import dayjs from "dayjs";
import Logo from "@/assets/images/logo/logo.svg";
import Barcode from "react-barcode";
import Select from "@/components/ui/Select";
// import { useReactToPrint } from "react-to-print";
import { useSelector } from "react-redux";
// import { numToWords } from "num-to-words";
import { convertAmountIntoWords } from "@/helpers/convertAmountIntoWords";
import CompanyService from "@/services/CompanyService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

import "@/assets/scss/utility/pos-print.scss";

const LiveBirdOrderInvoice = () => {
  //need for get sale data
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const feedId = searchParams.get("id");

  const [feedOrderData, setFeedOrderData] = useState(null);
  const [companyData, setCompanyData] = useState(null);
  //const [invoiceType, setInvoiceType] = useState('Invoice');
  const [invoiceType, setInvoiceType] = useState("Challan");

  // -- Refs for Invoice & Challan (still using useReactToPrint)
  const invoiceRef = useRef();
  const challanRef = useRef();

  // -- Refs for POS Invoice & POS Challan (will use popup approach)
  const posInvoiceRef = useRef();
  const posChallanRef = useRef();

  // -- useReactToPrint for Invoice & Challan only
  // const invoicePrintFn = useReactToPrint({ content: () => invoiceRef.current });
  // const challanPrintFn = useReactToPrint({ content: () => challanRef.current });

  // -- States for calculations
  const [subTotal, setSubTotal] = useState(null);
  const [transportCost, setTransportCost] = useState(null);
  const [totalDiscount, setTotalDiscount] = useState(null);
  const [totalTax, setTotalTax] = useState(null);
  const [totalAmount, setTotalAmount] = useState(null);
  const [totalQuantity, setTotalQuantity] = useState(null);
  const [transportObj, setTransportObj] = useState(null);
  const [depotCost, setDepotCost] = useState(0);
  const [othersCost, setOthersCost] = useState(0);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [dueAmount, setDueAmount] = useState(0);
  const [vat, setVat] = useState(0);
  const [totalBagQuantity, setTotalBagQuantity] = useState(0);
  const [totalPcsQuantity, setTotalPcsQuantity] = useState(0);

  const [returnAmount, setReturnAmount] = useState(0);
  const [netAmount, setNetAmount] = useState(0);

  // -- Handle popup-based print
  // Use the same logic you used in POS Invoice / POS Challan:
  const handlePrint = (ref) => {
    const printContent = ref.current.innerHTML;
    const popupWindow = window.open("", "_blank", "width=800,height=700");

    // Collect styles
    const styles = Array.from(document.styleSheets)
      .map((styleSheet) => {
        try {
          return Array.from(styleSheet.cssRules || [])
            .map((rule) => rule.cssText)
            .join("\n");
        } catch (e) {
          console.warn("Could not load some styles:", e);
          return "";
        }
      })
      .join("\n");

    // Additional print styling
    const printStyles = `
    @page {
      margin: 0;
      size: auto;
    }
    body {
      margin: 0;
      font-family: Arial, sans-serif;
      padding: 0;
      width: 100%;
      box-sizing: border-box;

       fontFamily:SolaimanLipi, sans-serif;
    }
    .print-container {
      max-width: 100%;
      margin: 0 auto;
      overflow: hidden;
      box-sizing: border-box;
      // padding: 0px 25px 0px 0px;
      margin: 0px 25px 0px 0px;
      background-color:#FFFFFF ;
      color:black ; 
    }
    .max-w-xs {
      width: 300px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      word-wrap: break-word;
      text-align: left;
    }
    @media print {
      .no-print {
        display: none !important;
      }import DeliveryInfo from './../../components/partials/ecommerce/steps/delivery-info';

    }
  `;

    // Write everything to the popup
    popupWindow.document.open();
    popupWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8"/>
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>Print Preview</title>
      <style>${styles}</style>
      <style>${printStyles}</style>
    </head>
    <body>
      <div class="print-container">${printContent}</div>
      <button
        class="no-print"
        onclick="window.print();"
        style="
          position: fixed;
          bottom: 20px;
          right: 20px;
          padding: 5px 20px;
          background-color: #007bff;
          color: #fff;
          border: none;
          border-radius: 5px;
          cursor: pointer;"
      >
        Print
      </button>
    </body>
    </html>
  `);
    popupWindow.document.close();
  };

  console.log("feedOrderData", feedOrderData);

  // -- On load, fetch from localStorage and do checks
  useEffect(() => {
    const localStorageSaleData = JSON.parse(localStorage.getItem("lbOrder"));
    console.log("localStorageSaleData id", localStorageSaleData.id);
    console.log("feed id", Number(feedId));

    if (Number(feedId) !== localStorageSaleData?.id) {
      navigate("/lb-orders");
    } else {
      setFeedOrderData(localStorageSaleData);
      const fetchCompanyDetails = async () => {
        const comData = await new CompanyService().getOne(
          localStorageSaleData?.company?.id,
        );
        setCompanyData(comData);
        console.log("company details", comData);
      };
      if (localStorageSaleData?.company?.id) {
        fetchCompanyDetails();
      }
    }
  }, [feedId, navigate]);

  useEffect(() => {
    if (feedOrderData) {
      // Step 1: Subtotal (sum of line salePrice)
      const subTotalCalc = feedOrderData?.feed_details?.reduce(
        (acc, item) => acc + Number(item.salePrice || 0),
        0,
      );
      const subtotalamount = Number(feedOrderData?.subTotal || 0);

      setSubTotal(subtotalamount);

      // Step 2: Quantity
      const totalQty = feedOrderData?.feed_details?.reduce(
        (acc, item) => acc + Number(item.qty || 0),
        0,
      );
      setTotalQuantity(totalQty);
      // NEW: Total PCS
      const totalPcsQty = feedOrderData?.feed_details?.reduce(
        (acc, item) => acc + Number(item.pcsQty || 0),
        0,
      );

      setTotalPcsQuantity(totalPcsQty);
      const totalBagQty = feedOrderData?.feed_details?.reduce(
        (acc, item) => acc + Number(item.bagQty || 0),
        0,
      );
      setTotalBagQuantity(totalBagQty);

      // Step 3: Discount

      let discountVal = 0;

      if (feedOrderData?.discountType === "Flat Discount") {
        discountVal =
          Number(feedOrderData?.discount || 0) +
          Number(feedOrderData?.fDiscount || 0);
      } else if (feedOrderData?.discountType?.toLowerCase() === "discount") {
        discountVal =
          (Number(feedOrderData?.discount || 0) / 100) * subTotalCalc +
          Number(feedOrderData?.fDiscount || 0);
      } else {
        discountVal = Number(feedOrderData?.fDiscount || 0);
      }

      setTotalDiscount(discountVal);

      // Step 4: VAT (as percentage of subtotal after discount)
      const vatPercent = Number(feedOrderData?.vat || 0);
      const taxVal = ((subTotalCalc - discountVal) * vatPercent) / 100;
      setTotalTax(taxVal);

      // Step 5: Extra costs
      const depot = Number(feedOrderData?.depotCost || 0);
      const transport = Number(feedOrderData?.transportCost || 0);
      const others = Number(
        feedOrderData?.othersCost?.original?.othersMoney || 0,
      );

      // console.log('othercosts', others);

      setDepotCost(depot);
      setTransportCost(transport);
      setOthersCost(others);

      // Step 6: Advance amount
      const advance = Number(feedOrderData?.advanceAmount || 0);
      setAdvanceAmount(advance);

      // Step 7: Final total
      const total =
        subTotalCalc - discountVal + taxVal + depot + transport + others;
      // const totalRounded = Number(total.toFixed(2));
      const totalRounded = Number(feedOrderData?.totalAmount || 0);
      setTotalAmount(totalRounded);

      // Step 8: Due amount
      const due = Number(feedOrderData?.dueAmount || 0);
      setDueAmount(Number(due.toFixed(2)));

      // Step 9: Parse transport info (optional)
      const [name, phone, address] = feedOrderData?.outTransportInfo
        ?.split(",")
        .map((item) => item.trim());
      setTransportObj({ name, phone, address });

      // ✅ Return amount & Net amount calculation
      const returnTotal = feedOrderData?.feed_returns?.reduce((acc, item) => {
        return acc + Number(item.return_amount || 0);
      }, 0);
      setReturnAmount(returnTotal);

      const net = totalRounded - returnTotal;
      setNetAmount(net);
    }
  }, [feedOrderData]);

  const { darkMode } = useSelector((state) => state.layout);

  ////////
  const signatureCompanyName =
    String(feedOrderData?.sector ?? "")
      .trim()
      .toLowerCase() === "ashra(farm)"
      ? "For Fair Farms"
      : "For Demo Trading Ltd.";
  ////////

  // -- Render
  return (
    <div>
      <div className="flex items-center justify-between gap-6">
        <Link to={`/lb-orders`}>
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500 text-white"
          />
        </Link>
        <div className="flex space-x-4">
          <select
            onChange={(e) => setInvoiceType(e.target.value)}
            value={invoiceType}
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800"
          >
            <Renderer permissions={[permissions.liveBirdOrder.invoiceLb]}>
              <option value="Invoice" className="">
                Invoice
              </option>
              <option value="POS Invoice" className="">
                POS Invoice
              </option>
            </Renderer>
            <Renderer permissions={[permissions.liveBirdOrder.challanLb]}>
              <option value="Challan" className="">
                Challan
              </option>
              <option value="POS Challan" className="">
                POS Challan
              </option>
            </Renderer>
          </select>
        </div>
      </div>
      <br />

      {/* ==========================
          INVOICE (useReactToPrint)
      =========================== */}
      {invoiceType === "Invoice" && (
        <div>
          <div
            className="rounded-lg border border-gray-300 p-6"
            ref={invoiceRef}
          >
            {/* ----- Invoice Content Start ----- */}
            <section className="mb-4">
              <table className="w-full table-auto border-collapse">
                <tbody>
                  <tr>
                    {/* Company Logo Section */}
                    <td className="w-1/3 border-r border-gray-300 text-center">
                      <img
                        src={companyData?.image ? companyData?.image : Logo}
                        alt="company logo"
                        className="mx-auto h-auto w-24" // Adjusted size for medium data
                      />
                    </td>

                    {/* Company Details Section */}
                    <td className="w-1/3 border-r border-gray-300 text-center text-sm">
                      <div className="flex flex-col gap-1">
                        <h2 className="text-lg font-bold">
                          {companyData?.nameEn
                            ? companyData?.nameEn
                            : "Demo Trading"}
                        </h2>
                        <p>
                          <span className="font-semibold">Head Office: </span>
                          {companyData?.addressEn ||
                            "Motijheel, Dhaka, Bangladesh"}
                        </p>
                        <p>
                          <span className="font-semibold">Factory: </span>
                          Gazipur, Dhaka, Bangladesh
                        </p>

                        <p>
                          <span className="font-semibold">Phone: </span>
                          {companyData?.phone || "5443333"},
                          <span className="font-semibold">Mobile: </span>
                          {companyData?.mobile || "01303093848"}
                        </p>

                        <p>
                          <span className="font-semibold">Email: </span>
                          {companyData?.email || "support@demo.local"},
                          <span className="font-semibold">Website: </span>
                          {companyData?.website ||
                            "https://sales.ciphercall.dev"}
                        </p>
                        <p>
                          <span className="font-bold">Depot: </span>
                          {feedOrderData?.description}
                        </p>
                      </div>
                    </td>

                    {/* Barcode Section */}
                    <td className="w-1/3 text-sm">
                      <div className="flex flex-col items-center">
                        <Barcode
                          height={60}
                          value={`${feedOrderData?.feedId}`}
                          displayValue={false}
                        />
                      </div>
                      <div className="ml-12 flex flex-col">
                        <p className="mt-2 font-semibold">
                          <span className="font-bold">Invoice No:</span>{" "}
                          {feedOrderData?.feedId}
                        </p>
                        <p className="font-bold">
                          <span className="font-bold">Sales Point: </span>
                          {feedOrderData?.sector}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Invoice Date:</span>{" "}
                          {dayjs(feedOrderData?.invoiceDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Due Date: </span>
                          {dayjs(feedOrderData?.dueDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>

                        <p>
                          <span className="font-semibold">Sales Person: </span>
                          {feedOrderData?.employeeName}
                        </p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="mb-8">
              <div className="border border-gray-300 py-2">
                <h2 className="text-center text-xl font-bold text-green-600">
                  Sales Invoice
                </h2>
              </div>
            </section>

            {/* user details Section */}
            <section className="mb-10 w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-[#364E4F] text-sm text-white">
                    <th className="border border-gray-300 p-2">Dealer Info</th>
                    <th className="border border-gray-300 p-2">
                      Delivery Info
                    </th>
                    <th className="border border-gray-300 p-2">B Address</th>

                    <th className="border border-gray-300 p-2">Driver Info</th>
                    <th className="border border-gray-300 p-2">
                      Payment Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center text-sm">
                    <td className="border border-gray-300 p-2">
                      {feedOrderData?.dealer?.name} <br /> Mobile No:{" "}
                      {feedOrderData?.dealer?.phone}
                    </td>
                    <td className="border border-gray-300 p-2 font-semibold">
                      {feedOrderData?.deliveryAddress}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {feedOrderData?.billingAddress}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {feedOrderData?.outTransportInfo}
                    </td>

                    <td className="border border-gray-300 p-2 font-bold">
                      {feedOrderData?.paymentStatus}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Details Section */}
            <section className="w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-[#364E4F] text-sm text-white">
                    <th className="border border-gray-300 p-2">Product Name</th>
                    <th className="border border-gray-300 p-2">Unit Name</th>
                    <th className="border border-gray-300 p-2">UB No</th>

                    <th className="border border-gray-300 p-2">Qty</th>

                    <th className="border border-gray-300 p-2">Sale Price</th>
                    <th className="border border-gray-300 p-2">Total Price</th>
                  </tr>
                </thead>
                <tbody>
                  {feedOrderData?.feed_details?.map((saleData) => (
                    <tr key={saleData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {saleData?.product?.productName}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.unit?.name}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.unitBatchNo}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {/* {saleData?.qty} Kg */}
                        {`${saleData.qty} Kg (${saleData.pcsQty} Pcs)`}
                        {/* {`${saleData.bagQty} Bag (${saleData.qty} Kg)`} */}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.salePrice}/-
                      </td>

                      {/* <td className="border border-gray-300 p-2">
                        {(saleData?.salePrice * saleData?.bagQty || 0).toFixed(
                          2,
                        )}
                        /-
                      </td> */}
                      <td className="border border-gray-300 p-2">
                        {(saleData?.salePrice * saleData?.qty || 0).toFixed(2)}
                        /-
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="flex flex-col items-start justify-between pt-5 text-sm sm:flex-row">
              <div className="mb-4 flex items-center gap-1 sm:mb-0">
                <p className="font-semibold">In Words: </p>
                <p>{convertAmountIntoWords(totalAmount)}</p>
              </div>
              {/* <section className="print:text-black pt-6 text-sm print:bg-white print:pt-0">
                <div className="flex flex-col gap-4 rounded-lg border border-gray-300 p-4 shadow-sm print:border-none print:p-0 print:shadow-none"> */}

              <section className="print:text-black pt-6 text-sm text-slate-800 dark:text-slate-900 print:bg-white print:pt-0">
                <div className="flex flex-col gap-4 rounded-lg border border-gray-300 p-4 text-slate-800 shadow-sm dark:text-slate-900 print:border-none print:p-0 print:shadow-none">
                  {/* Subtotal */}
                  <div className="flex items-center justify-between rounded bg-gray-100 px-4 py-2 font-semibold">
                    <span>Subtotal:</span>
                    <span>{subTotal?.toFixed(2)}/-</span>
                  </div>

                  {/* Middle Costs */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between rounded bg-gray-100 px-4 py-2">
                        <span>Transport:</span>
                        <span>{transportCost?.toFixed(2)}/-</span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-gray-100 px-4 py-2">
                        <span>Others Cost:</span>
                        <span>{othersCost?.toFixed(2)}/-</span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between rounded bg-gray-100 px-4 py-2">
                        <span>VAT:</span>
                        <span>{totalTax?.toFixed(2)}/-</span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-gray-100 px-4 py-2">
                        <span>Discount:</span>
                        <span>{totalDiscount?.toFixed(2)}/-</span>
                      </div>
                      <div className="flex items-center justify-between rounded bg-gray-100 px-4 py-2">
                        <span>Advance:</span>
                        <span>{advanceAmount?.toFixed(2)}/-</span>
                      </div>
                    </div>
                  </div>
                  {/* Return Amount */}
                  <div className="flex items-center justify-between rounded bg-orange-100 px-4 py-2 font-semibold">
                    <span>Return Amount:</span>
                    <span>{returnAmount?.toFixed(2)}/-</span>
                  </div>
                  {/* Due */}
                  <div className="flex items-center justify-between rounded bg-gray-200 px-4 py-2 font-bold">
                    <span>Due:</span>
                    <span>{dueAmount?.toFixed(2)}/-</span>
                  </div>

                  {/* Total */}
                  <div className="flex items-center justify-between rounded bg-gray-300 px-4 py-2 text-base font-bold">
                    <span>Total:</span>
                    <span>{totalAmount?.toFixed(2)}/-</span>
                  </div>

                  {/* Net Amount */}
                  <div className="flex items-center justify-between rounded bg-green-200 px-4 py-2 text-base font-bold">
                    <span>Net Payable:</span>
                    <span>{netAmount?.toFixed(2)}/-</span>
                  </div>
                </div>
              </section>
            </section>

            {/* terms and conditions  */}
            <section className="mt-8 text-sm">
              <p className="text-base font-bold">Terms & Conditions</p>
              <p>
                This is your note where you can write your Note, Terms &
                Condition
              </p>
              <ol className="ml-2 mt-2 flex list-inside list-decimal flex-col gap-0.5">
                <li>VAT & Taxes are not included in the above price.</li>
                <li>
                  Read the Manual Book supplied with the vehicle with attention
                  and follow the service instruction properly.
                </li>
                <li>
                  Delivery of Registration Document is subject to clearance of
                  all dues (if any).
                </li>
              </ol>
            </section>

            <section className="grid grid-cols-3 gap-6">
              <div
                className={`flex min-h-[100px] flex-col items-center justify-end`}
              >
                <span className="w-1/2 border-t border-gray-400 pt-1 text-center text-gray-600">
                  Prepared By
                </span>
              </div>
              <div>
                <div
                  className={`flex min-h-[100px] flex-col items-center justify-end`}
                >
                  <span className="w-1/2 border-t border-gray-400 pt-1 text-center text-gray-600">
                    Authorized By
                  </span>
                </div>
              </div>
              <div>
                <div
                  className={`flex min-h-[100px] flex-col items-center justify-end`}
                >
                  {/* <span className="w-2/3 border-t border-gray-400 pt-1 text-center text-gray-600 lg:w-1/2">
                    For Demo Feed
                  </span> */}
                  <span className="w-2/3 border-t border-gray-400 pt-1 text-center text-gray-600 lg:w-1/2">
                    {signatureCompanyName}
                  </span>
                </div>
              </div>
            </section>
            {/* ----- Invoice Content End ----- */}
          </div>
          <div className="no-print mt-6 flex items-center justify-center gap-2">
            <Button
              onClick={() => handlePrint(invoiceRef)}
              icon={"heroicons:printer"}
              className="btn-sm !rounded-lg bg-success-600 text-white"
            />
            <button className="btn-sm rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaRegFilePdf size={18} />
            </button>
            <button className="btn-sm rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <MdOutlineMail size={18} />
            </button>
            <button className="btn-sm rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaCommentSms size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ==========================
          CHALLAN (useReactToPrint)
      =========================== */}
      {invoiceType === "Challan" && (
        <div>
          <div
            className="rounded-lg border border-gray-300 p-6"
            ref={challanRef}
          >
            {/* ----- Challan Content Start ----- */}

            <section className="mb-4">
              <table className="w-full table-auto border-collapse">
                <tbody>
                  <tr>
                    {/* Company Logo Section */}
                    <td className="w-1/3 border-r border-gray-300 text-center">
                      <img
                        src={companyData?.image ? companyData?.image : Logo}
                        alt="company logo"
                        className="mx-auto h-auto w-24" // Adjusted size for medium data
                      />
                    </td>

                    {/* Company Details Section */}
                    <td className="w-1/3 border-r border-gray-300 text-center text-sm">
                      <div className="flex flex-col gap-1">
                        <h2 className="text-lg font-bold">
                          {companyData?.nameEn
                            ? companyData?.nameEn
                            : "Demo Trading"}
                        </h2>
                        <p>
                          <span className="font-semibold">Head Office: </span>
                          {companyData?.addressEn ||
                            "Motijheel, Dhaka, Bangladesh"}
                        </p>
                        <p>
                          <span className="font-semibold">Factory: </span>
                          Gazipur, Dhaka, Bangladesh
                        </p>

                        <p>
                          <span className="font-semibold">
                            Phone: +880 1700-000001
                          </span>
                          {/* {companyData?.phone || "5443333"}, */}

                          <span className="font-semibold">
                            {" "}
                            Mobile: +880 1700-000002{" "}
                          </span>
                          {/* {companyData?.mobile || "01303093848"} */}
                        </p>

                        <p>
                          <span className="font-semibold">Email: </span>
                          {companyData?.email || "support@demo.local"},
                          <span className="font-semibold">Website: </span>
                          {companyData?.website ||
                            "https://sales.ciphercall.dev"}
                        </p>
                        <p>
                          <span className="font-bold">Depot: </span>
                          {feedOrderData?.description}
                        </p>
                      </div>
                    </td>

                    {/* Barcode Section */}
                    <td className="w-1/3 text-sm">
                      <div className="flex flex-col items-center">
                        <Barcode
                          height={60}
                          value={`${feedOrderData?.feedId}`}
                          displayValue={false}
                        />
                      </div>
                      <div className="ml-12 flex flex-col">
                        <p className="mt-2 font-semibold">
                          <span className="font-bold">Invoice No:</span>{" "}
                          {feedOrderData?.feedId}
                        </p>
                        <p className="font-bold">
                          <span className="font-bold">Sales Point: </span>
                          {feedOrderData?.sector}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Invoice Date:</span>{" "}
                          {dayjs(feedOrderData?.invoiceDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Due Date: </span>
                          {dayjs(feedOrderData?.dueDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>

                        <p>
                          <span className="font-semibold">Sales Person: </span>
                          {feedOrderData?.employeeName}
                        </p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="mb-8">
              <div className="border border-gray-300 py-2">
                <h2 className="text-center text-xl font-bold text-green-600">
                  Delivery Challan
                </h2>
              </div>
            </section>

            {/* user details Section */}
            <section className="mb-10 w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-[#364E4F] text-sm text-white">
                    <th className="border border-gray-300 p-2">Dealer Info</th>
                    <th className="border border-gray-300 p-2">
                      Delivery Info
                    </th>
                    <th className="border border-gray-300 p-2">Driver Info</th>
                    <th className="border border-gray-300 p-2">
                      Payment Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center text-sm">
                    <td className="border border-gray-300 p-2">
                      {feedOrderData?.dealer?.name}
                      <span className="font-bold">Mobile No:</span>
                      <span>
                        <strong>{feedOrderData?.dealer?.phone}</strong>
                      </span>
                    </td>
                    <td className="border border-gray-300 p-2">
                      {feedOrderData?.deliveryAddress}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {feedOrderData?.outTransportInfo}
                    </td>

                    <td className="border border-gray-300 p-2 font-bold">
                      {feedOrderData?.paymentStatus}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Details Section */}
            <section className="w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-[#364E4F] text-sm text-white">
                    <th className="border border-gray-300 p-2">SN</th>

                    <th className="border border-gray-300 p-2">Product Name</th>
                    <th className="border border-gray-300 p-2">Unit Name</th>
                    <th className="border border-gray-300 p-2">
                      Unit Batch No
                    </th>
                    <th className="border border-gray-300 p-2">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {feedOrderData?.feed_details?.map((saleData, index) => (
                    <tr key={saleData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {index + 1}.
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.product?.productName}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.unit?.name}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.unitBatchNo}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {/* {saleData?.qty} Kg */}
                        {`${saleData.qty} Kg (${saleData.pcsQty} Pcs)`}
                        {/* {`${saleData.bagQty} Bag (${saleData.qty} Kg)`} */}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <div className="border-black my-1 mt-3 border-t"></div>
            <div className="mb-1 mr-10 flex justify-between text-sm font-bold">
              <span className="font-bold">Total Quantity</span>
              <span>
                {/* {totalBagQuantity}Bag ({totalQuantity}Kg) */}
                {totalQuantity} Kg ({totalPcsQuantity} Pcs)
              </span>
            </div>

            {/* <section className="grid grid-cols-3 gap-6">
              <div
                className={`flex min-h-[100px] flex-col items-center justify-end`}
              >
                <span className="w-1/2 border-t border-gray-400 pt-1 text-center text-gray-600">
                  Prepared By
                </span>
              </div>
              <div>
                <div
                  className={`flex min-h-[100px] flex-col items-center justify-end`}
                >
                  <span className="w-1/2 border-t border-gray-400 pt-1 text-center text-gray-600">
                    Authorized By
                  </span>
                </div>
              </div>
              <div>
                <div
                  className={`flex min-h-[100px] flex-col items-center justify-end`}
                >
                  <span className="md:1/2 w-2/3 border-t border-gray-400 pt-1 text-center text-gray-600 lg:w-1/2">
                  {signatureCompanyName}
                </span>
                </div>
              </div>
            </section> */}

            <section className="grid grid-cols-4 gap-4">
              {[
                "Prepared By",
                "Authorized By",
                "Received By",
                "For Demo Trading Ltd.",
              ].map((label, index) => (
                <div
                  key={index}
                  className="flex min-h-[100px] flex-col items-center justify-end"
                >
                  <span className="w-[85%] border-t border-gray-400 pt-1 text-center text-xs text-gray-600">
                    {label}
                  </span>
                </div>
              ))}
            </section>

            {/* ----- Challan Content End ----- */}
          </div>
          <div className="no-print mt-6 flex items-center justify-center gap-2">
            <Button
              onClick={() => handlePrint(challanRef)}
              icon={"heroicons:printer"}
              className="btn-sm !rounded-lg bg-success-600 text-white"
            />
            <button className="btn-sm rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaRegFilePdf size={18} />
            </button>
            <button className="btn-sm rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <MdOutlineMail size={18} />
            </button>
            <button className="btn-sm rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaCommentSms size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ***************************************
  POS INVOICE (popup print)
*************************************** */}
      {invoiceType === "POS Invoice" && (
        <div>
          <div
            className="pos-receipt-container mr-1 shadow-lg"
            ref={posInvoiceRef}
            style={{ backgroundColor: "#fff", color: "#000" }}
          >
            {/* Header / Logo */}
            <div className="pos-receipt-header">
              <img
                src={companyData?.image ? companyData?.image : Logo}
                alt="company logo"
                className="pos-receipt-logo"
              />
            </div>

            {/* Invoice Date */}

            {/* Company Name & Info */}

            <p className="mb-1 text-center text-xl font-bold">
              {companyData?.nameEn ? companyData?.nameEn : "Demo Trading"}
            </p>
            <p className="mr-4 text-center text-xs">
              <span className="font-semibold">Mobile: +880 1700-000002 </span>
              {/* <span>{companyData?.mobile || "01749-294031,01749-293703"}</span> */}
            </p>
            <p className="mr-4 text-center text-xs">
              <span className="font-semibold">Depot: </span>
              <span> {feedOrderData?.description}</span>
            </p>

            <p className="mb-2 text-center text-xs">
              <span className="font-semibold">Head Office: </span>

              {companyData?.addressEn || "Gazipur, Dhaka, Bangladesh"}
            </p>
            <p className="text-center text-xs font-bold">~~ Sales Invoice ~~</p>

            <div className="mb-1 flex items-center justify-center text-xs">
              <span className="font-semibold">Inv. Date:</span>
              <p>{dayjs(feedOrderData?.invoiceDate).format("D,MMMM YYYY")}</p>
              <span className="font-semibold">~DUE Date:</span>
              <p>{dayjs(feedOrderData?.dueDate).format("D,MMMM YYYY")}</p>
            </div>
            <div className="mb-1 flex items-center justify-center text-xs">
              <span className="font-semibold">Sales Person:</span>
              <p>{feedOrderData?.employeeName}</p>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Dealer / Driver Info */}
            <div className="mr-4 text-xs font-bold">
              <div className="mb-1 flex justify-between">
                <span className="font-bold">Dealer:</span>
                <span>{feedOrderData?.dealer?.name}</span>
                <span className="font-bold">PH:</span>
                <span>{feedOrderData?.dealer?.phone}</span>
              </div>
            </div>
            <div className="border-black my-1 border-t"></div>

            <div className="mr-4 text-xs font-bold">
              <div className="mb-1 flex justify-between">
                <span className="font-bold">Delivery:</span>
                <span> {feedOrderData?.deliveryAddress}</span>
              </div>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Header */}
            <div className="mb-1 flex w-full gap-2 text-xs font-bold">
              <span className="w-[35%]">Item</span>
              <span className="w-[15%]">Price</span>
              <span className="w-[19%]">Qty</span>
              <span className="w-[18%]">Amount</span>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Body */}
            <div className="flex flex-col gap-1 text-xs font-semibold">
              {feedOrderData?.feed_details?.map((saleData) => (
                <div key={saleData?.id} className="flex gap-2">
                  <span className="w-[35%]">
                    {saleData?.product?.shortName}
                  </span>
                  <span className="w-[15%]">{saleData?.salePrice}</span>
                  {/* <span className="w-[19%]">{`${saleData.bagQty}11 Bag (${saleData.qty}1 Kg)`}</span> */}
                  {/* <span className="w-[19%]">{` ${saleData.qty} Kg`}</span> */}
                  <span className="w-[19%]">{`${saleData.qty} Kg (${saleData.pcsQty}Pcs)`}</span>
                  <span className="w-[18%]">
                    {/* {(saleData?.salePrice * saleData?.bagQty).toFixed(2)} */}
                    {(saleData?.salePrice * saleData?.qty).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-black my-1 border-t"></div>

            {/* Totals */}

            <div className="space-y-1 text-xs font-bold">
              <div className="mr-4 flex justify-between">
                <span className="font-bold">Subtotal</span>
                <span>{subTotal?.toFixed(2)}</span>
              </div>

              {/* <div className='flex justify-between mr-4'>
                  <span className='font-bold'>Depot Charge</span>
                  <span>{depotCost?.toFixed(2)}/-</span>
                </div> */}

              <div className="mr-4 flex justify-between">
                <span className="font-bold">Transport</span>
                <span>{transportCost?.toFixed(2)}/-</span>
              </div>

              <div className="mr-4 flex justify-between">
                <span className="font-bold">Others Cost</span>
                <span>{othersCost?.toFixed(2)}/-</span>
              </div>

              <div className="mr-4 flex justify-between">
                <span className="font-bold">
                  VAT ({feedOrderData?.vat || 0}%)
                </span>
                <span>{totalTax?.toFixed(2)}/-</span>
              </div>

              <div className="mr-4 flex justify-between">
                <span className="font-bold">Discount</span>
                <span>{totalDiscount?.toFixed(2)}/-</span>
              </div>

              <div className="mr-4 flex justify-between">
                <span className="font-bold">Advance</span>
                <span>{advanceAmount?.toFixed(2)}/-</span>
              </div>

              <div className="border-black my-1 border-t"></div>

              <div className="mr-4 flex justify-between">
                <span className="font-bold">Due</span>
                <span className="font-bold">{dueAmount?.toFixed(2)}/-</span>
              </div>

              <div className="mb-1 mr-4 flex justify-between">
                <span className="font-bold">Total</span>
                <span className="font-bold">{totalAmount?.toFixed(2)}/-</span>
              </div>

              <p className="mr-4 text-center text-xs">
                <span className="font-medium">In Words: </span>
                {convertAmountIntoWords(totalAmount)}
              </p>
            </div>

            <div className="border-black my-1 border-t"></div>

            {/* Dealer / Driver Info */}
            <div className="text-xs">
              <div className="mb-1 mr-4 flex justify-between gap-1">
                <div className="font-semibold">Driver</div>
                <div className="flex flex-col items-end">
                  <p className="font-semibold">{transportObj?.name}</p>
                  <p>{transportObj?.phone}</p>
                  <p>{transportObj?.address}</p>
                </div>
              </div>
            </div>

            <div className="border-black my-2 border-t"></div>
            <p className="mb-1 text-center text-xs font-semibold">
              বি. দ্র: দীর্ঘদিন সংরক্ষণের জন্য ফটোকপি করে রাখুন |
            </p>
            <p className="text-center text-xs">Thank you for your purchase!</p>
            <p className="text-center text-xs font-semibold">
              Order #{feedOrderData?.feedId}
            </p>

            {/* Barcode */}
            <div className="flex justify-center text-xs">
              <Barcode
                height={50}
                width={2}
                fontSize={12}
                value={feedOrderData?.feedId}
              />
            </div>
          </div>
          {/* Print Buttons (hidden in print) */}
          <div className="no-print mt-6 flex items-center justify-center gap-2">
            <Button
              onClick={() => handlePrint(posInvoiceRef)}
              icon="heroicons:printer"
              className="btn-sm !rounded-lg bg-success-600 text-white"
            />
            <button className="btn-sm no-print rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaRegFilePdf size={18} />
            </button>
            <button className="btn-sm no-print rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <MdOutlineMail size={18} />
            </button>
            <button className="btn-sm no-print rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaCommentSms size={18} />
            </button>
          </div>
        </div>
      )}

      {/* ***************************************
  POS CHALLAN (popup print)
*************************************** */}
      {invoiceType === "POS Challan" && (
        <div>
          <div
            className="pos-receipt-container mr-1 shadow-lg"
            ref={posChallanRef}
            style={{ backgroundColor: "#fff", color: "#000" }}
          >
            {/* Header / Logo */}
            <div className="pos-receipt-header">
              <img
                src={companyData?.image ? companyData?.image : Logo}
                alt="company logo"
                className="pos-receipt-logo"
              />
            </div>

            {/* Company Name & Info */}

            <p className="mb-1 text-center text-xl font-bold">
              {companyData?.nameEn ? companyData?.nameEn : "Demo Trading"}
            </p>
            <p className="mr-4 text-center text-xs">
              <span className="font-semibold">Mobile: +880 1700-000002</span>
              {/* <span>{companyData?.mobile || "01749-294031,01749-293703"}</span> */}
            </p>
            <p className="mr-4 text-center text-xs">
              <span className="font-semibold">Depot: </span>
              <span> {feedOrderData?.description}</span>
            </p>

            <p className="mb-2 text-center text-xs">
              <span className="font-semibold">Head Office: </span>

              {companyData?.addressEn || "Gazipur, Dhaka, Bangladesh"}
            </p>
            {/* <h5 className="text-center text-xs font-bold">
              {" "}
              ~~Delivery Challan ~~
            </h5> */}
            <p className="text-center text-xs font-bold">
              {" "}
              ~~Delivery Challan ~~
            </p>

            <div className="mb-1 flex items-center justify-center text-xs">
              <span className="font-semibold">Inv. Date:</span>
              <p>{dayjs(feedOrderData?.invoiceDate).format("D,MMMM YYYY")}</p>
              <span className="font-semibold">~DUE Date:</span>
              <p>{dayjs(feedOrderData?.dueDate).format("D,MMMM YYYY")}</p>
            </div>
            <div className="mb-1 flex items-center justify-center text-xs">
              <span className="font-semibold">Sales Person:</span>
              <p>{feedOrderData?.employeeName}</p>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Dealer / Driver Info */}
            <div className="mr-4 text-xs font-bold">
              <div className="mb-1 flex justify-between">
                <span className="font-bold">Dealer</span>
                <span>{feedOrderData?.dealer?.name}</span>
                <span className="font-bold">PH:</span>
                <span>{feedOrderData?.dealer?.phone}</span>
              </div>
              <div className="border-black my-1 border-t"></div>

              <div className="mb-1 flex justify-between">
                <span className="font-bold">D Address:</span>
                <span>{feedOrderData?.deliveryAddress}</span>
              </div>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Header */}
            <div className="mb-1 mr-4 flex w-full gap-2 text-xs font-bold">
              <span className="w-[5%]">SN</span>
              <span className="w-[60%]">Item</span>
              <span className="w-[35%]">Quantity</span>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Body */}
            {feedOrderData?.feed_details?.map((saleData, index) => (
              <div
                key={saleData?.id}
                className="mr-4 flex gap-2 text-xs font-semibold"
              >
                <span className="w-[5%]">{index + 1}.</span>
                <span className="w-[60%]">{saleData?.product?.shortName}</span>
                {/* <span className="w-[35%]">{`${saleData.bagQty} Bag (${saleData.qty} Kg)`}</span> */}
                {/* <span className="w-[35%]">{`${saleData.qty} Kg`}</span> */}
                <span className="w-[35%]">{`${saleData.qty} Kg (${saleData.pcsQty} Pcs)`}</span>
              </div>
            ))}

            <div className="border-black my-1 mt-3 border-t"></div>

            {/* Total Quantity */}

            <div className="mb-1 mr-7 flex justify-between text-xs font-semibold">
              <span className="font-semibold">Total Quantity</span>
              <span>
                {/* {totalBagQuantity}Bag ({totalQuantity}Kg) */}
                {totalQuantity}Kg
              </span>
            </div>

            <div className="border-black my-1 border-t"></div>

            {/* Dealer / Driver Info */}
            <div className="text-xs">
              <div className="mb-1 mr-4 flex justify-between gap-1 font-semibold">
                <div className="font-semibold">Driver</div>
                <div className="flex flex-col items-end">
                  <p className="font-semibold">{transportObj?.name}</p>
                  <p>{transportObj?.phone}</p>
                  <p>{transportObj?.address}</p>
                </div>
              </div>
            </div>

            <div className="border-black my-2 border-t"></div>
            <div
              className="mr-3 mt-5 flex w-[95%] justify-between text-[12px]"
              style={{
                color: "#000",
                fontWeight: "bold",
              }}
            >
              <span>Sig: Sender</span>
              <span>Sig: Receiver</span>
            </div>

            <div className="border-black my-2 border-t"></div>

            <p className="mb-1 text-center text-xs font-semibold">
              বি. দ্র: দীর্ঘদিন সংরক্ষণের জন্য ফটোকপি করে রাখুন |
            </p>
            <p className="text-center text-xs">Thank you for your purchase!</p>
            <p className="text-center text-xs font-semibold">
              Order #{feedOrderData?.feedId}
            </p>

            {/* Barcode */}
            <div className="flex justify-center text-xs">
              <Barcode
                height={50}
                width={2}
                fontSize={12}
                value={feedOrderData?.feedId}
              />
            </div>
          </div>
          {/* Print Buttons (hidden in print) */}
          <div className="no-print mt-6 flex items-center justify-center gap-2">
            <Button
              onClick={() => handlePrint(posChallanRef)}
              icon="heroicons:printer"
              className="btn-sm !rounded-lg bg-success-600 text-white"
            />
            <button className="btn-sm no-print rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaRegFilePdf size={18} />
            </button>
            <button className="btn-sm no-print rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <MdOutlineMail size={18} />
            </button>
            <button className="btn-sm no-print rounded-lg bg-success-600 px-4 py-[9px] text-white">
              <FaCommentSms size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveBirdOrderInvoice;
