import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import SalesBookingService from "@/services/SalesBookingService";
import dayjs from "dayjs";
import Signature from "@/components/ui/Signature";

const columns = [
  "ID",
  // 'Booking Id',
  "B ID & B Point",
  "Bok & INV Date",
  "Sale Booking Details",
  "Dealer",
  "AdvanceAmount",
  "TotalAmount",
  "DiscountType",
  "Discount",
  "Category",
  // 'B Point',
  "B Person",
  "B Type",
  "Is B Money",

  // 'Booking Date',
  // 'Invoice Date',
  "Note",
  "Status",
];

const PrintBooking = () => {
  // SalesBooking list
  const [salesbookings, setSalesBookings] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let bookingId,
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
        bookingId = sp.get("bookingId");
        filterDealer = sp.get("filterDealer");
        filterBookingPoint = sp.get("filterBookingPoint");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterBookingPerson = sp.get("filterBookingPerson");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new SalesBookingService().getAll(
        bookingId,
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
      //setSalesBookings(data);
      setSalesBookings(data.mergedData);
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

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/sales-bookings">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-2 text-center text-xl font-bold">Egg Sales Booking</h2>

      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {salesbookings.map((sbo, i) => (
            <tr key={i}>
              <Td>{sbo.id}</Td>
              {/* <Td>{sbo.bookingId}</Td> */}
              <Td>
                {" "}
                <strong>BID:</strong>
                {sbo.bookingId || "N/A"} <br /> <strong>BPOint:</strong>{" "}
                {sbo?.bookingPoint?.name || "N/A"}
              </Td>
              <Td>
                <strong>Bok D:</strong>{" "}
                {dayjs(sbo.bookingDate).format("DD-MM-YYYY")}
                <br />
                <strong>Inv D:</strong>{" "}
                {dayjs(sbo.invoiceDate).format("DD-MM-YYYY")}{" "}
              </Td>
              <Td>
                <div className="text-center">
                  {sbo.sales_bookings?.map((detail, index) => (
                    <div
                      key={index}
                      className="border-b border-gray-300 pb-1 text-xs"
                    >
                      {index + 1}. {detail.product?.productName || "N/A"}:{" "}
                      <strong>
                        {detail.bookingQty || "N/A"}{" "}
                        {detail.unit?.name || "N/A"} ×{" "}
                        {detail.bookingPrice || "N/A"} /-
                      </strong>
                    </div>
                  ))}
                </div>
              </Td>
              <Td>{`(${sbo?.dealer?.dealerCode}) ${sbo?.dealer?.tradeName} ${sbo?.dealer?.phone} ${sbo?.dealer?.zoneName}`}</Td>
              <Td>{sbo.advanceAmount || "N/A"}</Td>
              <Td>{sbo.totalAmount}</Td>
              <Td>{sbo.discountType || "N/A"}</Td>
              <Td>{sbo.discount || "N/A"}</Td>
              <Td>{sbo?.saleCategory?.name}</Td>
              {/* <Td>{sbo?.bookingPoint?.name}</Td> */}
              <Td>{sbo?.employeeName || "N/A"}</Td>
              <Td>{sbo?.bookingType}</Td>
              <Td>{sbo.isBookingMoney}</Td>

              {/* <Td>{dayjs(sbo.bookingDate).format('MMM D, YYYY')}</Td>
              <Td>{dayjs(sbo.invoiceDate).format('MMM D, YYYY')}</Td> */}
              <Td>{sbo.note}</Td>
              <Td>{sbo.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* Signature Section */}
      <div className="mt-6 hidden w-full justify-between text-sm print:flex">
        <div className="text-center">
          <Signature name="Prepared By" />
        </div>
        <div className="text-center">
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
};

export default PrintBooking;
