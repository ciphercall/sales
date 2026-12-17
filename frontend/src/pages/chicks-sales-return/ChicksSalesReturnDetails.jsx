import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";
import dayjs from "dayjs";
// import images
import ProfileImage from "@/assets/images/users/user-1.jpg";
import KeyValuePair from "@/components/ui/KeyValuePair";
import Loading from "@/components/Loading";
import ChicksSalesReturnService from "@/services/ChicksSalesReturnService";

const ChicksSalesReturnDetails = () => {
  const params = useParams();
  const { id } = params;

  const [loading, setLoading] = useState(false);

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new ChicksSalesReturnService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getOne(id);
  }, []);

  if (loading) return <Loading />;
  const srDetails = `${details?.chicks?.chicksId} (${details?.chicks?.dealerCode}) ${details?.chicks?.tradeName} ${details?.chicks?.phone} ${details?.chicks?.zoneName} `;
  const dlDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;
  const boDetails = `${details?.booking?.cBookingId} (${details?.booking?.dealerCode}) ${details?.booking?.tradeName} ${details?.booking?.zoneName} `;

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/return-cd-print/${details?.id}`}>
          <Button
            text={"Print Chicks Return Invoice"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/chicks-sales-returns">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <br />
      <div className="rounded-lg border border-gray-300 p-6">
        <div className="mb-4 border-b-2 pb-4">
          <h2 className="mb-2 text-center text-xl font-bold">
            Chicks Sales Return Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Sales Point: {details?.sector?.name}</p>{" "}
              <p>Chicks Booking: {boDetails}</p>
              <p>Chicks Order: {srDetails}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p>Dealer: {dlDetails}</p>{" "}
              <p>Chicks Zone: {details?.cZone?.zoneName}</p>{" "}
              <p>
                Invoice Date:{" "}
                {dayjs(details?.invoiceDate).format("MMMM D, YYYY")}
              </p>
              <p>Reason Summary: {details?.reasonSummary}</p>
            </div>
            <div>
              <p>ReturnBy: {details?.employee?.employeeName}</p>
              <p>Return Type: {details?.returnType}</p>
              <p>
                Return Date: {dayjs(details?.returnDate).format("MMMM D, YYYY")}
              </p>
              <p>Remarks: {details?.remarks}</p>
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-secondary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product</th>
                {/* <th className="border border-gray-300 p-2">Unit Name</th> */}
                <th className="border border-gray-300 p-2">Sale Price</th>
                <th className="border border-gray-300 p-2">S Qty</th>
                <th className="border border-gray-300 p-2">R Qty</th>
                <th className="border border-gray-300 p-2">Unit Price</th>
                <th className="border border-gray-300 p-2">Total Price</th>
                <th className="border border-gray-300 p-2">Batch No</th>
                <th className="border border-gray-300 p-2">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {details?.sales_return_details?.map((item, index) => (
                <tr
                  key={index}
                  className={"bg-black text-black text-center text-sm"}
                >
                  <td className="border border-gray-300 p-2">
                    {item?.product?.productName || "N/A"}
                  </td>
                  {/* <td className="border border-gray-300 p-2">
                    {item?.unit?.name || "N/A"}
                  </td> */}
                  <td className="border border-gray-300 p-2">
                    {item?.salePrice}
                  </td>
                  <td className="border border-gray-300 p-2">{item?.sQty}</td>
                  <td className="border border-gray-300 p-2">
                    {`${item.rQty} Pcs (${item.rBoxQty} Box)`}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.unitPrice || "-"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.salePrice * item?.rQty}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.batchNo || "-"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.remarks || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="items-center justify-end px-6 py-6 md:flex">
          <div className="mt-4 text-right">
            <div className="flex justify-between">
              <p className="font-semibold">
                Total Return Qty: {details?.totalReturnQty}
              </p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">
                Total Return Amount: {details?.totalReturnAmount}
              </p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">
                Detection Amount: {details?.detectionAmount}
              </p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Created By: {details?.crBy}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Approved By: {details?.appBy}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Status: {details?.status}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ChicksSalesReturnDetails;
