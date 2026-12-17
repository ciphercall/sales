import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Button from "@/old/components/ui/Button.jsx";
import { FaRegFilePdf } from "react-icons/fa";
import { MdOutlineMail } from "react-icons/md";
import { FaCommentSms } from "react-icons/fa6";

// import images
import dayjs from "dayjs";
import Logo from "@/assets/images/logo/logo.svg";
import Barcode from "react-barcode";
import Select from "@/old/components/ui/Select.jsx";
// import { useReactToPrint } from "react-to-print";
import { useSelector } from "react-redux";
// import { numToWords } from "num-to-words";
import { convertAmountIntoWords } from "@/old/helpers/convertAmountIntoWords.js";
import CompanyService from "@/services/CompanyService.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";

import "@/assets/scss/utility/pos-print.scss";

const SalesOrderInvoice = () => {
  //need for get sale data
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const saleId = searchParams.get("id");

  const [saleOrderData, setSaleOrderData] = useState(null);
  const [companyData, setCompanyData] = useState(null);
  const [invoiceType, setInvoiceType] = useState("Invoice");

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
  const [totalDiscount, setTotalDiscount] = useState(null);
  const [totalTax, setTotalTax] = useState(null);
  const [totalAmount, setTotalAmount] = useState(null);
  const [totalQuantity, setTotalQuantity] = useState(null);
  const [transportObj, setTransportObj] = useState(null);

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
      }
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

  console.log("saleOrderData", saleOrderData);

  // -- On load, fetch from localStorage and do checks
  useEffect(() => {
    const localStorageSaleData = JSON.parse(localStorage.getItem("saleOrder"));
    console.log("localStorageSaleData id", localStorageSaleData.id);
    console.log("sale id", Number(saleId));

    if (Number(saleId) !== localStorageSaleData?.id) {
      navigate("/old-egg-sales/sales-orders");
    } else {
      setSaleOrderData(localStorageSaleData);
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
  }, [saleId, navigate]);

  // -- Compute totals whenever saleOrderData changes
  useEffect(() => {
    if (saleOrderData) {
      const subTotalCalc = saleOrderData?.sales_details?.reduce(
        (acc, item) => acc + Number(item.salePrice) * Number(item.qty),
        0,
      );
      setSubTotal(subTotalCalc);

      const totalQty = saleOrderData?.sales_details?.reduce(
        (acc, item) => acc + Number(item.qty),
        0,
      );

      let discountVal;
      if (saleOrderData?.discountType === "Flat Discount") {
        discountVal = Number(saleOrderData?.fDiscount);
      } else if (saleOrderData?.discountType?.toLowerCase() === "discount") {
        discountVal = Number((saleOrderData?.discount / 100) * subTotalCalc);
      }

      const finalDiscount = discountVal ? discountVal : 0;
      const taxVal = saleOrderData?.vat
        ? (Number(saleOrderData?.vat) / 100) * (subTotalCalc - finalDiscount)
        : 0;

      const calcTotal = subTotalCalc + taxVal - finalDiscount;

      const [name, phone, address] = saleOrderData?.outTransportInfo
        ?.split(",")
        .map((item) => item.trim());

      setTransportObj({ name, phone, address });
      setTotalAmount(calcTotal);
      setTotalTax(taxVal);
      setTotalDiscount(finalDiscount);
      setTotalQuantity(totalQty);
    }
  }, [saleOrderData]);

  const { darkMode } = useSelector((state) => state.layout);

  // -- Render
  return (
    <div>
      <div className="flex items-center justify-between gap-6">
        <Link to={`/old-egg-sales/sales-orders`}>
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
            <Renderer permissions={[permissions.salesOrder.invoice]}>
              <option value="Invoice" className="">
                Invoice
              </option>
              <option value="POS Invoice" className="">
                POS Invoice
              </option>
            </Renderer>
            <Renderer permissions={[permissions.salesOrder.challan]}>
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
                            : "Fair Farms"}
                        </h2>
                        <p>
                          <span className="font-semibold">Head Office: </span>
                          {companyData?.addressEn ||
                            "Motijheel, Dhaka, Bangladesh"}
                        </p>
                        <p>
                          <span className="font-semibold">Main Factory: </span>
                          Gazipur, Dhaka, Bangladesh
                        </p>
                        <p>
                          <span className="font-semibold">Phone: </span>
                          {companyData?.phone || "+880 1700-000003"},
                          <span className="font-semibold">Mobile: </span>
                          {companyData?.mobile || "+880 1700-000004"}
                        </p>

                        <p>
                          <span className="font-semibold">Email: </span>
                          {companyData?.email || "fairfarms@gmail.com"},
                          <span className="font-semibold">Website: </span>
                          {companyData?.website || "https://www.fairfarms.com"}
                        </p>
                      </div>
                    </td>

                    {/* Barcode Section */}
                    <td className="w-1/3 text-sm">
                      <div className="flex flex-col items-center">
                        <Barcode
                          height={60}
                          value={`${saleOrderData?.saleId}`}
                          displayValue={false}
                        />
                      </div>
                      <div className="ml-12 flex flex-col">
                        <p className="mt-2 font-semibold">
                          <span className="font-bold">Invoice No:</span>{" "}
                          {saleOrderData?.saleId}
                        </p>
                        <p className="font-bold">
                          <span className="font-bold">Sales Point: </span>
                          {saleOrderData?.sector}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Invoice Date:</span>{" "}
                          {dayjs()?.format("MMMM D, YYYY")}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Due Date: </span>
                          {dayjs(saleOrderData?.invoiceDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>

                        <p>
                          <span className="font-semibold">Sales Person: </span>
                          {saleOrderData?.employeeName}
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
                    <th className="border border-gray-300 p-2">Driver Info</th>
                    <th className="border border-gray-300 p-2">Due Date</th>
                    <th className="border border-gray-300 p-2">
                      Payment Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center text-sm">
                    <td className="border border-gray-300 p-2">
                      {saleOrderData?.dealer?.name}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {saleOrderData?.outTransportInfo}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {dayjs(saleOrderData?.dueDate)?.format("MMMM D, YYYY")}
                    </td>
                    <td className="border border-gray-300 p-2">
                      Due Upon Receipt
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
                    <th className="border border-gray-300 p-2">Sale Price</th>
                    <th className="border border-gray-300 p-2">Qty</th>
                    <th className="border border-gray-300 p-2">UB No</th>
                    <th className="border border-gray-300 p-2">Total Price</th>
                  </tr>
                </thead>
                <tbody>
                  {saleOrderData?.sales_details?.map((saleData) => (
                    <tr key={saleData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {saleData?.product?.productName}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.unit?.name}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.salePrice}/-
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.qty}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.unitBatchNo}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.salePrice * saleData?.qty}/-
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="flex flex-col items-start justify-between pt-5 text-sm sm:flex-row">
              <div className="flex items-center gap-1">
                <p className="font-semibold">Amount in words: </p>
                <p>{convertAmountIntoWords(totalAmount)}</p>
              </div>
              <div className="flex flex-col gap-1">
                <p
                  className={`w-52 ${
                    darkMode && "text-gray-600"
                  } flex items-center justify-between gap-2 rounded bg-gray-200 py-1 pl-6 pr-3`}
                >
                  <span>Subtotal:</span>{" "}
                  <span>{subTotal && subTotal.toFixed(2)}/-</span>
                </p>
                <p
                  className={`w-52 ${
                    darkMode && "text-gray-600"
                  } flex items-center justify-between gap-2 rounded bg-gray-200 py-1 pl-6 pr-3`}
                >
                  <span>Discount:</span>{" "}
                  <span>{totalDiscount && totalDiscount.toFixed(2)}/-</span>
                </p>
                <p
                  className={`w-52 ${
                    darkMode && "text-gray-600"
                  } flex items-center justify-between gap-2 rounded bg-gray-200 py-1 pl-6 pr-3`}
                >
                  <span>Sales Tax:</span>{" "}
                  <span>{totalTax && totalTax.toFixed(2)}/-</span>
                </p>
                <p
                  className={`w-52 font-bold ${
                    darkMode && "text-gray-600"
                  } flex items-center justify-between gap-2 rounded bg-gray-200 py-1 pl-6 pr-3`}
                >
                  <span>Total:</span>{" "}
                  <span>{totalAmount && totalAmount.toFixed(2)}/-</span>
                </p>
              </div>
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
                  <span className="w-2/3 border-t border-gray-400 pt-1 text-center text-gray-600 lg:w-1/2">
                    Managing Director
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
            <section className="force-print-pc-layout mb-8 flex flex-col items-center gap-6 md:flex-row">
              {/* company data  */}
              <div className="flex flex-1 justify-center border-gray-300 lg:border-r">
                <img
                  src={companyData?.image ? companyData?.image : Logo}
                  alt="company logo"
                  className="h-auto w-36"
                />
              </div>
              {/* company details  */}
              <div className="flex flex-[2] flex-col items-center border-gray-300 text-sm lg:border-r">
                <div className="flex flex-col gap-0.5">
                  <h2 className="text-lg font-bold">
                    {companyData?.nameEn ? companyData?.nameEn : "Fair Farms"}
                  </h2>
                  <p className="text-sm">
                    <span className="font-semibold">Head Office: </span>{" "}
                    <span>
                      {companyData?.addressEn
                        ? companyData?.addressEn
                        : "Motijheel, Dhaka, Bangladesh"}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Main Factory: </span>{" "}
                    <span>Gazipur, Dhaka, Bangladesh</span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Phone: </span>{" "}
                    <span>
                      {companyData?.phone ? companyData?.phone : "+880 1700-000003"}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Mobile: </span>{" "}
                    <span>
                      {companyData?.mobile
                        ? companyData?.mobile
                        : "+880 1700-000004"}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Email: </span>{" "}
                    <span>
                      {companyData?.email
                        ? companyData?.email
                        : "fairfarms@gmail.com"}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Website: </span>{" "}
                    <span>
                      {companyData?.website
                        ? companyData?.website
                        : "https://www.fairfarms.com"}
                    </span>
                  </p>
                </div>
              </div>
              {/* barcode section  */}
              <div className="flex flex-1 flex-col items-start text-sm">
                <div className="text-start">
                  <Barcode
                    height={60}
                    value={`${saleOrderData?.saleId}`}
                    displayValue={false}
                  />
                  <div className="ml-2">
                    <p className="text-sm font-semibold">
                      <span className="font-bold">Invoice No:</span>{" "}
                      {saleOrderData?.saleId}
                    </p>
                    <p className="mb-2 text-sm font-semibold">
                      <span className="font-bold">Date:</span>{" "}
                      {dayjs()?.format("MMMM D, YYYY")}
                    </p>
                  </div>
                </div>
                <p className="ml-2">
                  <span className="font-semibold">Due Date: </span>{" "}
                  <span>
                    {dayjs(saleOrderData?.invoiceDate)?.format("MMMM D, YYYY")}
                  </span>
                </p>
                <p className="ml-2">
                  <span className="font-semibold">Sales Point: </span>{" "}
                  <span>{saleOrderData?.sector}</span>
                </p>
                <p className="ml-2">
                  <span className="font-semibold">Sales Person: </span>{" "}
                  <span>{saleOrderData?.employeeName}</span>
                </p>
              </div>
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
                    <th className="border border-gray-300 p-2">Driver Info</th>
                    <th className="border border-gray-300 p-2">Due Date</th>
                    <th className="border border-gray-300 p-2">
                      Payment Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center text-sm">
                    <td className="border border-gray-300 p-2">
                      {saleOrderData?.dealer?.name}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {saleOrderData?.outTransportInfo}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {dayjs(saleOrderData?.dueDate)?.format("MMMM D, YYYY")}
                    </td>
                    <td className="border border-gray-300 p-2">
                      Due Upon Receipt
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
                    <th className="border border-gray-300 p-2">
                      Unit Batch No
                    </th>
                    <th className="border border-gray-300 p-2">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {saleOrderData?.sales_details?.map((saleData) => (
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
                        {saleData?.qty}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
                  <span className="md:1/2 w-2/3 border-t border-gray-400 pt-1 text-center text-gray-600 lg:w-1/2">
                    Managing Director
                  </span>
                </div>
              </div>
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
              {companyData?.nameEn ? companyData?.nameEn : "Fair Farms"}
            </p>
            <p className="mr-4 text-center text-xs">
              <span className="font-semibold">Mobile: </span>
              <span>{companyData?.mobile || "+880 1700-000004,+880 1700-000003"}</span>
            </p>

            <p className="text-center text-xs">
              {companyData?.email || "fairfarms@gmail.com"}
            </p>
            <p className="mb-2 text-center text-xs">
              {companyData?.addressEn || "Boshila , Mohammadpur, Dhaka-1207"}
            </p>
            <p className="text-center text-xs font-bold">~~ Sales Invoice ~~</p>

            <div className="mb-1 flex items-center justify-center text-xs">
              <span className="font-semibold">Inv. Date:</span>
              <p>{dayjs(saleOrderData?.invoiceDate).format("D,MMMM YYYY")}</p>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Dealer / Driver Info */}
            <div className="mr-4 text-xs font-bold">
              <div className="mb-1 flex justify-between">
                <span className="font-bold">Dealer</span>
                <span>{saleOrderData?.dealer?.name}</span>
              </div>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Header */}
            <div className="mb-1 flex w-full gap-2 text-xs font-bold">
              <span className="w-[40%]">Item</span>
              <span className="w-[15%]">Price</span>
              <span className="w-[15%]">Qty</span>
              <span className="w-[18%]">Amount</span>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Body */}
            <div className="flex flex-col gap-1 text-xs font-semibold">
              {saleOrderData?.sales_details?.map((saleData) => (
                <div key={saleData?.id} className="flex gap-2">
                  <span className="w-[40%]">
                    {saleData?.product?.productName}
                  </span>
                  <span className="w-[15%]">{saleData?.salePrice}</span>
                  <span className="w-[15%]">{saleData?.qty}</span>
                  <span className="w-[18%]">
                    {saleData?.salePrice * saleData?.qty}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-black my-1 border-t"></div>

            {/* Totals */}
            <div className="text-xs font-bold">
              <div className="mr-4 flex justify-between">
                <span className="font-bold">Subtotal</span>
                <span>{subTotal}</span>
              </div>
              <div className="mr-4 flex justify-between">
                <span className="font-bold">Discount</span>
                <span>{totalDiscount}</span>
              </div>
              <div className="mr-4 flex justify-between">
                <span className="font-bold">Tax ({saleOrderData?.vat}%)</span>
                <span>{totalTax}</span>
              </div>
              <div className="border-black my-1 border-t"></div>

              <div className="mb-1 mr-4 flex justify-between">
                <span className="font-bold">Total</span>
                <span className="font-bold">{totalAmount}</span>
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
              Order #{saleOrderData?.saleId}
            </p>

            {/* Barcode */}
            <div className="flex justify-center text-xs">
              <Barcode
                height={50}
                width={2}
                fontSize={12}
                value={saleOrderData?.saleId}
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
              {companyData?.nameEn ? companyData?.nameEn : "Fair Farms"}
            </p>
            <p className="mr-4 text-center text-xs">
              <span className="font-semibold">Mobile: </span>
              <span>{companyData?.mobile || "+880 1700-000004,+880 1700-000003"}</span>
            </p>

            <p className="text-center text-xs">
              {companyData?.email || "fairfarms@gmail.com"}
            </p>
            <p className="mb-2 text-center text-xs">
              {companyData?.addressEn || "Boshila , Mohammadpur, Dhaka-1207"}
            </p>
            <p className="text-center text-xs font-bold">
              ~~Delivery Challan ~~
            </p>

            <div className="mb-1 flex items-center justify-center text-xs">
              <span className="font-semibold">Inv. Date:</span>
              <p>{dayjs(saleOrderData?.invoiceDate).format("D,MMMM YYYY")}</p>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Dealer / Driver Info */}
            <div className="mr-4 text-xs font-bold">
              <div className="mb-1 flex justify-between">
                <span className="font-bold">Dealer</span>
                <span>{saleOrderData?.dealer?.name}</span>
              </div>
              <div className="border-black my-1 border-t"></div>

              <div className="mb-1 flex justify-between">
                <span className="font-bold">D Address:</span>
                <span>{saleOrderData?.deliveryAddress}</span>
              </div>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Header */}
            <div className="mb-1 mr-4 flex w-full gap-2 text-xs font-bold">
              <span className="w-[70%]">Item</span>
              <span className="w-[30%]">Quantity</span>
            </div>
            <div className="border-black my-1 border-t"></div>

            {/* Items Table Body */}
            <div className="mr-4 flex flex-col gap-1 text-xs font-semibold">
              {saleOrderData?.sales_details?.map((saleData) => (
                <div key={saleData?.id} className="flex gap-2">
                  <span className="w-[70%]">
                    {saleData?.product?.productName}
                  </span>
                  <span className="w-[30%]">{saleData?.qty}</span>
                </div>
              ))}
            </div>

            <div className="border-black my-1 border-t"></div>

            {/* Total Quantity */}
            <div className="mb-1 mr-4 flex justify-between text-xs font-semibold">
              <span className="font-semibold">Total Quantity</span>
              <span>{totalQuantity}</span>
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
              Order #{saleOrderData?.saleId}
            </p>

            {/* Barcode */}
            <div className="flex justify-center text-xs">
              <Barcode
                height={50}
                width={2}
                fontSize={12}
                value={saleOrderData?.saleId}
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

export default SalesOrderInvoice;
