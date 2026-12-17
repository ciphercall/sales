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
import FeedBookingService from "@/services/FeedBookingService";

const PrintFeedBookingDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);
  const [employeeName, setEmployeeName] = useState("N/A");

  async function getOne(id) {
    try {
      const data = await new FeedBookingService().getOne(id);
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

        // Find employee name based on bookingPerson (employeeId)
        const bookingPersonName = employeeMap[details?.bookingPerson] || "N/A";
        setEmployeeName(bookingPersonName);
      } catch (error) {
        console.error("Failed to fetch employee data:", error);
      }
    };

    if (details?.bookingPerson) {
      fetchEmployeeName();
    }
    getOne(id);
  }, [details?.bookingPerson]);

  const fboDetails = ` (${details?.dealer?.dealerCode}) ${details?.dealer?.tradeName}-${details?.dealer?.zoneName} `;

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
          <Link to={`/feed-booking-details/${id}`}>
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
              Feed Booking Invoice
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
              <div className="">
                <p>Booking Point: {details?.bookingPoint?.name}</p>
                <p>Sale Person: {employeeName}</p>
                <p>Dealer: {fboDetails}</p>
                <p>SaleCategory: {details?.saleCategory?.name}</p>
              </div>
            </div>
            <br />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
              <div className="space-y-2">
                {/* <KeyValuePair
                  value={details?.commission?.commissionNo}
                  name='Commission'
                /> */}
                <KeyValuePair
                  value={dayjs(details?.bookingDate).format("MMMM D, YYYY")}
                  name="Booking Date"
                />

                <KeyValuePair
                  value={
                    details?.isBookingMoney
                      ? "BookingMoney"
                      : "Not BookingMoney"
                  }
                  name="Is BookingMoney"
                />
              </div>

              <div className="space-y-2">
                <KeyValuePair
                  value={details?.bookingType}
                  name="Booking Type"
                />

                <KeyValuePair
                  value={dayjs(details?.invoiceDate).format("MMMM D, YYYY")}
                  name="Invoice Date"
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
                  <th className="border border-gray-300 p-2">Booking Price</th>
                  <th className="border border-gray-300 p-2">Booking Qty</th>
                  <th className="border border-gray-300 p-2">Total Price</th>
                  <th className="border border-gray-300 p-2">Note Details</th>
                </tr>
              </thead>
              <tbody>
                {details?.feed_bookings?.map((item, index) => (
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
                      {item?.bookingPrice}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {/* {item?.bookingQty} */}
                      {`${item.bagQty} Bag (${item.bookingQty} Kg)`}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {item?.bookingPrice * item?.bagQty}
                    </td>
                    <td className="border border-gray-300 p-2">
                      {item?.noteDetails || "N/A"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="items-center justify-end px-6 py-6 md:flex">
            <div className="mt-4 text-right">
              <div className="flex justify-between">
                <p className="font-semibold">
                  Discount Type: {details?.discountType}
                </p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">Discount: {details?.discount}</p>
              </div>
              <div className="flex justify-between">
                <p className="font-semibold">
                  Advance Amount: {details?.advanceAmount || 0}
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

export default PrintFeedBookingDetails;
