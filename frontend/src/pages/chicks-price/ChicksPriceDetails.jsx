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
import ChicksPriceService from "@/services/ChicksPriceService";

const ChicksPriceDetails = () => {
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
      const data = await new ChicksPriceService().getOne(id);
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

  const chpDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;

  // Calculate total quantity
  const totalQty = details?.price_details?.reduce((sum, item) => {
    return sum + (parseFloat(item.qty) || 0);
  }, 0);

  const totalDPrice = details?.price_details?.reduce((sum, item) => {
    return sum + (parseFloat(item.dPrice) || 0);
  }, 0);

  const totalCPrice = details?.price_details?.reduce((sum, item) => {
    return sum + (parseFloat(item.cPrice) || 0);
  }, 0);

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/chicks-price-d-print/${details?.id}`}>
          <Button
            text={"Print Chicks Price Details"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/chicks-price">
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
          <h2 className="mb-2 text-xl font-bold">Chicks Price Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Dealer: {chpDetails}</p>
              <p>Sales Person: {details?.empId}</p>{" "}
              <p>Date: {dayjs(details?.date).format("MMMM D, YYYY")} </p>
              <p>
                Validity Date:{" "}
                {dayjs(details?.validityDate).format("MMMM D, YYYY")}{" "}
              </p>
            </div>
          </div>
          <br />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3">
            <div className="space-y-2">
              <KeyValuePair
                value={details?.outDealerName}
                name="out Dealer Name"
              />
              {/* <KeyValuePair value={details?.status} name='Status' /> */}
            </div>
            <div className="space-y-2">
              <KeyValuePair value={details?.phone} name="Phone" />
            </div>
            <div className="space-y-2">
              <KeyValuePair value={details?.note} name="Note" />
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
                <th className="border border-gray-300 p-2">DailyPriceId</th>
                <th className="border border-gray-300 p-2">D Price</th>
                <th className="border border-gray-300 p-2">C Price</th>
              </tr>
            </thead>
            <tbody>
              {details?.price_details?.map((item, index) => (
                <tr
                  key={index}
                  className={"bg-black text-black text-center text-sm"}
                >
                  <td className="border border-gray-300 p-2">
                    {item?.product?.productName || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">{item?.qty}</td>
                  <td className="border border-gray-300 p-2">
                    {item?.dailyPriceId}
                  </td>
                  <td className="border border-gray-300 p-2">{item?.dPrice}</td>
                  <td className="border border-gray-300 p-2">{item?.cPrice}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="items-center justify-end px-6 py-6 md:flex">
          <div className="mt-4 text-right">
            <div className="flex justify-between">
              <p className="font-semibold">Total Qty:{totalQty}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Total D Price:{totalDPrice}</p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">Total C Price: {totalCPrice}</p>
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

export default ChicksPriceDetails;
