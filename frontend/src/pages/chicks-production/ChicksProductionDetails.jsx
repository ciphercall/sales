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
import ChicksProductionService from "@/services/ChicksProductionService";

const ChicksProductionDetails = () => {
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
      const data = await new ChicksProductionService().getOne(id);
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
  const stDetails = ` ${details?.settingId} `;

  // Calculate total quantity
  const totalAQty = details?.details?.reduce((sum, item) => {
    return sum + (parseFloat(item.approxQty) || 0);
  }, 0);

  const totalFQty = details?.details?.reduce((sum, item) => {
    return sum + (parseFloat(item.finalQty) || 0);
  }, 0);

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/chicks-pro-d-print/${details?.id}`}>
          <Button
            text={"Print Chicks Production Details"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/chicks-productions">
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
          <h2 className="mb-2 text-xl font-bold">Chicks Production Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Setting: {stDetails}</p>
              <p>
                Setting Date:{" "}
                {dayjs(details?.settingDate).format("MMMM D, YYYY")}{" "}
              </p>
            </div>
          </div>
          <br />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3">
            <div className="space-y-2">
              <KeyValuePair
                value={details?.productionId}
                name="Production Id"
              />
              <KeyValuePair value={details?.hatchery?.name} name="Hatchery" />
              <KeyValuePair value={details?.color} name="Color" />
              {/* <KeyValuePair value={details?.crBy || 'N/A'} name='Created By' /> */}
            </div>
            <div className="space-y-2">
              <KeyValuePair value={details?.eggSource} name="Egg Source" />
              <KeyValuePair
                value={dayjs(details?.hatchDate).format("MMMM D, YYYY")}
                name="Hatch Date"
              />
              <KeyValuePair value={details?.note} name="Note" />

              {/* <KeyValuePair value={details?.totalEggSetting} name='Total Egg' /> */}
              {/* <KeyValuePair
                value={details?.appBy || 'N/A'}
                name='Approved By'
              /> */}
            </div>
            <div className="space-y-2">
              <KeyValuePair value={details?.breed?.breedName} name="Breed" />
              <KeyValuePair value={details?.flock?.flockName} name="Flock" />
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
                <th className="border border-gray-300 p-2">Grade</th>
                <th className="border border-gray-300 p-2">Chicks Type</th>
                <th className="border border-gray-300 p-2">Approx Qty</th>
                <th className="border border-gray-300 p-2">Final Qty</th>
                <th className="border border-gray-300 p-2">Batch N</th>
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
                  <td className="border border-gray-300 p-2">{item?.grade}</td>
                  <td className="border border-gray-300 p-2">
                    {item?.chicksType}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.approxQty}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.finalQty}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.batchNo}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="items-center justify-end px-6 py-6 md:flex">
          <div className="mt-4 text-right">
            <div className="flex justify-between">
              <p className="font-semibold">Total Approx Qty:{totalAQty}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Total Final Qty:{totalFQty}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">
                Total Egg Setting: {details?.totalEggSetting}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ChicksProductionDetails;
