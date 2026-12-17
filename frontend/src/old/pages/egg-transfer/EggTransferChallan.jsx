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
import { useReactToPrint } from "react-to-print";
import { useSelector } from "react-redux";
import { convertAmountIntoWords } from "@/old/helpers/convertAmountIntoWords.js";
import CompanyService from "@/services/CompanyService.js";
import Renderer from "@/old/components/ui/authorization/Renderer.jsx";
import permissions from "@/old/constant/permissions.js";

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

const EggTransferChallan = () => {
  //need for get sale data
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const trId = searchParams.get("id");

  const [eggTransferData, setEggTransferData] = useState(null);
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
      localStorage.getItem("eggTransfer"),
    );
    if (!localStorageSaleData || Number(trId) !== localStorageSaleData?.id) {
      navigate("/old-egg-inventory/egg-transfers");
    } else {
      setEggTransferData(localStorageSaleData);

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

  return (
    <div>
      {/* Wrap header controls in `no-print` so they're hidden in print */}
      <div className="no-print flex items-center justify-between gap-6">
        <Link to={`/old-egg-inventory/egg-transfers`}>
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
        {/* <div className='flex space-x-4'>
          <select
            onChange={(e) => setChallanType(e.target.value)}
            value={challanType}
            className='px-4 py-2 rounded-md font-semibold bg-white text-gray-600 border border-gray-300 text-sm'
          >
            <Renderer permissions={[permissions.eggTransfer.challan]}>
              <option value='Challan' className=''>
                Challan
              </option>
              <option value='POS Challan' className=''>
                POS Challan
              </option>
            </Renderer>
          </select>
        </div> */}
      </div>

      <br />

      {challanType === "Challan" && (
        <div>
          <div
            className="rounded-lg border border-gray-300 p-6"
            ref={challanRef}
          >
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
                        : "Moghbazar, Dhaka, Bangladesh"}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Main Factory: </span>{" "}
                    <span>Gazipur, Dhaka, Bangladesh</span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Phone: </span>{" "}
                    <span>
                      {companyData?.phone
                        ? companyData?.phone
                        : "+880 1705463378"}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">Mobile: </span>{" "}
                    <span>
                      {companyData?.mobile
                        ? companyData?.mobile
                        : "+880 1705463390"}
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
                    value={`${eggTransferData?.trId}`}
                    displayValue={false}
                  />
                  <div className="ml-2">
                    <p className="text-sm font-semibold">
                      <span className="font-bold">Chalan No:</span>{" "}
                      {eggTransferData?.trId}
                    </p>
                    <p className="mb-2 text-sm font-semibold">
                      <span className="font-bold">Date:</span>{" "}
                      {dayjs()?.format("MMMM D, YYYY")}
                    </p>
                  </div>
                </div>

                <p className="ml-2">
                  <span className="font-semibold">Transfer Date: </span>{" "}
                  <span>
                    {dayjs(eggTransferData?.date)?.format("MMMM D, YYYY")}
                  </span>
                </p>
                <p className="ml-2">
                  <span className="font-semibold">Transfer Head: </span>{" "}
                  <span>{eggTransferData?.transferHead}</span>
                </p>
                <p className="ml-2">
                  <span className="font-semibold">Transfer Type: </span>{" "}
                  <span>{eggTransferData?.trType}</span>
                </p>
              </div>
            </section>
            <section className="mb-8">
              <div className="border border-gray-300 py-2">
                <h2 className="text-center text-xl font-bold text-green-600">
                  Transfer Challan
                </h2>
              </div>
            </section>

            {/* user details Section */}
            <section className="mb-10 w-full overflow-x-auto">
              <table className="w-full table-auto border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-[#364E4F] text-sm text-white">
                    <th className="border border-gray-300 p-2">
                      Transfer From
                    </th>
                    <th className="border border-gray-300 p-2">Transfer To</th>
                    <th className="border border-gray-300 p-2">
                      Transport Info
                    </th>
                    <th className="border border-gray-300 p-2">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-center text-sm">
                    <td className="border border-gray-300 p-2">
                      {eggTransferData?.fromStore}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {eggTransferData?.tStore}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {eggTransferData?.transportType}-
                      {eggTransferData?.vehicleNo}
                      <br />
                      {eggTransferData?.driverName}-{eggTransferData?.mobile}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {eggTransferData?.note}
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
                    <th className="border border-gray-300 p-2">Qty</th>
                    <th className="border border-gray-300 p-2">Transfer For</th>
                    <th className="border border-gray-300 p-2">Note</th>
                    <th className="border border-gray-300 p-2">Total Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {eggTransferData?.details?.map((transferData) => (
                    <tr key={transferData?.id} className="text-center text-sm">
                      <td className="border border-gray-300 p-2">
                        {transferData?.product?.productName}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {transferData?.qty}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {transferData?.transferFor}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {transferData?.note}
                      </td>
                      <td className="border border-gray-300 p-2">
                        {transferData?.qty}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* terms and conditions */}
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
                    Managing Director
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
              {companyData?.nameEn ? companyData?.nameEn : "Fair Farms"}
            </p>
            <p
              className="text-center text-sm font-bold"
              style={{
                color: "#000",
              }}
            >
              <span className="text-[13px] font-bold">Mobile: </span>
              <span className="text-[12px] font-bold">
                {companyData?.mobile ? companyData?.mobile : "+880 1705463390"}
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
                {dayjs(eggTransferData?.date)?.format("D MMMM, YYYY")}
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
                {eggTransferData?.fromStore}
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
                {eggTransferData?.tStore}
              </p>
            </div>
            <div className="flex flex-col justify-center text-sm">
              <p className="text-center font-bold">Transfer Info :</p>
              <p className="mt-1 text-center text-[12px] font-semibold">
                {eggTransferData?.transportType}-{eggTransferData?.vehicleNo}
                <br />
                {eggTransferData?.driverName}-{eggTransferData?.mobile}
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
              <span className="w-[65%] font-semibold">Item</span>
              <span className="flex w-[25%] justify-end font-semibold">
                Quantity
              </span>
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
              {eggTransferData?.details?.map((transferData) => (
                <div key={transferData?.id} className="flex w-full gap-2">
                  <span className="w-[65%]">
                    {transferData?.product?.productName}
                  </span>
                  <span className="flex w-[22%] justify-end">
                    {transferData?.qty}
                  </span>
                </div>
              ))}
            </div>
            <div className="my-2 border-t border-gray-400"></div>
            <div
              className="my-0 flex w-[90%] justify-between text-[11px]"
              style={{
                color: "#000",
                fontWeight: "bold",
              }}
            >
              <span>Total QTY</span>
              <span>000000</span>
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
                value={eggTransferData?.trId}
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

export default EggTransferChallan;
