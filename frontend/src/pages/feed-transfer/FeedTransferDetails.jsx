import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";
import dayjs from "dayjs";
// import images
import ProfileImage from "@/assets/images/users/user-1.jpg";
import Loading from "@/components/Loading";
import FeedTransferService from "@/services/FeedTransferService";

const FeedTransferDetails = () => {
  const params = useParams();
  const { id } = params;

  const KeyValuePair = ({ name, value }) => (
    <div className="flex justify-between">
      <span className="w-1/2 font-medium">{name}:</span>
      <span className="w-1/2 text-left">{value}</span>
      {/* Align the value to the right */}
    </div>
  );

  const [loading, setLoading] = useState(false);

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new FeedTransferService().getOne(id);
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
  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/feed-transfer-d-print/${details?.id}`}>
          <Button
            text={"Print Feed Transfer Details"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/feed-transfers">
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
          <h2 className="mb-2 text-xl font-bold">Feed Transfer Details</h2>
          <br />
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3">
            <div className="space-y-2">
              <KeyValuePair value={details?.trId} name="Transfer Id" />
              <KeyValuePair value={details?.trType} name="Transfer Type" />
              <KeyValuePair
                value={details?.transportType}
                name="Transport Type"
              />
              <KeyValuePair value={details?.vehicleNo} name="Vehicle No" />
            </div>
            <div className="space-y-2">
              <KeyValuePair
                value={details?.transferHead}
                name="Transfer Head"
              />
              <KeyValuePair
                value={details?.fromStore?.name}
                name="Transfer From"
              />

              <KeyValuePair value={details?.driverName} name="Driver Name" />
              <KeyValuePair value={details?.note} name="Note" />
            </div>
            <div className="space-y-2">
              <KeyValuePair
                value={dayjs(details?.date).format("MMMM D, YYYY")}
                name="Transfer Date"
              />
              <KeyValuePair value={details?.tStore?.name} name="Transfer To" />
              <KeyValuePair value={details?.mobile} name="Phone No" />
              <KeyValuePair value={details?.status} name="Status" />
            </div>
          </div>
        </div>
        {/* Details Section */}
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-secondary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product Name</th>
                <th className="border border-gray-300 p-2">Qty</th>
                <th className="border border-gray-300 p-2">Transfer For</th>
                <th className="border border-gray-300 p-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {details?.details?.map((item, index) => (
                <tr
                  key={index}
                  className={"bg-black text-black text-center text-sm"}
                >
                  <td className="border border-gray-300 p-2">
                    {item?.product?.productName || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {/* {item?.qty} */}
                    {`${item.bagQty} Bag (${item.qty} Kg)`}
                  </td>

                  <td className="border border-gray-300 p-2">
                    {item?.transferFor}
                  </td>
                  <td className="border border-gray-300 p-2">{item?.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="items-center justify-end px-6 py-6 md:flex">
          <div className="mt-4 text-right">
            <div className="flex justify-between">
              <p className="font-semibold">Load By: {details?.loadBy}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Created By: {details?.crBy}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Approved By: {details?.appBy}</p>
            </div>
            {/* <div className='flex justify-between'>
              <p className='font-semibold'>Status: {details?.status}</p>
            </div> */}
          </div>
        </div>
      </div>
    </>
  );
};

export default FeedTransferDetails;
