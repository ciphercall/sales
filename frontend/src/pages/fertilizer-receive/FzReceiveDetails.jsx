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
import FeedReceiveService from "@/services/FeedReceiveService";

const FzReceiveDetails = () => {
  const params = useParams();
  const { id } = params;

  const KeyValuePair = ({ name, value }) => (
    <div className="flex justify-between">
      <span className="w-1/2 font-medium">{name}:</span>
      <span className="w-1/2 text-left">{value}</span>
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
      const data = await new FeedReceiveService().getOne(id);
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
  const fdrDetails = ` ${details?.feedTransfers?.trId} `;
  const labDetails = ` ${details?.labInfo?.labourName}-${details?.labInfo?.name} `;

  // Calculate total quantity
  const totalQty = details?.details?.reduce((sum, item) => {
    return sum + (parseFloat(item.rQty) || 0); // Or use item.rBagQty if you want bag count
  }, 0);

  const totalBag = details?.details?.reduce((sum, item) => {
    return sum + (parseFloat(item.rBagQty) || 0);
  }, 0);

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/fz-receive-d-print/${details?.id}`}>
          <Button
            text={"Print Fertilizer Receive Details"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/fz-receives">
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
          <h2 className="mb-2 text-xl font-bold">Fertilizer Receive Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Fertilizer Transfer: {fdrDetails}</p>
              <p>UnLoadBy: {labDetails}</p>
            </div>
          </div>
          <br />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
            <div className="space-y-2">
              <KeyValuePair value={details?.recId} name="Receive Id" />
              <KeyValuePair
                value={details?.recStore?.name}
                name="Receive Store"
              />
              <KeyValuePair value={details?.recHead} name="Receive Head" />
              <KeyValuePair value={details?.remarks} name="Remarks" />
            </div>
            <div className="space-y-2">
              <KeyValuePair value={details?.chalanNo} name="Chalan No" />
              <KeyValuePair
                value={details?.transferFrom?.name}
                name="Transfer From"
              />
              <KeyValuePair
                value={dayjs(details?.date).format("MMMM D, YYYY")}
                name="Receive Date"
              />
            </div>
          </div>
        </div>
        {/* Details Section */}
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-secondary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product Name</th>
                <th className="border border-gray-300 p-2">T Qty</th>
                <th className="border border-gray-300 p-2">R Qty</th>
                <th className="border border-gray-300 p-2">D Qty</th>
                <th className="border border-gray-300 p-2">Batch N</th>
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
                    {/* {item?.trQty} */}
                    {`${item.bagQty} Bag (${item.trQty} Kg)`}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {/* {item?.rQty} */}
                    {`${item.rBagQty} Bag (${item.rQty} Kg)`}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.deviationQty}
                    {/* {`${item.dBagQty} Bag (${item.deviationQty} Kg)`} */}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.batchNo}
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
              <p className="font-semibold">
                Total: {totalBag} Bag ({totalQty} Kg)
              </p>
            </div>
            {/* <div className='flex justify-between'>
              <p className='font-semibold'>Remarks: {details?.remarks}</p>
            </div> */}
            <div className="flex justify-between">
              <p className="font-semibold">Status: {details?.status}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Created By: {details?.crBy}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Approved By: {details?.appBy}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default FzReceiveDetails;
