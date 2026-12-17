import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";

// import images
import KeyValuePair from "@/components/ui/KeyValuePair";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import Signature from "@/components/ui/Signature";
import FeedTransferService from "@/services/FeedTransferService";

const PrintFeedTransferDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new FeedTransferService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
  }, []);

  return (
    <>
      <div>
        <LetterHead />
        <div className="flex gap-4 print:hidden">
          <Button
            onClick={() => print()}
            text={"Print"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600 text-white"
          />
          <Link to={`/feed-transfer-details/${id}`}>
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 text-white"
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
                <KeyValuePair
                  value={details?.tStore?.name}
                  name="Transfer To"
                />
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

          <div className="grid grid-cols-3 gap-6">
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

export default PrintFeedTransferDetails;
