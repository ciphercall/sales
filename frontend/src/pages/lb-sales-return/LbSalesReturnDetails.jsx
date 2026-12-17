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
import LbSalesReturnService from "@/services/LbSalesReturnService";

const LbSalesReturnDetails = () => {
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
      const data = await new LbSalesReturnService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getOne(id);
  }, []);
  const srDetails = `${details?.feed?.feedId} (${details?.feed?.dealerCode}) ${details?.feed?.tradeName} ${details?.feed?.phone} ${details?.feed?.zoneName} `;

  const getBirdTitle = () => {
    if (!details) return "Live & Cull Bird Sales Details";

    const text = [
      details?.category?.name,
      details?.categoryName,
      details?.saleCategoryName,
      details?.feed?.dealerGroupName,
      details?.feed?.saleCategoryName,
      ...(details?.sales_return_details?.map(
        (item) =>
          `${item?.product?.productName || ""} ${
            item?.product?.category?.name || ""
          } ${item?.category?.name || ""}`,
      ) || []),
    ]
      .join(" ")
      .toLowerCase();

    const hasLive = text.includes("live");
    const hasCull = text.includes("cull");

    if (hasLive && !hasCull) return "Live Bird Sales Return Details";
    if (hasCull && !hasLive) return "Cull Bird Sales Return Details";
    if (hasLive && hasCull) return "Live & Cull Bird Sales Details";

    const categoryIds = [
      details?.categoryId,
      details?.category_id,
      details?.saleCategoryId,
      details?.sale_category_id,
      ...(details?.sales_return_details?.map(
        (item) =>
          item?.categoryId ||
          item?.category_id ||
          item?.product?.categoryId ||
          item?.product?.category_id ||
          item?.product?.category?.id,
      ) || []),
    ]
      .map((v) => Number(v))
      .filter((v) => !Number.isNaN(v));

    const hasLiveId = categoryIds.includes(2);
    const hasCullId = categoryIds.includes(3);

    if (hasLiveId && !hasCullId) return "Live Bird Sales Return Details";
    if (hasCullId && !hasLiveId) return "Cull Bird Sales Return Details";
    if (hasLiveId && hasCullId) return "Live & Cull Bird Sales Details";

    return "Live & Cull Bird Sales Details";
  };

  //
  const rawIsKgSalable = details?.isKgSalable ?? details?.feed?.isKgSalable;

  const isKgSalable =
    rawIsKgSalable === undefined || rawIsKgSalable === null
      ? true
      : typeof rawIsKgSalable === "string"
        ? ["true", "1"].includes(rawIsKgSalable.toLowerCase())
        : Boolean(rawIsKgSalable);

  if (loading) return <Loading />;

  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/return-lbd-print/${details?.id}`}>
          <Button
            text={"Print Bird Return Invoice"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/lb-sales-returns">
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
            {getBirdTitle()}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Sale Order: {srDetails}</p>
              <p>Return Purpose: {details?.returnPurpose}</p>
              <p>
                Invoice Date:{" "}
                {dayjs(details?.invoiceDate).format("MMMM D, YYYY")}
              </p>
              <p>
                Return Date: {dayjs(details?.returnDate).format("MMMM D, YYYY")}
              </p>
              {/* <p>IsLabourBill: {details?.isLabourBill || "false"}</p> */}
              <p>Note: {details?.note}</p>
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-secondary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product Name</th>
                <th className="border border-gray-300 p-2">Unit Name</th>
                <th className="border border-gray-300 p-2">Trade Price</th>
                <th className="border border-gray-300 p-2">Sale Price</th>
                <th className="border border-gray-300 p-2">Qty</th>
                <th className="border border-gray-300 p-2">R Qty</th>
                <th className="border border-gray-300 p-2">Total Price</th>
                <th className="border border-gray-300 p-2">Note</th>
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
                  <td className="border border-gray-300 p-2">
                    {item?.unit?.name || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.tradePrice}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.salePrice}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {/* {item?.qty} */}
                    {`${item.pcsQty} Pcs (${item.qty} Kg)`}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {/* {item?.rQty} */}
                    {`${item.rPcsQty} Pcs (${item.rQty} Kg)`}
                  </td>
                  {/* <td className="border border-gray-300 p-2">
                    {item?.salePrice * item?.rQty}
                  </td> */}
                  <td className="border border-gray-300 p-2">
                    {isKgSalable
                      ? (Number(item?.salePrice) || 0) *
                        (Number(item?.rQty) || 0)
                      : (Number(item?.salePrice) || 0) *
                        (Number(item?.rPcsQty) || 0)}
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
                Discount(Rec): {details?.discount}
              </p>
            </div>
            <div className="flex justify-between">
              <p className="font-semibold">
                Total Return Amount: {details?.totalReturnAmount}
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

export default LbSalesReturnDetails;
