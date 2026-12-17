import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import Logo from "@/assets/images/logo/logo.svg";
import ChicksStockAdjustmentService from "@/services/ChicksStockAdjustmentService";
import defaultVector from "../../assets/images/avatar/no-image.svg";
import ProfileImage from "@/assets/images/users/user-1.jpg";

const ChicksStockAdjustmentDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);
  const [companyData, setCompanyData] = useState(null);

  const fetchData = async (id) => {
    setLoading(true);
    try {
      const data = await new ChicksStockAdjustmentService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData(id);
  }, [id]);

  if (loading) return <Loading />;

  const print = () => {
    window.print();
  };

  return (
    <>
      <div className="flex justify-start">
        <Link to="/chicks-stock-adj-index">
          <Button
            text="Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-500"
          />
        </Link>
      </div>
      <br></br>
      <div className="mx-auto max-w-4xl rounded-lg border border-gray-300 p-6">
        <div className="mb-6 text-center">
          <img
            src={companyData?.image ? companyData?.image : Logo}
            alt="company logo"
            className="mx-auto mb-4 h-auto w-10"
          />
          <h2 className="text-xl font-bold">Demo Feed</h2>
          <p>Head Office: Moghbazar, Dhaka, Bangladesh</p>
          <p>Mobile: +880 1705463350</p>
          <p>Email: support@demo.local</p>
          <p>Website: https://sales.ciphercall.dev</p>
        </div>

        {/* Adjustment Info */}
        {details && (
          <div className="mb-6 flex items-center justify-between">
            {details[0]?.image && (
              <img
                src={details[0]?.image}
                alt="Reference"
                className="h-auto w-20 rounded border object-contain p-1"
              />
            )}
            <h4 className="text-sm font-semibold">
              <strong> Sector:</strong>
              {details[0]?.sector?.name || "N/A"}
            </h4>
            <h4 className="text-sm font-semibold">
              <strong> Breed:</strong>
              {details[0]?.breed?.breedName || "N/A"}
            </h4>
            <h4 className="text-sm font-semibold">
              <strong> Date:</strong>
              {dayjs(details[0]?.date).format("DD/MM/YYYY") || "N/A"}
            </h4>
            <div>
              <p className="text-sm">
                <strong>AdjId:</strong> {details[0]?.adjId || "N/A"}
              </p>
              <p className="text-sm">
                <strong>Adj Type:</strong> {details[0]?.adjType || "N/A"}
              </p>
              <p className="text-sm">
                <strong>Adj Category:</strong>{" "}
                {details[0]?.adjCategory || "N/A"}
              </p>
              <p className="text-sm font-semibold">
                Reference ID:{" "}
                <span className="font-normal">
                  {details[0]?.referenceId || "N/A"}
                </span>
              </p>
              <p className="text-sm font-semibold">
                Reference Type:{" "}
                <span className="font-normal">
                  {details[0]?.referenceType || "N/A"}
                </span>
              </p>
            </div>
          </div>
        )}

        <table className="mb-6 w-full border-collapse border border-secondary-400">
          <thead>
            <tr>
              <th className="border border-gray-400 p-2 text-center">
                Product
              </th>
              <th className="border border-gray-400 p-2 text-center">
                Initial Qty
              </th>
              <th className="border border-gray-400 p-2 text-center">
                Adj Qty
              </th>
              <th className="border border-gray-400 p-2 text-center">
                Final Qty
              </th>
              <th className="border border-gray-400 p-2 text-center">
                Batch No
              </th>
              <th className="border border-gray-400 p-2 text-center">
                Remarks
              </th>
            </tr>
          </thead>
          <tbody>
            {details &&
              details.map((item) => (
                <tr key={item.id}>
                  <td className="border border-gray-400 p-2 text-center">
                    {/* {item.product.productName} */}
                    {item.product.shortName}
                  </td>
                  <td className="border border-gray-400 p-2 text-center">
                    {item.initialQty}
                  </td>
                  <td className="border border-gray-400 p-2 text-center">
                    {item.adjQty}
                  </td>
                  <td className="border border-gray-400 p-2 text-center">
                    {item.finalQty}
                  </td>
                  <td className="border border-gray-400 p-2 text-center">
                    {item.batchNo}
                  </td>
                  <td className="border border-gray-400 p-2 text-center">
                    {item.note}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div>
            <h6 className="font-semibold">Signature</h6>
            <div className="border-black mt-4 w-40 border-t-2"></div>
          </div>

          <Link to={`/_print/chicks-stock-adj-d-print/${details?.[0]?.adjId}`}>
            <Button
              text={"Print Chicks Stock Adjustment Details"}
              icon={"heroicons:printer"}
              className="btn-sm bg-success-600"
              textColor="text-black"
            />
          </Link>
        </div>
      </div>
    </>
  );
};

export default ChicksStockAdjustmentDetails;
