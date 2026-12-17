import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Button from "../../components/ui/Button";

// import images
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import Signature from "@/components/ui/Signature";
import { paymentModeMapping } from "@/util/data";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService";
import Loading from "@/components/Loading";
import TrImageService from "@/services/TrImageService";

const PrintPaymentPayableDetails = () => {
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);

  // Image
  const [trImage, setTrImage] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | Load Payment Payable Details
  |--------------------------------------------------------------------------
  */
  async function getOne(id) {
    try {
      const data = await new PaymentPayableInfoService().getOne(id);

      if (data?.paymentMode) {
        data.paymentMode = paymentModeMapping[data.paymentMode] || "Unknown";
      }

      setDetails(data);

      // ============================================
      // Payment Payable Image
      // ============================================
      try {
        const images = await new TrImageService().getByTransaction(
          "Payment Payable",
          id,
        );

        console.log("Payment Payable Print Images:", images);

        if (Array.isArray(images) && images.length > 0) {
          // latest image
          setTrImage(images[0]);
        } else {
          setTrImage(null);
        }
      } catch (imageErr) {
        console.error("Payment Payable print image fetch error:", imageErr);

        setTrImage(null);
      }
      // ============================================
    } catch (err) {
      console.error("Error fetching payment payable details:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getOne(id);
  }, [id]);

  /*
  |--------------------------------------------------------------------------
  | Print
  |--------------------------------------------------------------------------
  */
  function print() {
    window.print();
  }

  /*
  |--------------------------------------------------------------------------
  | Receiver Information
  |--------------------------------------------------------------------------
  | Vendor / Dealer / Employee
  |--------------------------------------------------------------------------
  */
  const getReceiverDetails = () => {
    /*
     * Vendor
     */
    if (details?.paidType === "Vendor") {
      return {
        type: "Vendor",

        name:
          details?.vendor?.legalName ||
          details?.vendor?.vendorName ||
          details?.vendor?.name ||
          "N/A",

        code: details?.vendor?.vendorCode || details?.vendor?.code || "",

        phone: details?.vendor?.phone || "N/A",

        email: details?.vendor?.email || "N/A",

        zone: null,
        address: null,
      };
    }

    /*
     * Dealer
     */
    if (details?.paidType === "Dealer") {
      return {
        type: "Dealer",

        name: details?.dealer?.tradeName || "N/A",

        code: details?.dealer?.dealerCode || "",

        phone: details?.dealer?.phone || "N/A",

        email: details?.dealer?.email || "N/A",

        zone: details?.dealer?.zoneName || "N/A",

        address: details?.dealer?.address || "N/A",
      };
    }

    /*
     * Employee
     */
    if (details?.paidType === "Employee") {
      return {
        type: "Employee",

        name: details?.employee?.name || "N/A",

        code: details?.employee?.code || "",

        phone: details?.employee?.phone || "N/A",

        email: details?.employee?.email || "N/A",

        zone: null,
        address: null,
      };
    }

    return {
      type: "Receiver",
      name: "N/A",
      code: "",
      phone: "N/A",
      email: "N/A",
      zone: null,
      address: null,
    };
  };

  if (loading) {
    return <Loading />;
  }

  const receiverDetails = getReceiverDetails();

  return (
    <>
      <div className="print-black">
        <style>
          {`
            @media print {
              body {
                color: black !important;
                background: white !important;
              }

              .print-black {
                color: black !important;
              }

              table,
              th,
              td {
                color: black !important;
                border-color: #9ca3af !important;
              }

              .print-card {
                border: 1px solid #9ca3af !important;
                box-shadow: none !important;
              }

              .print-hide {
                display: none !important;
              }

              .payment-payable-image {
                width: 90px !important;
                height: 90px !important;
                max-width: 90px !important;
                max-height: 90px !important;
                object-fit: contain !important;
              }

              @page {
                size: A4;
                margin: 12mm;
              }
            }
          `}
        </style>

        <LetterHead />

        {/* Print / Back Buttons */}
        <div className="print-hide flex gap-4">
          <Button
            onClick={print}
            text="Print"
            icon="heroicons:printer"
            className="btn-sm bg-success-600 text-white"
          />

          <Link to={`/details-pp-info/${id}`}>
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 text-white"
            />
          </Link>
        </div>

        <br />

        <div className="print-card mx-auto max-w-4xl rounded-lg border border-gray-300 p-6">
          {/* Header */}
          <div className="mb-6 flex items-start justify-between">
            <h4 className="text-2xl font-bold">Payment Payable</h4>

            <div>
              <p className="text-sm">
                <strong>Voucher No:</strong> {details?.voucherNo || "N/A"}
              </p>

              <p className="text-sm">
                <strong>Paid Date:</strong>{" "}
                {details?.paidDate && dayjs(details.paidDate).isValid()
                  ? dayjs(details.paidDate).format("MMMM D, YYYY")
                  : "N/A"}
              </p>

              <p className="text-sm">
                <strong>Transaction No:</strong> {details?.trxId || "N/A"}
              </p>

              <p className="text-sm">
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

          {/* Receiver Information */}
          <div className="mb-6">
            <p>
              <strong>Company:</strong> {details?.company?.nameEn || "N/A"}
            </p>

            <p>
              <strong>{receiverDetails.type} Info:</strong>{" "}
              {receiverDetails.name}
              {receiverDetails.code &&
              !receiverDetails.name.includes(`(${receiverDetails.code})`)
                ? ` (${receiverDetails.code})`
                : ""}
            </p>

            <p>
              <strong>Phone No:</strong> {receiverDetails.phone}
            </p>

            <p>
              <strong>Email:</strong> {receiverDetails.email}
            </p>

            {/* Only Dealer has Zone */}
            {details?.paidType === "Dealer" && (
              <p>
                <strong>Zone:</strong> {receiverDetails.zone}
              </p>
            )}

            {/* Only show address if available */}
            {receiverDetails.address && (
              <p>
                <strong>Address:</strong> {receiverDetails.address}
              </p>
            )}

            <p>
              <strong>Note:</strong> {details?.note || "N/A"}
            </p>
          </div>

          {/* Payment Details */}
          <div className="mb-6">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-primary-500">
                  <th className="border border-gray-300 p-2 text-left">
                    Payment For
                  </th>

                  <th className="border border-gray-300 p-2 text-right">
                    Amount
                  </th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td className="border border-gray-300 p-2">
                    {details?.pFor?.name || "N/A"}
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {details?.amount || 0}
                  </td>
                </tr>
              </tbody>

              <tfoot>
                <tr className="font-bold">
                  <td className="border border-gray-300 p-2 text-right">
                    Total
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {details?.amount || 0}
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

              <p>{details?.bank?.bankName || "N/A"}</p>

              {details?.bank?.accountNo && (
                <p>Account No: {details.bank.accountNo}</p>
              )}

              <p>{details?.paymentMode || "N/A"}</p>
            </div>

            {/* Right Side Image */}
            <div className="shrink-0">
              {trImage?.imageUrl ? (
                <img
                  src={trImage.imageUrl}
                  alt={trImage?.image || "Payment Payable"}
                  className="payment-payable-image h-24 w-24 rounded border border-gray-300 object-contain"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded border border-dashed border-gray-300">
                  <span className="text-xs text-gray-500">No Image</span>
                </div>
              )}
            </div>
          </div>
          {/* ============================================ */}

          {/* Signature */}
          <div className="mt-16 flex justify-around">
            <div className="text-center">
              <Signature name="Prepared By" />
            </div>

            <div className="text-center">
              <Signature name="Authorized By" />
            </div>

            <div className="text-center">
              <Signature name="Managing Director" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintPaymentPayableDetails;
