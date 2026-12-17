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
import { useReactToPrint } from "react-to-print";
import { useSelector } from "react-redux";
import { convertAmountIntoWords } from "@/helpers/convertAmountIntoWords";
import CompanyService from "@/services/CompanyService";
import Renderer from "@/components/ui/authorization/Renderer";
import permissions from "@/constant/permissions";

const handlePrint = (ref) => {
  const printContent = ref.current.innerHTML;

  const popupWindow = window.open("", "_blank", "width=800,height=600");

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

  // const printStyles = `
  //   @page {
  //     margin: 0.1in;
  //     size: auto;
  //   }
  //   body {
  //     margin: 0.1in;
  //     font-family: Arial, sans-serif;
  //     padding: 0;
  //     width: 100%;
  //     box-sizing: border-box;

  //      fontFamily:SolaimanLipi, sans-serif;
  //   }
  //   .print-container {
  //     max-width: 100%;
  //     margin: 0 auto;
  //     overflow: hidden;
  //     box-sizing: border-box;
  //     // padding: 0px 25px 0px 0px;
  //     margin: 0px 25px 0px 0px;

  //   }
  //   .max-w-xs {
  //     width: 300px;
  //   }
  //   table {
  //     width: 100%;
  //     border-collapse: collapse;
  //   }
  //   th, td {
  //     word-wrap: break-word;
  //     text-align: left;
  //   }
  //   @media print {
  //     .no-print {
  //       display: none !important;
  //     }
  //   }
  // `;

  const printStyles = `
  @page {
    margin: 0.1in;
    size: auto;
  }
  body {
    margin: 0.1in;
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

    .print-header-row {
      background-color: #364E4F !important;
      color: white !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    th {
      text-align: center !important;
      font-size: 10px !important;
    }

    td {
      text-align: center !important;
      font-size: 10px !important;
    }
  }
`;

  popupWindow.document.open();
  popupWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Print Preview</title>
      <style>
        ${styles}
      </style>
      <style>
        ${printStyles}
      </style>
    </head>
    <body>
      <div class="print-container">
        ${printContent}
      </div>
      <button class="no-print" onclick="window.print();" style="position: fixed; bottom: 20px; right: 20px; padding: 5px 20px; background-color: #007bff; color: #fff; border: none; border-radius: 5px; cursor: pointer;">Print</button>
    </body>
    </html>
  `);
  popupWindow.document.close();
};

const FeedTransferChallan = () => {
  //need for get sale data
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const trId = searchParams.get("id");

  const [feedTransferData, setFeedTransferData] = useState(null);
  const [companyData, setCompanyData] = useState(null);
  const [challanType, setChallanType] = useState("Challan");

  // Refs for printing
  const challanRef = useRef();
  const posChallanRef = useRef();

  const [subTotal, setSubTotal] = useState(null);
  const [totalDiscount, setTotalDiscount] = useState(null);
  const [totalTax, setTotalTax] = useState(null);
  const [totalAmount, setTotalAmount] = useState(null);
  const [totalQuantity, setTotalQuantity] = useState(null);

  useEffect(() => {
    const localStorageSaleData = JSON.parse(
      localStorage.getItem("feedTransfer"),
    );
    if (!localStorageSaleData || Number(trId) !== localStorageSaleData?.id) {
      navigate("/feed-transfers");
    } else {
      setFeedTransferData(localStorageSaleData);

      const fetchCompanyDetails = async () => {
        try {
          const comData = await new CompanyService().getOne(
            localStorageSaleData?.company?.id,
          );
          setCompanyData(comData);
        } catch (error) {
          console.error("Error fetching company data:", error);
        }
      };

      if (localStorageSaleData?.company?.id) {
        fetchCompanyDetails();
      }
    }
  }, [trId, navigate]);

  const { darkMode } = useSelector((state) => state.layout);

  const totalQty = feedTransferData?.details?.reduce(
    (sum, item) => sum + (parseFloat(item?.qty) || 0),
    0,
  );

  const totalBag = feedTransferData?.details?.reduce(
    (sum, item) => sum + (parseFloat(item?.bagQty) || 0),
    0,
  );

  return (
    <div>
      {/* Wrap header controls in `no-print` so they're hidden in print */}
      <div className="no-print flex items-center justify-between gap-6">
        <Link to={`/feed-transfers`}>
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500 text-white"
          />
        </Link>
        <div>
          <Select
            value={challanType}
            onChange={(e) => setChallanType(e.target.value)}
            options={[
              { label: "Challan", value: "Challan" },
              { label: "POS Challan", value: "POS Challan" },
            ]}
            className="my-4 w-40"
          />
        </div>
      </div>

      <br />

      {challanType === "Challan" && (
        <div>
          <div
            className="ml-4 mt-4 rounded-lg border border-gray-300 p-6"
            ref={challanRef}
          >
            {/* <section className='mb-4'> */}
            {/* <section className='pt-4 pr-6 pb-4 pl-6 mb-4'> */}
            <section className="mb-4 p-2">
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
                            : "Demo Feed"}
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
                        {/* <p>
                          <span className='font-semibold'>Mobile: </span>
                          {
                            (companyData?.mobile || '+880 1700-000001',
                            '+880 1700-000012')
                          }
                        </p> */}
                        <p>
                          <span className="font-semibold">Mobile: </span>
                          {companyData?.mobile
                            ? companyData.mobile
                            : "+880 1700-000001, +880 1700-000012"}
                        </p>
                        <p>
                          <span className="font-semibold">Phone: </span>
                          {companyData?.phone
                            ? companyData.phone
                            : "+880 1700-000011, +880 1700-000010"}
                        </p>
                        {/* <p>
                          <span className='font-semibold'>Phone: </span>
                          {companyData?.phone || '+880 1700-000013'},
                        </p> */}

                        <p>
                          <span className="font-semibold">Email: </span>
                          {companyData?.email || "support@demo.local"}
                          {/* <span className='font-semibold'>Website: </span>
                          {companyData?.website ||
                            'https://sales.ciphercall.dev'} */}
                        </p>
                        <p>
                          <span className="font-bold">Depot: </span>
                          {feedTransferData?.description}
                        </p>
                      </div>
                    </td>

                    {/* Barcode Section */}
                    <td className="w-1/3 text-sm">
                      <div className="flex flex-col items-center">
                        <Barcode
                          height={60}
                          value={`${feedTransferData?.trId}`}
                          displayValue={false}
                        />
                      </div>
                      <div className="ml-12 flex flex-col">
                        <p className="mt-2 font-semibold">
                          <span className="font-bold">Challan No:</span>{" "}
                          {feedTransferData?.trId}
                        </p>
                        <p className="font-semibold">
                          <span className="font-semibold">Transfer Date:</span>{" "}
                          {dayjs(feedTransferData?.date)?.format(
                            "MMMM D, YYYY",
                          )}
                        </p>
                        <p className="font-bold">
                          <span className="font-bold">Transfer Head: </span>
                          {feedTransferData?.transferHead}
                        </p>
                        <p>
                          <span className="font-semibold">Transfer Type: </span>
                          {feedTransferData?.trType}
                        </p>
                        <p>
                          <span className="font-semibold">LoadBy: </span>
                          {feedTransferData?.labInfo?.name}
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
                  Transfer Challan
                </h2>
              </div>
            </section>

            {/* Transfer Information Section */}
            <section className="mb-8 w-full overflow-x-auto">
              <div className="overflow-hidden rounded-md border border-gray-400">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-700 text-sm font-semibold text-white">
                      <th className="border border-gray-300 px-3 py-3">
                        Transfer From
                      </th>
                      <th className="border border-gray-300 px-3 py-3 text-base font-bold">
                        Transfer To
                      </th>
                      <th className="border border-gray-300 px-3 py-3">
                        Transport Info
                      </th>
                      <th className="border border-gray-300 px-3 py-3">
                        Remarks
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-white text-sm text-gray-900">
                      <td className="border border-gray-300 text-center font-medium">
                        {feedTransferData?.fromStore || "--"}
                      </td>
                      <td className="border border-gray-300 text-center text-lg font-bold">
                        {feedTransferData?.tStore || "--"}
                      </td>
                      <td className="border border-gray-300 text-center leading-6">
                        <div>{feedTransferData?.transportType || "--"}</div>
                        <div>{feedTransferData?.vehicleNo || "--"}</div>
                        <div>
                          {feedTransferData?.driverName || "--"}{" "}
                          {feedTransferData?.mobile
                            ? `(${feedTransferData.mobile})`
                            : ""}
                        </div>
                      </td>
                      <td className="border border-gray-300 leading-6">
                        {feedTransferData?.note || "--"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* Details Section */}
            <section className="w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="print-header-row bg-[#364E4F] text-sm text-white">
                    <th className="border border-gray-300 p-2">Product Name</th>
                    <th className="border border-gray-300 p-2">Transfer For</th>
                    <th className="border border-gray-300 p-2">Qty</th>
                    {/* <th className='border border-gray-300 p-2'>Total Qty</th> */}
                    <th className="border border-gray-300 p-2">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {feedTransferData?.details?.map((transferData) => (
                    <tr key={transferData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {transferData?.product?.productName}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {transferData?.transferFor}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {/* {transferData?.qty} */}
                        {`${transferData.bagQty} Bag (${transferData.qty} Kg)`}
                      </td>
                      {/* <td className='border border-gray-300 p-2'>
                        {`${transferData.bagQty} Bag (${transferData.qty} Kg)`}
                      </td> */}
                      <td className="border border-gray-300 p-2">
                        {transferData?.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            {/* <section className='flex flex-col sm:flex-row items-start justify-between text-sm pt-5'>
              <div className='flex flex-col gap-1'>
                <p
                  className={`w-52 ${
                    darkMode && 'text-gray-600'
                  } bg-gray-200 flex items-center justify-between gap-2 pl-6 pr-3 py-1 rounded`}
                >
                  <span>Bag:</span> <span>{totalBag}</span>
                </p>
                <p
                  className={`w-52 ${
                    darkMode && 'text-gray-600'
                  } bg-gray-200 flex items-center justify-between gap-2 pl-6 pr-3 py-1 rounded`}
                >
                  <span>Kg:</span> <span>{totalQty}</span>
                </p>
              </div>
            </section> */}
            <div className="border-black my-1 mt-3 border-t"></div>
            <div className="mb-1 mr-10 flex justify-between text-sm font-bold">
              <span className="font-bold">Total Quantity</span>
              <span>
                {totalBag}Bag ({totalQty}Kg)
              </span>
            </div>
            {/* <section className='flex flex-col sm:flex-row items-start justify-end text-sm pt-5'>
              <div className='flex flex-col gap-1'>
                <p
                  className={`w-52 ${
                    darkMode && 'text-gray-600'
                  } bg-gray-200 flex items-center justify-between gap-2 pl-6 pr-3 py-1 rounded`}
                >
                  <span>
                    <strong>Total Bag:</strong>
                  </span>{' '}
                  <span>
                    <strong>{totalBag}</strong>
                  </span>
                </p>
                <p
                  className={`w-52 ${
                    darkMode && 'text-gray-600'
                  } bg-gray-200 flex items-center justify-between gap-2 pl-6 pr-3 py-1 rounded`}
                >
                  <span>
                    <strong>Total Kg:</strong>
                  </span>{' '}
                  <span>
                    <strong>{totalQty}</strong>
                  </span>
                </p>
              </div>
            </section> */}

            {/* terms and conditions */}
            {/* <section className='text-sm mt-8'>
              <p className='font-bold text-base'>Terms & Conditions</p>
              <p>
                This is your note where you can write your Note, Terms &
                Condition
              </p>
              <ol className='mt-2 ml-2 list-decimal list-inside flex flex-col gap-0.5'>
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
            </section> */}

            <section className="grid grid-cols-3 gap-6">
              <div className="flex min-h-[100px] flex-col items-center justify-end">
                <span className="w-1/2 border-t border-gray-400 pt-1 text-center text-gray-600">
                  Prepared By
                </span>
              </div>
              <div>
                <div className="flex min-h-[100px] flex-col items-center justify-end">
                  <span className="w-1/2 border-t border-gray-400 pt-1 text-center text-gray-600">
                    Authorized By
                  </span>
                </div>
              </div>
              <div>
                <div className="flex min-h-[100px] flex-col items-center justify-end">
                  <span className="w-2/3 border-t border-gray-400 pt-1 text-center text-gray-600 lg:w-1/2">
                    For Demo Feed
                  </span>
                </div>
              </div>
            </section>
          </div>
          {/* Print / Other Actions - hidden in print by .no-print */}
          <div className="no-print mt-6 flex items-center justify-center gap-2">
            <Button
              onClick={() => handlePrint(challanRef)}
              text="Print"
              className="btn-sm no-print !rounded-lg bg-success-600 text-white"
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

      {challanType === "POS Challan" && (
        <div>
          <div
            className="mx-auto max-w-xs border border-gray-300 bg-white p-4 shadow-lg"
            ref={posChallanRef}
            style={{
              color: "#000",
              fontSize: "8px",
              lineHeight: "0.7",
              margin: "0 auto",
              padding: "0 auto",
              fontFamily: "'SolaimanLipi', sans-serif",
            }}
          >
            <div
              className="flex justify-center"
              style={{
                color: "#000",
                margin: "0 auto",
                padding: "0 auto",
              }}
            >
              <img
                src={companyData?.image ? companyData?.image : Logo}
                alt="company logo"
                className="h-auto w-20"
              />
            </div>
            <p
              className="text-center text-lg font-bold"
              style={{
                color: "#000",
              }}
            >
              {companyData?.nameEn ? companyData?.nameEn : "Demo Feed"}
            </p>
            <p
              className="text-center text-sm font-bold"
              style={{
                color: "#000",
              }}
            >
              <span className="text-[13px] font-bold">Mobile: </span>
              <span className="text-[12px] font-bold">
                {companyData?.mobile ? companyData?.mobile : "+880 1705463375"}
              </span>
            </p>
            <p
              className="mb-2 text-center text-xs font-bold"
              style={{
                color: "#000",
              }}
            >
              {companyData?.addressEn ? (
                companyData.addressEn
              ) : (
                <>
                  3 123 Business Avenue
                  <br />
                  (NCC Bank Building)3rd Floor,
                  <br /> Moghbazar, Dhaka-1217
                </>
              )}
            </p>
            <p className="mb-3 text-center text-[14px] font-bold">
              ~~Challan~~
            </p>
            <div
              className="flex justify-center text-sm"
              style={{
                color: "#000",
                lineHeight: "0",
              }}
            >
              <p className="text-[12px] font-semibold">Transfer Date:</p>
              <p className="ml-2 text-[12px]">
                {dayjs(feedTransferData?.date)?.format("D MMMM, YYYY")}
              </p>
            </div>
            <div className="my-4 border-t border-gray-400"></div>
            <div
              className="flex flex-col justify-center text-sm"
              style={{
                color: "#000",
                lineHeight: "1",
              }}
            >
              <p className="text-center font-bold">Transfer From :</p>
              <p
                className="mt-1 text-center text-[12px] font-bold"
                style={{
                  color: "#000",
                }}
              >
                {feedTransferData?.fromStore}
              </p>
            </div>
            <div
              className="flex flex-col justify-center text-sm"
              style={{
                color: "#000",
                fontWeight: "bold",
                lineHeight: "1.0",
              }}
            >
              <p className="text-center font-bold">Transfer To :</p>
              <p className="mt-1 text-center text-[12px] font-semibold">
                {feedTransferData?.tStore}
              </p>
            </div>
            <div className="flex flex-col justify-center text-sm">
              <p className="text-center font-bold">Transfer Info :</p>
              <p className="mt-1 text-center text-[12px] font-semibold">
                {feedTransferData?.transportType}-{feedTransferData?.vehicleNo}
                <br />
                {feedTransferData?.driverName}-{feedTransferData?.mobile}
              </p>
            </div>
            <div className="my-2 border-t border-gray-200"></div>
            <div
              className="mb-2 flex w-full gap-3 text-[13px]"
              style={{
                color: "#000",
                fontWeight: "bold",
              }}
            >
              <span className="w-[60%] font-semibold">Item</span>
              <span className="flex w-[20%] justify-end font-semibold">
                Bag
              </span>
              <span className="flex w-[20%] justify-end font-semibold">Kg</span>
            </div>
            <div className="my-2 border-t border-gray-200"></div>
            <div
              className="mb-4 flex w-full flex-col gap-2 text-[12px]"
              style={{
                color: "#000",
                fontSize: "12px",
                fontWeight: "bold",
              }}
            >
              {feedTransferData?.details?.map((transferData) => (
                <div key={transferData?.id} className="flex w-full gap-2">
                  <span className="w-[60%]">
                    {/* {transferData?.product?.productName} */}
                    {transferData?.product?.shortName}
                  </span>
                  <span className="flex w-[20%] justify-end">
                    {transferData?.bagQty}
                  </span>
                  <span className="flex w-[20%] justify-end">
                    {transferData?.qty}
                  </span>
                </div>
              ))}
              {/* 👉 Totals Row */}
              <div className="mt-1 flex w-full gap-2 border-t border-gray-400 pt-1">
                <span className="w-[60%] text-right">Total:</span>
                <span className="flex w-[20%] justify-end">{totalBag}</span>
                <span className="flex w-[20%] justify-end">{totalQty}</span>
              </div>
            </div>
            {/* <div className='border-t border-gray-400 my-2'></div> */}
            <div
              className="my-0 flex w-[90%] justify-between text-[11px]"
              style={{
                color: "#000",
                fontWeight: "bold",
              }}
            >
              {/* <span> QTY {totalQty}</span> */}
              {/* <span>000000</span> */}
              {/* <div
                className='flex text-[11px] justify-between w-[90%] my-0'
                style={{ color: '#000', fontWeight: 'bold' }}
              >
                <span>Total Bag: {totalBag}</span>
                <span>Total KG: {totalQty}</span>
              </div> */}
            </div>
            <br />
            <div
              className="my-3 flex w-[95%] justify-between text-[12px]"
              style={{
                color: "#000",
                fontWeight: "bold",
              }}
            >
              <span>Sig: Sender</span>
              <span>Sig: Receiver</span>
            </div>
            <div className="my-2 border-t border-gray-400"></div>
            <p
              className="mb-1 text-center text-[10px] font-semibold"
              style={{
                color: "#000",
                fontFamily: "'SolaimanLipi', sans-serif",
              }}
            >
              বি. দ্র: দীর্ঘদিন সংরক্ষণের জন্য ফটোকপি করে রাখুন |
            </p>
            <div className="flex justify-center">
              <Barcode
                value={feedTransferData?.trId}
                width={1.5} // Controls the width of the bars
                height={25} // Controls the height of the barcode
                fontSize={11}
              />
            </div>
            <div className="my-4 border-t border-gray-200"></div>
          </div>
          {/* Print / Other Actions - hidden in print by .no-print */}
          <div className="no-print mt-6 flex items-center justify-center gap-2">
            <Button
              onClick={() => handlePrint(posChallanRef)}
              text="Print"
              className="btn-sm no-print !rounded-lg bg-success-600 text-white"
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

export default FeedTransferChallan;
