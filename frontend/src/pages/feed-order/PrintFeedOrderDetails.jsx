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
import EmployeeService from "@/services/EmployeeService";
import Signature from "@/components/ui/Signature";
import FeedOrderService from "@/services/FeedOrderService";
import { sectorLabel } from "@/services/SectorService";

const PrintFeedOrderDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);
  const [employeeName, setEmployeeName] = useState("N/A");

  async function getOne(id) {
    try {
      const data = await new FeedOrderService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    const fetchEmployeeName = async () => {
      try {
        const employeeService = new EmployeeService();
        const employeeList = await employeeService.getSalesEmpList();

        // Create a map of employeeId to employeeName
        const employeeMap = employeeList.reduce((acc, emp) => {
          acc[emp.employeeId] = emp.employeeName;
          return acc;
        }, {});

        // Find employee name based on salesPerson (employeeId)
        const salesPersonName = employeeMap[details?.salesPerson] || "N/A";
        setEmployeeName(salesPersonName);
      } catch (error) {
        console.error("Failed to fetch employee data:", error);
      }
    };

    if (details?.salesPerson) {
      fetchEmployeeName();
    }
    getOne(id);
  }, [details?.salesPerson]);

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
          <Link to={`/feed-order-details/${id}`}>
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
              Feed Order Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
              <div className="">
                <p>Sales Point: {sectorLabel(details?.sector)}</p>
                <p>Sale Person: {employeeName}</p>
                {/* <p>Sale Booking: {details?.booking?.bookingId}</p> */}
                <p>Dealer: {sorDetails}</p>
                {/* <p>Commission: {details?.commission?.commissionNo}</p> */}
                <p>Authorized Check: {details?.pOverRideBy}</p>
              </div>
            </div>
            <br />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
              <div className="space-y-2">
                {/* <KeyValuePair value={sectorLabel(details?.sector)} name='Sales Point' /> */}
                <KeyValuePair
                  value={details?.saleCategory?.name}
                  name="Sale Category"
                />
                <KeyValuePair
                  value={dayjs(details?.invoiceDate).format("MMMM D, YYYY")}
                  name="Invoice Date"
                />
                <KeyValuePair
                  value={details?.transportType}
                  name="Transport Type"
                />
                <KeyValuePair
                  value={`${details?.othersCost?.othersName} (${details?.othersCost?.othersMoney})`}
                  name="Others Cost"
                />
                <KeyValuePair
                  value={details?.outTransportInfo?.driverName}
                  name="Driver Name"
                />
                <KeyValuePair
                  value={details?.outTransportInfo?.driverPlace}
                  name="Driver Place"
                />
                <KeyValuePair
                  value={details?.deliveryAddress}
                  name="Delivery Address"
                />
              </div>

              <div className="space-y-2">
                <KeyValuePair value={details?.saleType} name="Sale Type" />
                <KeyValuePair
                  value={dayjs(details?.dueDate).format("MMMM D, YYYY")}
                  name="Due Date"
                />
                <KeyValuePair
                  value={details?.transportCost}
                  name="Transport Cost"
                />
                <KeyValuePair value={details?.depotCost} name="Depot Cost" />
                <KeyValuePair
                  value={details?.outTransportInfo?.driverPhone}
                  name="Driver Phone"
                />
                <KeyValuePair
                  value={details?.billingAddress}
                  name="Billing Address"
                />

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
                  <th className="border border-gray-300 p-2">Unit Name</th>
                  <th className="border border-gray-300 p-2">Trade Price</th>
                  <th className="border border-gray-300 p-2">Sale Price</th>
                  <th className="border border-gray-300 p-2">Qty</th>
                  <th className="border border-gray-300 p-2">Unit Batch No</th>
                  <th className="border border-gray-300 p-2">Total Price</th>
                </tr>
              </thead>
              <tbody>
                {details?.feed_details?.map((item, index) => (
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
                      {`${item.bagQty} Bag (${item.qty} Kg)`}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {item?.unitBatchNo}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {item?.salePrice * item?.bagQty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="items-center justify-end px-6 py-6 md:flex">
            <div className="mt-4 text-right">
              <div className="flex justify-between">
                <p className="font-semibold">Vat: {details?.vat}</p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">
                  Discount Type: {details?.discountType}
                </p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">Discount: {details?.discount}</p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">FDiscount: {details?.fDiscount}</p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">
                  Due Amount: {details?.dueAmount}
                </p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">
                  Total Amount: {details?.totalAmount}
                </p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">Created By: {details?.crBy}</p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">Approved By: {details?.appBy}</p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">
                  Payment Status: {details?.paymentStatus}
                </p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">Status: {details?.status}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintFeedOrderDetails;
