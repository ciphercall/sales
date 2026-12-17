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
import { commissionTypeMapping } from "@/util/data";
import FeedCommissionService from "@/services/FeedCommissionService";

const PrintFeedCommissionDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new FeedCommissionService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (id) {
      getOne(id);
    }
  }, [id]);

  const mappedCommissionType =
    commissionTypeMapping[details?.commissionType] || "Unknown";

  const sorDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;

  return (
    <>
      <div className="print-black">
        <style>
          {`
        /* Print-specific styles */
        @media print {
          body {
            color: black !important;
            background: white !important;
          }
          .print-black {
            color: black !important;
          }
          table, th, td {
            color: black !important;
            border-color: black !important;
          }
        }
      `}
        </style>
        <LetterHead />
        <div className="flex gap-4 print:hidden">
          <Button
            onClick={() => print()}
            text={"Print"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600 text-white"
          />
          <Link to={`/commission-details/${id}`}>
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
                  <th className="border border-gray-300 p-2">P Name</th>
                  <th className="border border-gray-300 p-2">% PB</th>
                  <th className="border border-gray-300 p-2">In PB</th>
                  <th className="border border-gray-300 p-2">MTQty</th>
                  <th className="border border-gray-300 p-2">MTPBAmount</th>
                  <th className="border border-gray-300 p-2">YTQty</th>
                  <th className="border border-gray-300 p-2">YTPBAmount</th>
                  <th className="border border-gray-300 p-2">
                    PBTransDisAmount
                  </th>
                  <th className="border border-gray-300 p-2">SpTQty</th>
                  <th className="border border-gray-300 p-2">SpTPBAmount</th>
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
      </div>
    </>
  );
};

export default PrintFeedCommissionDetails;
