import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { AccountsLink as Link } from "@/components/accounts/AccountsNavigation";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import PaymentReceiveInfoService from "@/services/PaymentReceiveInfoService";
import { paymentModeMapping } from "@/util/data";
import TrImageService from "@/services/TrImageService";

const PaymentReceiveDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);
  // Image
  const [trImage, setTrImage] = useState(null);

  const fetchData = async (id) => {
    setLoading(true);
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

        console.log("Payment Receive Images:", images);

        if (Array.isArray(images) && images.length > 0) {
          // latest image
          setTrImage(images[0]);
        } else {
          setTrImage(null);
        }
      } catch (imageErr) {
        console.error("Payment Receive image fetch error:", imageErr);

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

  const print = () => {
    window.print();
  };

  return (
    <>
      <div className="my-2 flex justify-end">
        <Link to="/pr-infos">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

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
          {/* <h2 className='font-semibold text-lg border-b-2 pb-2'>
            Received From
          </h2> */}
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
          {/* <h2 className='font-semibold text-lg border-b-2 pb-2'>
            Received Details
          </h2> */}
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
                <td className="border border-gray-300 p-2 text-right">Total</td>
                <td className="border border-gray-300 p-2 text-right">
                  {details?.amount}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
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
          {/* <Button
          text='Print'
          icon='heroicons:printer'
          className='bg-success-600'
          onClick={print}
        /> */}
          <Link to={`/_print/pay-rec-d-print/${details?.id}`}>
            <Button
              text={"Print Payment Receive Details"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </div>
      </div>
    </>
  );
};

export default PaymentReceiveDetails;
