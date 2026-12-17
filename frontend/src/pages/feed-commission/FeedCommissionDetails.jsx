import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";
import dayjs from "dayjs";
//import KeyValuePair from '@/components/ui/KeyValuePair';
import Loading from "@/components/Loading";
import FeedCommissionService from "@/services/FeedCommissionService";
import { commissionTypeMapping } from "@/util/data";

const FeedCommissionDetails = () => {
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
      const data = await new FeedCommissionService().getOne(id);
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
  const mappedCommissionType =
    commissionTypeMapping[details?.commissionType] || "Unknown";

  const sorDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;
  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/commission-d-print/${details?.id}`}>
          <Button
            text={"Print Feed Commission Details"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/feed-commission-index">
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
          <h2 className="text-green mb-2 text-center text-xl font-bold">
            Feed Commission Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Company: {details?.company?.nameEn}</p>
              <p>Dealer: {sorDetails}</p>
            </div>
          </div>
          <br />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3">
            <div className="space-y-2">
              <KeyValuePair
                value={mappedCommissionType}
                name="Commission Type"
              />
              <KeyValuePair
                value={details?.dealerTypeId || "N/A"}
                name="Dealer Type"
              />
            </div>
            <div className="space-y-2">
              <KeyValuePair
                value={dayjs(details?.commissionDate).format("MMMM D, YYYY")}
                name="Commission Date"
              />
              <KeyValuePair value={details?.status} name="Status" />
            </div>
            <div className="space-y-2">
              <KeyValuePair
                value={details?.zone?.zoneName || "N/A"}
                name="Zone"
              />
              <KeyValuePair value={details?.status} name="Note" />
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-primary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product Name</th>
                <th className="border border-gray-300 p-2">% PerBag</th>
                <th className="border border-gray-300 p-2">Incentive PB</th>
                <th className="border border-gray-300 p-2">MTargetQty</th>
                <th className="border border-gray-300 p-2">MTargetPBAmount</th>
                <th className="border border-gray-300 p-2">YTargetQty</th>
                <th className="border border-gray-300 p-2">YTargetPBAmount</th>
                <th className="border border-gray-300 p-2">PBTransDisAmount</th>
                <th className="border border-gray-300 p-2">SpecialTargetQty</th>
                <th className="border border-gray-300 p-2">SpTargetPBAmount</th>
                <th className="border border-gray-300 p-2">
                  IncentiveCashBack
                </th>
                <th className="border border-gray-300 p-2">T Amount</th>
              </tr>
            </thead>
            <tbody>
              {details?.products?.map((item, index) => (
                <tr
                  key={index}
                  className={"bg-black text-black text-center text-sm"}
                >
                  <td className="border border-gray-300 p-2">
                    {item?.product?.shortName || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.generalCommissionPercentagePerBag || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.cashIncentivePerBag || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.monthlyTargetQuantity || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.monthlyTargetPerBagCashAmount || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.yearlyTargetQuantity || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.yearlyTargetPerBagCashAmount || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.perBagTransportDiscountAmount || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.specialTargetQuantity || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.specialTargetPerBagCashAmount || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.incentiveCashBack || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.currentProductAmount || "N/A"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

export default FeedCommissionDetails;
