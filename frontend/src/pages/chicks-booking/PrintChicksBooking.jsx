import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import ChicksBookingService from "@/services/ChicksBookingService";
import RouteService from "@/services/RouteService";

const columns = [
  "ID",
  "B ID & B Point",
  "Dealer",
  "S Person",
  "Bok & INV Date",
  "Chicks Booking Details",
  "Discount",
  "AdvAmount",
  "TotalAmount",
  "B Type",
  // "Is B Money",
  "Delivery Info",
  "Note",
  "Status",
];

const PrintChicksBooking = () => {
  // chicksBooking list
  const [chicksbookings, setChicksBookings] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  //Road Name
  const [routes, setRoutes] = useState([]);
  const [routeMap, setRouteMap] = useState(new Map());
  const routeNameById = (id) => {
    if (id === null || id === undefined || id === "") return "N/A";
    const keyS = String(id);
    const keyN = Number(id);
    return routeMap.get(keyS) || routeMap.get(keyN) || "N/A";
  };
  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let cBookingId,
        filterDealer,
        filterBookingPoint,
        filterChildCategory,
        filterProduct,
        filterBookingPerson,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        cBookingId = sp.get("cBookingId");
        filterDealer = sp.get("filterDealer");
        filterBookingPoint = sp.get("filterBookingPoint");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterBookingPerson = sp.get("filterBookingPerson");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new ChicksBookingService().getAll(
        cBookingId,
        filterDealer,
        filterBookingPoint,
        filterChildCategory,
        filterProduct,
        filterBookingPerson,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setChicksBookings(data);
      setChicksBookings(data.mergedData);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(searchParams);
  }, []);

  //Road Name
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

  // Grouping chicks details by product and calculating average price
  const groupedSalesDetails = chicksbookings.reduce((acc, cbo) => {
    cbo.chicks_bookings?.forEach((detail) => {
      const productName = detail.product?.productName || "N/A";
      if (!acc[productName]) {
        acc[productName] = {
          bQty: 0,
          totalPrice: 0,
        };
      }
      acc[productName].bQty += Number(detail.bQty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.bQty) || 0) * (Number(detail.salePrice) || 0);
    });
    return acc;
  }, {});

  // Calculating  Total Quantity
  const overallTotalQty = Object.values(groupedSalesDetails).reduce(
    (acc, product) => acc + product.bQty,
    0,
  );

  return (
    <div className="text-black bg-white">
      {/* Inline CSS */}
      <style>
        {`
    body {
      background-color: white !important;
      color: black !important;
    }

    .print\\:hidden {
      display: block !important;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      background-color: white !important;
      color: black !important;
    }

    th,
    td {
      border: 1px solid black;
      padding: 8px;
      text-align: left;
      background-color: white !important;
      color: black !important;
    }

    th {
      background-color: #f4f4f4 !important;
    }

    tr:nth-child(even) {
      background-color: #f9f9f9 !important;
    }

    tr:nth-child(odd) {
      background-color: white !important;
    }

    @media print {
      .print\\:hidden {
        display: none !important;
      }
    }
  `}
      </style>

      <div className="mb-4 flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/chicks-bookings">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      {/* Letter Head */}
      <LetterHead />
      <h2
        className="mb-2 text-center text-xl font-bold"
        style={{ color: "#000000", fontWeight: "bold" }}
      >
        Chicks Sales Booking
      </h2>
      {/* Table */}
      <table className="mt-4">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {chicksbookings.map((cbo, i) => (
            <tr key={i}>
              <Td>{cbo.id}</Td>
              <Td>
                {" "}
                <strong>BID:</strong>
                {cbo.cBookingId || "N/A"} <br /> <strong>BPOint:</strong>{" "}
                {cbo?.bookingPoint?.name || "N/A"}
              </Td>
              <Td>{`${cbo?.dealer?.tradeName}(${cbo?.dealer?.dealerCode}-${cbo?.dealer?.phone}`}</Td>
              <Td>{cbo?.employee?.employeeName || "N/A"}</Td>
              <Td>
                <strong>Bok D:</strong>{" "}
                {dayjs(cbo.bookingDate).format("DD-MM-YYYY")}
                <br />
                <strong>Inv D:</strong>{" "}
                {dayjs(cbo.invoiceDate).format("DD-MM-YYYY")}{" "}
              </Td>
              <Td>
                <div className="text-center">
                  {cbo.chicks_bookings?.map((detail, index) => (
                    <div
                      key={index}
                      className="border-b border-gray-300 pb-1 text-xs"
                    >
                      {index + 1}. {detail.product?.productName || "N/A"}:{" "}
                      <strong>
                        {detail.bQty || "N/A"} × {detail.salePrice || "N/A"} /-
                      </strong>
                    </div>
                  ))}
                </div>
              </Td>
              <Td>{cbo.discount || "N/A"}</Td>
              <Td>{cbo.advanceAmount}</Td>
              <Td>{cbo.totalAmount}</Td>
              <Td>{cbo?.bookingType}</Td>
              {/* <Td>{cbo.isBookingMoney}</Td> */}
              <Td>
                {cbo.deliveryDetails?.length > 0 ? (
                  <div className="space-y-1 text-xs">
                    {cbo.deliveryDetails.map((dd, index) => (
                      <div
                        key={index}
                        className="border-b border-gray-200 pb-1"
                      >
                        <div>
                          <strong>Name:</strong> {dd?.name || "N/A"}
                        </div>
                        <div>
                          <strong>Phone:</strong> {dd?.phone || "N/A"}
                        </div>
                        <div>
                          {/* <strong>Road:</strong> {dd?.roadNo || "N/A"} */}
                          <strong>Road:</strong> {routeNameById(dd?.roadNo)}
                        </div>
                        <div>
                          <strong>Address:</strong> {dd?.address || "N/A"}
                        </div>
                        <div>
                          <strong>Product:</strong>{" "}
                          {dd?.productDetails || "N/A"}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs italic text-gray-500">
                    No Delivery Info
                  </span>
                )}
              </Td>
              <Td>{cbo.note}</Td>
              <Td>{cbo.status}</Td>
            </tr>
          ))}
          <tr className="border border-slate-600 dark:border-slate-700">
            <td colSpan="8" style={{ textAlign: "center" }}>
              <strong>Chicks Booking Details</strong>
            </td>

            <td className="border border-slate-600 pt-2 text-center dark:border-slate-700">
              {chicksbookings?.reduce(
                (prev, curr) => prev + Number(curr?.totalAmount || "N/A"),
                0,
              )}
            </td>
          </tr>
          {/* Product-wise Details */}
          {Object.entries(groupedSalesDetails).map(([productName, product]) => (
            <tr key={productName} className="font-bold">
              <td colSpan="5">
                {productName}: ({product.bQty} )
              </td>
              <td>
                AVP:
                {product.bQty > 0
                  ? (product.totalPrice / product.bQty).toFixed(2)
                  : "N/A"}
                /-
              </td>
            </tr>
          ))}

          {/* Overall Total Quantity */}
          <tr className="font-bold">
            <td colSpan="6" style={{ textAlign: "center" }}>
              Total Quantity: ({overallTotalQty} Pice)
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default PrintChicksBooking;
