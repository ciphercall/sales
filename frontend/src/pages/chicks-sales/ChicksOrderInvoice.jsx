import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import ChicksDocumentActions from "./ChicksDocumentActions";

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
import "./ChicksOrderInvoice.css";
import ChicksPosReceipt from "./ChicksPosReceipt";
import { printChicksDocument } from "./printChicksDocument";

const ChicksOrderTerms = () => (
  <section className="chicks-document-terms">
    <h3>Terms &amp; Conditions</h3>
    <p>Please check the order details and follow the instructions below.</p>
    <ol>
      <li>
        Verify the chicks breed, batch number, quantity and box count at the
        time of delivery.
      </li>
      <li>
        Report any shortage or visible delivery issue to the sales
        representative immediately upon receipt.
      </li>
      <li>
        Follow the hatchery's handling, transport and brooding instructions to
        ensure proper care of the chicks.
      </li>
      <li>
        Complete payment according to the invoice amount, due date and agreed
        payment terms. Keep this document for your records.
      </li>
    </ol>
  </section>
);

const ChicksOrderInvoice = () => {
  //need for get sale data
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const chicksId = searchParams.get("id");

  const [chicksOrderData, setChicksOrderData] = useState(null);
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
  const [othersCost, setOthersCost] = useState(0);
  const [advanceAmount, setAdvanceAmount] = useState(0);
  const [dueAmount, setDueAmount] = useState(0);
  const [vat, setVat] = useState(0);
  const [totalBoxQuantity, setTotalBoxQuantity] = useState(0);

  const [returnAmount, setReturnAmount] = useState(0);
  const [netAmount, setNetAmount] = useState(0);

  const handlePrint = (ref, options = {}) => {
    if (ref?.current) printChicksDocument(ref.current, options);
  };

  console.log("chicksOrderData", chicksOrderData);

  // -- On load, fetch from localStorage and do checks
  useEffect(() => {
    let localStorageSaleData;
    try {
      localStorageSaleData = JSON.parse(localStorage.getItem("chicksOrder"));
    } catch {
      navigate("/chicks-orders", { replace: true });
      return;
    }

    if (
      !localStorageSaleData ||
      Number(chicksId) !== Number(localStorageSaleData.id)
    ) {
      navigate("/chicks-orders");
    } else {
      setChicksOrderData({
        ...localStorageSaleData,
        sector:
          localStorageSaleData.sector?.name || localStorageSaleData.sector,
        dealer: {
          ...localStorageSaleData.dealer,
          name:
            localStorageSaleData.dealer?.tradeName ||
            localStorageSaleData.dealer?.name,
        },
        employee: {
          ...localStorageSaleData.employee,
          name:
            localStorageSaleData.employee?.employeeName ||
            localStorageSaleData.employee?.name,
        },
      });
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
  }, [chicksId, navigate]);

  useEffect(() => {
    if (chicksOrderData) {
      // Step 1: Subtotal (sum of line salePrice)
      const subTotalCalc = chicksOrderData?.chicks_details?.reduce(
        (acc, item) => acc + Number(item.salePrice || 0),
        0,
      );
      const subtotalamount = Number(chicksOrderData?.subTotal || 0);

      setSubTotal(subtotalamount);

      // Step 2: Quantity
      const totalQty = chicksOrderData?.chicks_details?.reduce(
        (acc, item) => acc + Number(item.saleQty || 0),
        0,
      );
      setTotalQuantity(totalQty);
      const totalBoxQty = chicksOrderData?.chicks_details?.reduce(
        (acc, item) => acc + Number(item.boxQty || 0),
        0,
      );
      setTotalBoxQuantity(totalBoxQty);

      // Step 3: Discount

      let discountVal = 0;

      if (chicksOrderData?.discountType === "Flat Discount") {
        discountVal =
          Number(chicksOrderData?.discount || 0) +
          Number(chicksOrderData?.fDiscount || 0);
      } else if (chicksOrderData?.discountType?.toLowerCase() === "discount") {
        discountVal =
          (Number(chicksOrderData?.discount || 0) / 100) * subTotalCalc +
          Number(chicksOrderData?.fDiscount || 0);
      } else {
        discountVal = Number(chicksOrderData?.fDiscount || 0);
      }

      setTotalDiscount(discountVal);

      // Step 4: VAT (as percentage of subtotal after discount)
      const vatPercent = Number(chicksOrderData?.vat || 0);
      const taxVal = ((subTotalCalc - discountVal) * vatPercent) / 100;
      setTotalTax(taxVal);

      // Step 5: Extra costs
      const transport = Number(chicksOrderData?.transportCost || 0);
      const others = Number(
        chicksOrderData?.othersCost?.original?.othersMoney || 0,
      );

      // console.log('othercosts', others);

      setTransportCost(transport);
      setOthersCost(others);

      // Step 6: Advance amount
      const advance = Number(chicksOrderData?.advanceAmount || 0);
      setAdvanceAmount(advance);

      // Step 7: Final total
      const total = subTotalCalc - discountVal + taxVal + transport + others;
      // const totalRounded = Number(total.toFixed(2));
      const totalRounded = Number(chicksOrderData?.totalAmount || 0);
      setTotalAmount(totalRounded);

      // Step 8: Due amount
      const due = Number(chicksOrderData?.dueAmount || 0);
      setDueAmount(Number(due.toFixed(2)));

      // Step 9: Parse transport info (optional)

      // ✅ Return amount & Net amount calculation
      // const returnTotal = chicksOrderData?.chicks_returns?.reduce(
      //   (acc, item) => {
      //     return acc + Number(item.return_amount || 0);
      //   },
      //   0,
      // );
      // setReturnAmount(returnTotal);

      // const net = totalRounded - returnTotal;
      const net = totalRounded;
      setNetAmount(net);
    }
  }, [chicksOrderData]);

  const { darkMode } = useSelector((state) => state.layout);

  // -- Render
  return (
    <div className="chicks-order-invoice">
      <div className="chicks-invoice-toolbar flex flex-wrap items-center justify-between gap-4">
        <div className="chicks-invoice-heading">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
            Chicks Sales
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {invoiceType.includes("Challan")
              ? "Delivery Challan"
              : "Sales Invoice"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Order #{chicksOrderData?.chicksId || "—"}
          </p>
        </div>
        <div className="chicks-document-actions">
          <Link to={`/chicks-orders`} className="chicks-document-back">
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="chicks-action-button chicks-back-button"
            />
          </Link>
          <div className="chicks-document-select">
            <label
              htmlFor="chicks-document-type"
              className="text-sm font-medium"
            >
              Document
            </label>
            <select
              id="chicks-document-type"
              onChange={(e) => setInvoiceType(e.target.value)}
              value={invoiceType}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800"
            >
              <Renderer permissions={[permissions.chicksSale.invoiceChicks]}>
                <option value="Invoice" className="">
                  Invoice
                </option>
                <option value="POS Invoice" className="">
                  POS Invoice
                </option>
              </Renderer>
              <Renderer permissions={[permissions.chicksSale.challanChicks]}>
                <option value="Challan" className="">
                  Challan
                </option>
                <option value="POS Challan" className="">
                  POS Challan
                </option>
              </Renderer>
            </select>
          </div>
          <Button
            text="Print"
            icon="heroicons:printer"
            className="chicks-action-button chicks-print-button"
            onClick={() => {
              const refs = {
                Invoice: invoiceRef,
                Challan: challanRef,
                "POS Invoice": posInvoiceRef,
                "POS Challan": posChallanRef,
              };
              const isChallan = invoiceType.includes("Challan");
              handlePrint(
                refs[invoiceType],
                isChallan
                  ? {
                      copies: 2,
                      labels: ["OFFICE COPY", "CUSTOMER COPY"],
                      pageBreakBetween: invoiceType === "Challan",
                    }
                  : {},
              );
            }}
          />
        </div>
      </div>
      <br />

      {/* ==========================
          INVOICE (useReactToPrint)
      =========================== */}
      {invoiceType === "Invoice" && (
        <div>
          <div
            className="chicks-invoice-document rounded-lg border border-amber-500 p-6 dark:border-yellow-900"
            ref={invoiceRef}
          >
            {/* ----- Invoice Content Start ----- */}
            <section className="chicks-document-header mb-4">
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
                          {chicksOrderData?.description}
                        </p>
                      </div>
                    </td>

                    {/* Barcode Section */}
                    <td className="w-1/3 text-sm">
                      <div className="flex flex-col items-center">
                        <Barcode
                          height={60}
                          value={`${chicksOrderData?.chicksId}`}
                          displayValue={false}
                        />
                      </div>
                      <div className="ml-12 flex flex-col">
                        <p className="mt-2 font-semibold">
                          <span className="font-bold">Invoice No:</span>{" "}
                          {chicksOrderData?.chicksId}
                        </p>
                        <p className="font-bold">
                          <span className="font-bold">Sales Point: </span>
                          {chicksOrderData?.sector}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Invoice Date:</span>{" "}
                          {dayjs(chicksOrderData?.invoiceDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Due Date: </span>
                          {dayjs(chicksOrderData?.dueDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>

                        <p>
                          <span className="font-semibold">Sales Person: </span>
                          {chicksOrderData?.employee?.name}
                        </p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="chicks-document-title mb-8">
              <div className="border border-gray-300 py-2">
                <h2 className="text-center text-xl font-bold text-amber-600 dark:text-amber-400">
                  Sales Invoice
                </h2>
              </div>
            </section>

            {/* user details Section */}
            <section className="chicks-document-parties mb-10 w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-amber-500 text-sm text-white dark:bg-yellow-900">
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
                      <strong> {chicksOrderData?.dealer?.name}</strong>
                      <br />
                      <span className="font-bold">Mobile No: </span>
                      <span>
                        <strong>{chicksOrderData?.dealer?.phone}</strong>
                      </span>
                      {/* {chicksOrderData?.dealer?.name} <br /> Mobile No:{" "}
                      {chicksOrderData?.dealer?.phone} */}
                    </td>
                    <td className="border border-gray-300 p-2 font-semibold">
                      {chicksOrderData?.deliveryAddress}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {chicksOrderData?.billingAddress}
                    </td>

                    <td className="border border-gray-300 p-2">
                      {transportObj?.name || "—"}
                    </td>
                    <td className="border border-gray-300 p-2 font-bold">
                      {chicksOrderData?.paymentStatus}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Details Section */}
            <section className="chicks-document-items w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-amber-500 text-sm text-white dark:bg-yellow-900">
                    <th className="border border-gray-300 p-2">Product Name</th>
                    <th className="border border-gray-300 p-2">UB No</th>

                    <th className="border border-gray-300 p-2">S Qty</th>

                    <th className="border border-gray-300 p-2">Sale Price</th>
                    <th className="border border-gray-300 p-2">Total Price</th>
                  </tr>
                </thead>
                <tbody>
                  {chicksOrderData?.chicks_details?.map((saleData) => (
                    <tr key={saleData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {saleData?.product?.productName}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.batchNo}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {/* {saleData?.qty} */}
                        {`${saleData.saleQty} Pcs (${saleData.boxQty} Box)`}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.salePrice}/-
                      </td>

                      <td className="border border-gray-300 p-2">
                        {(saleData?.salePrice * saleData?.saleQty || 0).toFixed(
                          2,
                        )}
                        /-
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="chicks-document-summary">
              <div className="chicks-document-words">
                <p className="font-semibold">Amount in words</p>
                <p>{convertAmountIntoWords(totalAmount)}</p>
                <p className="mt-3 text-xs">
                  Total quantity: {totalQuantity} Pcs ({totalBoxQuantity} Box)
                </p>
              </div>
              <table className="chicks-document-totals">
                <tbody>
                  {[
                    ["Subtotal", subTotal],
                    ["Transport", transportCost],
                    ["Others Cost", othersCost],
                    ["VAT", totalTax],
                    ["Discount", totalDiscount],
                    ["Advance", advanceAmount],
                    ["Due", dueAmount],
                    ["Total", totalAmount],
                    ["Net Payable", netAmount],
                  ].map(([label, amount]) => (
                    <tr
                      key={label}
                      className={
                        label === "Net Payable" ? "chicks-document-payable" : ""
                      }
                    >
                      <th scope="row">{label}</th>
                      <td>
                        {Number(amount || 0).toLocaleString("en-BD", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                        /-
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {chicksOrderData?.note && (
              <section className="chicks-document-note mt-6 text-sm">
                <strong>Note: </strong>
                {chicksOrderData.note}
              </section>
            )}

            <ChicksOrderTerms />

            <section className="chicks-document-signatures grid grid-cols-3 gap-6">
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
                    For Demo Chicks
                  </span>
                </div>
              </div>
            </section>
            {/* ----- Invoice Content End ----- */}
          </div>
          <ChicksDocumentActions onPrint={() => handlePrint(invoiceRef, {})} />
        </div>
      )}

      {/* ==========================
          CHALLAN (useReactToPrint)
      =========================== */}
      {invoiceType === "Challan" && (
        <div>
          <div
            className="chicks-invoice-document rounded-lg border border-amber-500 p-6 dark:border-yellow-900"
            ref={challanRef}
          >
            {/* ----- Challan Content Start ----- */}

            <section className="chicks-document-header mb-4">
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
                          {chicksOrderData?.description}
                        </p>
                      </div>
                    </td>

                    {/* Barcode Section */}
                    <td className="w-1/3 text-sm">
                      <div className="flex flex-col items-center">
                        <Barcode
                          height={60}
                          value={`${chicksOrderData?.chicksId}`}
                          displayValue={false}
                        />
                      </div>
                      <div className="ml-12 flex flex-col">
                        <p className="mt-2 font-semibold">
                          <span className="font-bold">Invoice No:</span>{" "}
                          {chicksOrderData?.chicksId}
                        </p>
                        <p className="font-bold">
                          <span className="font-bold">Sales Point: </span>
                          {chicksOrderData?.sector}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Invoice Date:</span>{" "}
                          {dayjs(chicksOrderData?.invoiceDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Due Date: </span>
                          {dayjs(chicksOrderData?.dueDate)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>

                        <p>
                          <span className="font-semibold">Sales Person: </span>
                          {chicksOrderData?.employee?.name}
                        </p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="chicks-document-title mb-8">
              <div className="border border-gray-300 py-2">
                <h2 className="text-center text-xl font-bold text-amber-600 dark:text-amber-400">
                  Delivery Challan
                </h2>
              </div>
            </section>

            {/* user details Section */}
            <section className="chicks-document-parties mb-10 w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-amber-500 text-sm text-white dark:bg-yellow-900">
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
                      <strong> {chicksOrderData?.dealer?.name}</strong>
                      <br />
                      <span className="font-bold">Mobile No: </span>
                      <span>
                        <strong>{chicksOrderData?.dealer?.phone}</strong>
                      </span>
                    </td>
                    <td className="border border-gray-300 p-2">
                      {chicksOrderData?.deliveryAddress}
                    </td>

                    <td className="border border-gray-300 p-2">
                      {transportObj?.name || "—"}
                    </td>
                    <td className="border border-gray-300 p-2 font-bold">
                      {chicksOrderData?.paymentStatus}
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            {/* Details Section */}
            <section className="chicks-document-items w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-amber-500 text-sm text-white dark:bg-yellow-900">
                    <th className="border border-gray-300 p-2">SN</th>

                    <th className="border border-gray-300 p-2">Product Name</th>
                    <th className="border border-gray-300 p-2">Batch No</th>
                    <th className="border border-gray-300 p-2">S Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {chicksOrderData?.chicks_details?.map((saleData, index) => (
                    <tr key={saleData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {index + 1}.
                      </td>
                      <td className="border border-gray-300 p-2">
                        {saleData?.product?.productName}
                      </td>

                      <td className="border border-gray-300 p-2">
                        {saleData?.batchNo}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {/* {saleData?.qty} */}
                        {`${saleData.saleQty} Pcs (${saleData.boxQty} Box)`}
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
                {totalQuantity}Pcs ({totalBoxQuantity}Box)
              </span>
            </div>

            <section className="chicks-document-signatures grid grid-cols-3 gap-6">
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
                    For Demo Chicks
                  </span>
                </div>
              </div>
            </section>
            {/* ----- Challan Content End ----- */}
          </div>
          <ChicksDocumentActions
            onPrint={() =>
              handlePrint(challanRef, {
                copies: 2,
                labels: ["OFFICE COPY", "CUSTOMER COPY"],
                pageBreakBetween: true,
              })
            }
          />
        </div>
      )}

      {/* ***************************************
  POS INVOICE (popup print)
*************************************** */}
      {invoiceType === "POS Invoice" && (
        <div>
          <ChicksPosReceipt
            ref={posInvoiceRef}
            challan={false}
            order={chicksOrderData}
            company={companyData}
            logo={Logo}
            totals={{
              subTotal,
              transportCost,
              othersCost,
              totalTax,
              totalDiscount,
              advanceAmount,
              dueAmount,
              totalAmount,
              totalQuantity,
              totalBoxQuantity,
            }}
          />
          {/* Print Buttons (hidden in print) */}
          <ChicksDocumentActions
            onPrint={() => handlePrint(posInvoiceRef, {})}
          />
        </div>
      )}

      {/* ***************************************
  POS CHALLAN (popup print)
*************************************** */}
      {invoiceType === "POS Challan" && (
        <div>
          <ChicksPosReceipt
            ref={posChallanRef}
            challan={true}
            order={chicksOrderData}
            company={companyData}
            logo={Logo}
            totals={{
              subTotal,
              transportCost,
              othersCost,
              totalTax,
              totalDiscount,
              advanceAmount,
              dueAmount,
              totalAmount,
              totalQuantity,
              totalBoxQuantity,
            }}
          />
          {/* Print Buttons (hidden in print) */}
          <ChicksDocumentActions
            onPrint={() =>
              handlePrint(posChallanRef, {
                copies: 2,
                labels: ["OFFICE COPY", "CUSTOMER COPY"],
                pageBreakBetween: false,
              })
            }
          />
        </div>
      )}
    </div>
  );
};

export default ChicksOrderInvoice;
