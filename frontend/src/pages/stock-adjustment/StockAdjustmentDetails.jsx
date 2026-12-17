import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import Loading from "@/components/Loading";
import dayjs from "dayjs";
import StockAdjustmentService from "@/services/StockAdjustmentService";
import Logo from "@/assets/images/logo/logo.svg";

const StockAdjustmentDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);
  const [companyData, setCompanyData] = useState(null);

  const fetchData = async (id) => {
    setLoading(true);
    try {
      const data = await new StockAdjustmentService().getOne(id);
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
        <Link to="/stock-adj-index">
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
          <h2 className="text-xl font-bold">Demo Egg</h2>
          <p>Head Office: Moghbazar, Dhaka, Bangladesh</p>
          <p>Mobile: +880 1705463350</p>
          <p>Email: support@demo.local</p>
          <p>Website: https://sales.ciphercall.dev</p>
        </div>

        {details && (
          <div className="mb-6 flex items-center justify-between">
            {/* <h4 className='text-lg font-semibold'>Stock Adjustment</h4> */}
            <h4 className="text-lg font-semibold">
              Sector:
              {details[0]?.sector?.name || "N/A"}
            </h4>

            <h4 className="text-lg font-semibold">
              Date:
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

        {/* Remarks */}
        {/* <div className='mb-6'>
        <h6 className='font-semibold'>Remarks:</h6>
        <p>{details[0]?.note || 'N/A'}</p>
      </div> */}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div>
            <h6 className="font-semibold">Signature</h6>
            <div className="border-black mt-4 w-40 border-t-2"></div>
          </div>

          {/* <Button
          text='Print Stock Adjustment'
          onClick={print}
          className='bg-primary-500 text-white'
        /> */}

          {/* <Link to={`/_print/stock-adj-d-print/${details?.id}`}> */}
          <Link to={`/_print/stock-adj-d-print/${details?.[0]?.adjId}`}>
            <Button
              text={"Print Stock Adjustment Details"}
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

export default StockAdjustmentDetails;
