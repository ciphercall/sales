import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import KeyValuePair from "@/components/ui/KeyValuePair";
import LetterHead from "@/components/encaps/print/LetterHead";
import Signature from "@/components/ui/Signature";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import LbReceiveService from "@/services/LbReceiveService";

const PrintLbReceiveDetails = () => {
  const { id } = useParams();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  function print() {
    window.print();
  }

  async function getOne(receiveId) {
    setLoading(true);

    try {
      const data = await new LbReceiveService().getOne(receiveId);
      setDetails(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (id) {
      getOne(id);
    }
  }, [id]);

  if (loading) return <Loading />;

  const transferId = String(details?.lbTransfers?.trId || "");
  const upperTransferId = transferId.toUpperCase();

  const pageTitle = upperTransferId.startsWith("LBT")
    ? "Live Bird Receive Details"
    : upperTransferId.startsWith("CBT")
      ? "Cull Bird Receive Details"
      : "Bird Receive Details";

  const labourDetails = [details?.labInfo?.labourName, details?.labInfo?.name]
    .filter(Boolean)
    .join("-");

  const receiveDetails = details?.details || [];

  const totalTransferQty = receiveDetails.reduce(
    (sum, item) => sum + (parseFloat(item?.trQty) || 0),
    0,
  );

  const totalTransferPcs = receiveDetails.reduce(
    (sum, item) => sum + (parseFloat(item?.trPcsQty) || 0),
    0,
  );

  const totalReceiveQty = receiveDetails.reduce(
    (sum, item) => sum + (parseFloat(item?.rQty) || 0),
    0,
  );

  const totalReceivePcs = receiveDetails.reduce(
    (sum, item) => sum + (parseFloat(item?.rPcsQty) || 0),
    0,
  );

  const totalDeviationQty = receiveDetails.reduce(
    (sum, item) => sum + (parseFloat(item?.deviationQty) || 0),
    0,
  );

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={print}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Link to={`/lb-receive-details/${id}`}>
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
          <h2 className="mb-2 text-xl font-bold">{pageTitle}</h2>

          <div>
            <p>Bird Transfer: {transferId || "N/A"}</p>
            <p>UnLoad By: {labourDetails || "N/A"}</p>
          </div>

          <br />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
            <div className="space-y-2">
              <KeyValuePair value={details?.recId || "N/A"} name="Receive Id" />
              <KeyValuePair
                value={details?.transferFrom?.name || "N/A"}
                name="Transfer From"
              />
              <KeyValuePair
                value={
                  details?.date
                    ? dayjs(details.date).format("MMMM D, YYYY")
                    : "N/A"
                }
                name="Receive Date"
              />
            </div>

            <div className="space-y-2">
              <KeyValuePair
                value={details?.chalanNo || "N/A"}
                name="Chalan No"
              />
              <KeyValuePair
                value={details?.recHead || "N/A"}
                name="Receive Head"
              />
              <KeyValuePair
                value={details?.recStore?.name || "N/A"}
                name="Receive Store"
              />
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-secondary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product Name</th>
                <th className="border border-gray-300 p-2">T Qty (KG)</th>
                <th className="border border-gray-300 p-2">T Qty (PCS)</th>
                <th className="border border-gray-300 p-2">R Qty (KG)</th>
                <th className="border border-gray-300 p-2">R Qty (PCS)</th>
                <th className="border border-gray-300 p-2">D Qty (KG)</th>
                <th className="border border-gray-300 p-2">Batch No</th>
                <th className="border border-gray-300 p-2">Note</th>
              </tr>
            </thead>

            <tbody>
              {receiveDetails.map((item, index) => (
                <tr key={item?.id || index} className="text-center text-sm">
                  <td className="border border-gray-300 p-2">
                    {item?.product?.productName || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {parseFloat(item?.trQty) || 0}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {parseFloat(item?.trPcsQty) || 0}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {parseFloat(item?.rQty) || 0}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {parseFloat(item?.rPcsQty) || 0}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {parseFloat(item?.deviationQty) || 0}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.batchNo || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.note || "N/A"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="items-center justify-end px-6 py-6 md:flex">
          <div className="mt-4 text-right">
            <p className="font-semibold">
              Total Transfer: {totalTransferQty} KG ({totalTransferPcs} PCS)
            </p>
            <p className="font-semibold">
              Total Receive: {totalReceiveQty} KG ({totalReceivePcs} PCS)
            </p>
            <p className="font-semibold">
              Total Deviation: {totalDeviationQty} KG
            </p>
            <p className="font-semibold">
              Created By: {details?.crBy || "N/A"}
            </p>
            <p className="font-semibold">
              Approved By: {details?.appBy || "N/A"}
            </p>
            <p className="font-semibold">Status: {details?.status || "N/A"}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <Signature name="Prepared By" />
          <Signature name="Authorized By" />
          <Signature name="Managing Director" />
        </div>
      </div>
    </div>
  );
};

export default PrintLbReceiveDetails;
