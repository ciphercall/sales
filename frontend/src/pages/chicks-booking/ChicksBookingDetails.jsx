import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Icon from "@/components/ui/Icon";
import Card from "@/components/ui/Card";
import BasicArea from "../chart/appex-chart/BasicArea";
import Button from "../../components/ui/Button";
import dayjs from "dayjs";
// import images
import ProfileImage from "@/assets/images/users/user-1.jpg";
//import KeyValuePair from '@/components/ui/KeyValuePair';
import Loading from "@/components/Loading";
import ChicksBookingService from "@/services/ChicksBookingService";
import RouteService from "@/services/RouteService";

const ChicksBookingDetails = () => {
  const params = useParams();
  const { id } = params;

  const KeyValuePair = ({ name, value }) => (
    <div className="flex justify-between">
      <span className="w-1/2 font-medium">{name}:</span>
      <span className="w-1/2 text-left">{value}</span>
      {/* Align the value to the right */}
    </div>
  );

  const [loading, setLoading] = useState(false);

  const [routes, setRoutes] = useState([]);
  const [routeMap, setRouteMap] = useState(new Map());

  const routeNameById = (id) => {
    if (id === null || id === undefined || id === "") return "N/A";
    const key = String(id);
    return routeMap.get(key) || routeMap.get(Number(key)) || "N/A";
  };

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new ChicksBookingService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getOne(id);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const rs = await new RouteService().getAll();
        const list = Array.isArray(rs) ? rs : (rs?.data ?? []);
        setRoutes(list);
        const m = new Map();
        list.forEach((r) => {
          m.set(String(r.id), r.name);
          m.set(Number(r.id), r.name);
        });
        setRouteMap(m);
      } catch (e) {
        console.error("Failed to load routes", e);
      }
    })();
  }, []);

  if (loading) return <Loading />;
  const cboDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;
  return (
    <>
      <div className="my-2 flex justify-end gap-4">
        <Link to={`/_print/chicks-booking-details-print/${details?.id}`}>
          <Button
            text={"Print Chicks Booking Invoice"}
            icon={"heroicons:printer"}
            className="btn-sm bg-success-600"
            textColor="text-black"
          />
        </Link>
        <Link to="/chicks-bookings">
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
          <h2 className="text-green mb-2 text-center text-xl font-bold">
            Chicks Booking Invoice
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1">
            <div className="">
              <p>Booking Point: {details?.bookingPoint?.name}</p>
              <p>Sale Person: {details?.employee?.employeeName}</p>
              <p>Dealer: {cboDetails}</p>
            </div>
          </div>

          <br />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
            <div className="space-y-2">
              <KeyValuePair
                value={dayjs(details?.bookingDate).format("MMMM D, YYYY")}
                name="Booking Date"
              />
              <KeyValuePair
                value={
                  String(details?.isBookingMoney) === "true"
                    ? "BookingMoney"
                    : "Not BookingMoney"
                }
                name="Is BookingMoney"
              />
              <KeyValuePair
                value={
                  String(details?.isMultiDelivery) === "true"
                    ? "MultiDelivery"
                    : "Not MultiDelivery"
                }
                name="Is MultiDelivery"
              />

              <KeyValuePair value={details?.note} name="Note" />
            </div>

            <div className="space-y-2">
              <KeyValuePair value={details?.bookingType} name="Booking Type" />

              <KeyValuePair
                value={dayjs(details?.invoiceDate).format("MMMM D, YYYY")}
                name="Invoice Date"
              />
              <div>
                <span className="font-medium">Delivery Info:</span>
                {details?.deliveryDetails?.length > 0 ? (
                  <div className="mt-2 space-y-2 text-sm">
                    {details.deliveryDetails.map((dd, i) => (
                      <div
                        key={i}
                        className="flex flex-wrap gap-x-6 gap-y-1 rounded-md border border-gray-200 p-2"
                      >
                        <div>
                          <strong>Name:</strong> {dd.name || "N/A"}
                        </div>
                        <div>
                          <strong>Phone:</strong> {dd.phone || "N/A"}
                        </div>
                        <div>
                          {/* <strong>Road No:</strong> {dd.roadNo || "N/A"} */}
                          <strong>Road:</strong> {routeNameById(dd.roadNo)}
                        </div>
                        <div>
                          <strong>Address:</strong> {dd.address || "N/A"}
                        </div>
                        <div>
                          <strong>Product Details:</strong>{" "}
                          {dd.productDetails || "N/A"}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm italic text-gray-500">
                    No Delivery Info
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className="w-full overflow-x-auto">
          <table className="w-full table-auto border-collapse border border-gray-300">
            <thead>
              <tr className="bg-secondary-500 text-sm text-white">
                <th className="border border-gray-300 p-2">Product Name</th>
                <th className="border border-gray-300 p-2">Booking Price</th>
                <th className="border border-gray-300 p-2">Booking Qty</th>
                <th className="border border-gray-300 p-2">Total Price</th>
                <th className="border border-gray-300 p-2">Note</th>
              </tr>
            </thead>
            <tbody>
              {details?.chicks_bookings?.map((item, index) => (
                <tr
                  key={index}
                  className={"bg-black text-black text-center text-sm"}
                >
                  <td className="border border-gray-300 p-2">
                    {item?.product?.productName || "N/A"}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.salePrice}
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.bQty} Pice
                  </td>
                  <td className="border border-gray-300 p-2">
                    {item?.salePrice}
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
      </div>
    </>
  );
};

export default ChicksBookingDetails;
