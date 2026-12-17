import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import { paymentModeMapping } from "@/util/data";
import PaymentPayableInfoService from "@/services/PaymentPayableInfoService";
import TrImageService from "@/services/TrImageService";

const PaymentPayableDetails = () => {
  const { id } = useParams();

  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);
  // Image
  const [trImage, setTrImage] = useState(null);

  const fetchData = async (id) => {
    setLoading(true);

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

        console.log("Payment Payable Images:", images);

        if (Array.isArray(images) && images.length > 0) {
          // latest image
          setTrImage(images[0]);
        } else {
          setTrImage(null);
        }
      } catch (imageErr) {
        console.error("Payment Payable image fetch error:", imageErr);

        setTrImage(null);
      }
      // ============================================
    } catch (err) {
      console.error(err);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData(id);
  }, [id]);

  if (loading) return <Loading />;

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

        // code: details?.vendor?.vendorCode || details?.vendor?.code || "N/A",

        phone: details?.vendor?.phone || "N/A",

        // zone: "N/A",

        email: details?.vendor?.email || "N/A",
      };
    }

    /*
     * Dealer
     */
    if (details?.paidType === "Dealer") {
      return {
        type: "Dealer",

        name: details?.dealer?.tradeName || "N/A",

        code: details?.dealer?.dealerCode || "N/A",

        phone: details?.dealer?.phone || "N/A",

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

        code: details?.employee?.code || "N/A",

        phone: details?.employee?.phone || "N/A",

        zone: "N/A",
        address: "N/A",
      };
    }

    return {
      type: "Receiver",
      name: "N/A",
      code: "N/A",
      phone: "N/A",
      zone: "N/A",
      address: "N/A",
    };
  };

  const receiverDetails = getReceiverDetails();

  return (
    <>
      <div className="my-2 flex justify-end">
        <Link to="/pp-infos">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <div className="mx-auto max-w-4xl rounded-lg border border-gray-300 p-6">
        <div className="mb-6 flex items-center justify-between">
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
            <strong>{receiverDetails.type} Info:</strong> {receiverDetails.name}
            {/* {receiverDetails.code !== "N/A" ? ` (${receiverDetails.code})` : ""} */}
          </p>

          <p>
            <strong>Phone No:</strong> {receiverDetails.phone}
          </p>

          {details?.paidType === "Dealer" && (
            <p>
              <strong>Zone:</strong> {receiverDetails.zone}
            </p>
          )}

          <p>
            <strong>Email:</strong> {receiverDetails.email}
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
                <td className="border border-gray-300 p-2 text-right">Total</td>

                <td className="border border-gray-300 p-2 text-right">
                  {details?.amount || 0}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Payment Method */}

        <div className="mb-6 flex items-start justify-between gap-6">
          {/* Left Side - Payment Method */}
          <div>
            <h2 className="pb-2 text-lg font-semibold">Payment Method</h2>

            <p>{details?.bank?.shortName}</p>
            <p>{details?.paymentMode}</p>
          </div>

          {/* Right Side - Image */}
          <div className="shrink-0">
            {trImage?.imageUrl ? (
              <a href={trImage.imageUrl} target="_blank" rel="noreferrer">
                <img
                  src={trImage.imageUrl}
                  alt={trImage?.image || "Payment Receive"}
                  className="h-32 w-32 rounded-lg border border-gray-300 object-contain"
                />
              </a>
            ) : (
              <div className="flex h-32 w-32 items-center justify-center rounded-lg border border-dashed border-gray-300">
                <span className="text-xs text-gray-500">No Image</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h6 className="font-semibold">Signature</h6>

            <div className="border-black mt-4 w-40 border-t-2"></div>
          </div>

          <Link to={`/_print/pay-payable-d-print/${details?.id}`}>
            <Button
              text="Print Payment Payable Details"
              icon="heroicons:printer"
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </div>
      </div>
    </>
  );
};

export default PaymentPayableDetails;
