import React, { useEffect, useState, useMemo } from "react";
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
import LbSalesReturnService from "@/services/LbSalesReturnService";

const PrintLbSalesReturnDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new LbSalesReturnService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.error("Error fetching sales return details:", err);
    } finally {
      setLoading(false); // Ensure loading state is set to false after fetching
    }
  }
  useEffect(() => {
    getOne(id);
  }, [id]);

  const srDetails = `${details?.feed?.feedId} (${details?.feed?.dealerCode}) ${details?.feed?.tradeName} ${details?.feed?.phone} ${details?.feed?.zoneName} `;

  const LIVE_BIRD_CATEGORY_ID = 2;
  const CULL_BIRD_CATEGORY_ID = 3;

  const getNumber = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  };

  const birdTitle = useMemo(() => {
    if (!details) return "Live & Cull Bird Sales Details";

    // Possible category fields from main object/feed
    const directCategoryIds = [
      details?.categoryId,
      details?.category_id,
      details?.saleCategoryId,
      details?.sale_category_id,
      details?.feed?.dealerGroup,
      details?.feed?.dealerGroupId,
      details?.feed?.categoryId,
      details?.feed?.saleCategoryId,
    ]
      .map(getNumber)
      .filter((v) => v !== null);

    // Category ids from return details products
    const detailCategoryIds =
      details?.sales_return_details
        ?.map((item) =>
          getNumber(
            item?.categoryId ||
              item?.category_id ||
              item?.product?.categoryId ||
              item?.product?.category_id ||
              item?.product?.category?.id,
          ),
        )
        ?.filter((v) => v !== null) || [];

    const allCategoryIds = [...directCategoryIds, ...detailCategoryIds];

    const hasLive = allCategoryIds.includes(LIVE_BIRD_CATEGORY_ID);
    const hasCull = allCategoryIds.includes(CULL_BIRD_CATEGORY_ID);

    if (hasLive && !hasCull) return "Live Bird Sales Return Details";
    if (hasCull && !hasLive) return "Cull Bird Sales Return Details";
    if (hasLive && hasCull) return "Live & Cull Bird Sales Details";

    // Fallback by name/text
    const text = [
      details?.feed?.dealerGroupName,
      details?.feed?.dealerGroup,
      details?.feed?.saleCategoryName,
      details?.category?.name,
      ...(details?.sales_return_details?.map(
        (item) => item?.product?.productName,
      ) || []),
    ]
      .join(" ")
      .toLowerCase();

    if (text.includes("cull")) return "Cull Bird Sales Return Details";
    if (text.includes("live")) return "Live Bird Sales Return Details";

    return "Live & Cull Bird Sales Details";
  }, [details]);

  const rawIsKgSalable = details?.isKgSalable ?? details?.feed?.isKgSalable;

  const isKgSalable =
    rawIsKgSalable === undefined || rawIsKgSalable === null
      ? true
      : typeof rawIsKgSalable === "string"
        ? ["true", "1"].includes(rawIsKgSalable.toLowerCase())
        : Boolean(rawIsKgSalable);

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
          <Link to={`/lb-sales-return-details/${id}`}>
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
            <h2 className="mb-2 text-center text-xl font-bold">{birdTitle}</h2>
            <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
              <div className="">
                <p>Sales Order: {srDetails}</p>
                <p>Return Purpose: {details?.returnPurpose}</p>
                <p>
                  Invoice Date:{" "}
                  {dayjs(details?.invoiceDate).format("MMMM D, YYYY")}
                </p>
                <p>
                  Return Date:{" "}
                  {dayjs(details?.returnDate).format("MMMM D, YYYY")}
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

export default PrintLbSalesReturnDetails;
