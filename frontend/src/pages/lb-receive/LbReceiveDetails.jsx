import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import LbReceiveService from "@/services/LbReceiveService";

const LbReceiveDetails = () => {
  const { id } = useParams();

  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);

  const KeyValuePair = ({ name, value }) => (
    <div className="flex justify-between">
      <span className="w-1/2 font-medium">{name}:</span>
      <span className="w-1/2 text-left">{value || "N/A"}</span>
    </div>
  );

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

  const transferId = details?.lbTransfers?.trId || "N/A";
  const upperTransferId = String(transferId).toUpperCase();

  // Transfer ID অনুযায়ী Details page title
  const pageTitle = upperTransferId.startsWith("LBT")
    ? "Live Bird Receive Details"
    : upperTransferId.startsWith("CBT")
      ? "Cull Bird Receive Details"
      : "Bird Receive Details";

  const labourName =
    [details?.labInfo?.labourName, details?.labInfo?.name]
      .filter(Boolean)
      .join("-") || "N/A";

  const receiveDetails = details?.details || [];

  const totalTransferQty = receiveDetails.reduce(
    (sum, item) => sum + (Number(item?.trQty) || 0),
    0,
  );

  const totalTransferPcsQty = receiveDetails.reduce(
    (sum, item) => sum + (Number(item?.trPcsQty) || 0),
    0,
  );

  const totalReceiveQty = receiveDetails.reduce(
    (sum, item) => sum + (Number(item?.rQty) || 0),
    0,
  );

  const totalReceivePcsQty = receiveDetails.reduce(
    (sum, item) => sum + (Number(item?.rPcsQty) || 0),
    0,
  );

  const totalDeviationQty = receiveDetails.reduce(
    (sum, item) => sum + (Number(item?.deviationQty) || 0),
    0,
  );

  return (
    <>
      <div className="my-2 flex justify-end gap-4 print:hidden">
        <Link to={`/_print/lb-receive-d-print/${details?.id}`}>
          <Button
            text={`Print ${pageTitle}`}
            icon="heroicons:printer"
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>

        <Link to="/lb-receives">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>

      <div className="rounded-lg border border-gray-300 p-6">
        <div className="mb-4 border-b-2 pb-4">
          <h2 className="mb-2 text-xl font-bold">{pageTitle}</h2>

          <div className="mb-4">
            <p>Bird Transfer: {transferId}</p>
            <p>UnLoad By: {labourName}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
                value={
                  details?.date
                    ? dayjs(details.date).format("MMMM D, YYYY")
                    : "N/A"
                }
                name="Receive Date"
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
                    {Number(item?.trQty) || 0} Kg
                  </td>

                  <td className="border border-gray-300 p-2">
                    {Number(item?.trPcsQty) || 0} Pcs
                  </td>

                  <td className="border border-gray-300 p-2">
                    {Number(item?.rQty) || 0} Kg
                  </td>

                  <td className="border border-gray-300 p-2">
                    {Number(item?.rPcsQty) || 0} Pcs
                  </td>

                  <td className="border border-gray-300 p-2">
                    {Number(item?.deviationQty) || 0} Kg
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
          <div className="mt-4 space-y-1 text-right">
            <p className="font-semibold">
              Total Transfer: {totalTransferQty} Kg ({totalTransferPcsQty} Pcs)
            </p>

            <p className="font-semibold">
              Total Receive: {totalReceiveQty} Kg ({totalReceivePcsQty} Pcs)
            </p>

            <p className="font-semibold">
              Total Deviation: {totalDeviationQty} Kg
            </p>

            <p className="font-semibold">Status: {details?.status || "N/A"}</p>

            <p className="font-semibold">
              Created By: {details?.crBy || "N/A"}
            </p>

            <p className="font-semibold">
              Approved By: {details?.appBy || "N/A"}
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default LbReceiveDetails;
