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
import Logo from "@/assets/images/logo/logo.svg";
import defaultVector from "../../assets/images/avatar/no-image.svg";
import ProfileImage from "@/assets/images/users/user-1.jpg";
import ChicksStockAdjustmentService from "@/services/ChicksStockAdjustmentService";
import { sectorLabel } from "@/services/SectorService";

const PrintChicksAdjustmentDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);
  const [companyData, setCompanyData] = useState(null);

  async function getOne(id) {
    try {
      const data = await new ChicksStockAdjustmentService().getOne(id);

      setDetails(data);
    } catch (err) {
      console.error("Error fetching Stock Adjustments Details:", err);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    getOne(id);
  }, [id]);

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
          <Link to={`/chicks-stock-adj-details/${id}`}>
            <Button
              text="Back"
              icon="heroicons:arrow-left"
              className="btn-sm bg-primary-500 text-white"
            />
          </Link>
        </div>
        <br />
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
                {sectorLabel(details[0]?.sector, "N/A")}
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
                      {item.note}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          <div className="flex justify-around">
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

export default PrintChicksAdjustmentDetails;
