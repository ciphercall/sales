import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";

// import images
import KeyValuePair from "@/components/ui/KeyValuePair";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import Signature from "@/components/ui/Signature";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService";
import { paymentModeMapping } from "@/util/data";
import TrImageService from "@/services/TrImageService";

const PrintPaymentReceiveDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);

  // Image
  const [trImage, setTrImage] = useState(null);

  async function getOne(id) {
    try {
      const data = await new PaymentReceiveInfoService().getOne(id);
      if (data?.paymentMode) {
        data.paymentMode = paymentModeMapping[data.paymentMode] || "Unknown";
      }
      setDetails(data);
      // ============================================
      // Payment Receive Image
      // ============================================
      try {
        const images = await new TrImageService().getByTransaction(
          "Payment Receive",
          id,
        );

        console.log("Payment Receive Print Images:", images);

        if (Array.isArray(images) && images.length > 0) {
          // latest image
          setTrImage(images[0]);
        } else {
          setTrImage(null);
        }
      } catch (imageErr) {
        console.error("Payment Receive print image fetch error:", imageErr);

        setTrImage(null);
      }
      // ============================================
    } catch (err) {
      console.error("Error fetching payment receive details:", err);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    getOne(id);
  }, [id]);

  return (
    <>
      <div className="print-black">
        <style>
          {`
        /* Print-specific styles */
        @media print {
          body {
            color: black !important;
            background: white !important;
          }
          .print-black {
            color: black !important;
          }
          table, th, td {
            color: black !important;
            border-color: black !important;
          }
          .payment-receive-image {
          width: 90px !important;
          height: 90px !important;
          max-width: 90px !important;
          max-height: 90px !important;
          object-fit: contain !important;
          }
        }
      `}
        </style>

        <LetterHead />
        <div className="flex gap-4 print:hidden">
          <Button
            onClick={() => print()}
            text={"Print"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600 text-white"
          />
          <Link to={`/details-pr-info/${id}`}>
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 text-white"
            />
          </Link>
        </div>
        <br />
        <div className="mx-auto max-w-4xl rounded-lg border border-gray-300 p-6">
          <div className="mb-6 flex items-center justify-between">
            <h4 className="text-2xl font-bold">Payment Received</h4>
            <div className="">
              <p className="text-sm">
                <strong>Voucher No:</strong> {details?.voucherNo}
              </p>
              <p className="text-sm">
                <strong>Voucher Date:</strong>{" "}
                {dayjs(details?.recDate).format("MMMM D, YYYY")}
              </p>
              <p className="text-sm">
                {" "}
                <strong>Transaction No:</strong> {details?.trxId || "N/A"}
              </p>
              <p className="text-sm">
                {" "}
                <strong>Check No:</strong> {details?.checkNo || "N/A"}
              </p>
              <p className="text-sm">
                <strong>Check Date:</strong>{" "}
                {details?.checkDate && dayjs(details.checkDate).isValid()
                  ? dayjs(details.checkDate).format("MMMM D, YYYY")
                  : "N/A"}
              </p>
            </div>
          </div>

          <div className="mb-6">
            <p>
              <strong>Company:</strong> {details?.company?.nameEn}{" "}
            </p>
            <p>
              <strong>Pay Concern:</strong>{" "}
              {details?.payConcern?.employeeName}{" "}
            </p>
            <p>
              <strong>Dealer Info:</strong> {details?.dealer?.tradeName}{" "}
              {details?.dealer?.dealerCode}
            </p>
            <p>
              <strong>Phone No:</strong> {details?.dealer?.phone || "N/A"}
            </p>
            <p>
              <strong>Zone:</strong> {details?.dealer?.zoneName || "N/A"}
            </p>
            <p>
              <strong>Address:</strong> {details?.dealer?.address || "N/A"}
            </p>
            <p>
              <strong>Note:</strong> {details?.note || "N/A"}
            </p>
          </div>

          <div className="mb-6">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-primary-500">
                  <th className="border border-gray-300 p-2 text-left">
                    payment For
                  </th>
                  <th className="border border-gray-300 p-2 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 p-2">
                    {details?.pFor?.name}
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    {details?.amount}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="font-bold">
                  <td className="border border-gray-300 p-2 text-right">
                    Total
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    {details?.amount}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* ============================================
    Payment Method + Image Same Row
============================================ */}
          <div className="mb-6 flex items-start justify-between gap-6 print:break-inside-avoid">
            {/* Left Side */}
            <div>
              <h2 className="pb-2 text-lg font-semibold">Payment Method</h2>

              {/* <p>{details?.bank?.bankName}</p> */}
              <p>{details?.bank?.shortName}</p>
              <p>{details?.paymentMode}</p>
            </div>

            {/* Right Side Image */}
            <div className="shrink-0">
              {trImage?.imageUrl ? (
                <img
                  src={trImage.imageUrl}
                  alt={trImage?.image || "Payment Receive"}
                  className="payment-receive-image h-32 w-32 rounded border border-gray-300 object-contain"
                />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center rounded border border-dashed border-gray-300">
                  <span className="text-xs text-gray-500">No Image</span>
                </div>
              )}
            </div>
          </div>
          {/* ============================================ */}
          <div className="flex justify-around">
            <div>
              <Signature name="Prepared By" />
            </div>
            <div>
              <Signature name="Authorized By" />
            </div>
            <div>
              <Signature name="Managing Director" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintPaymentReceiveDetails;
