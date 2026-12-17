import React, { useEffect, useState } from "react";
import { LabelField, SearchableSelect } from "../ui/FromField.jsx";
import ChicksBookingService from "@/services/ChicksBookingService.js";
import clsx from "clsx";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import SpinnerSquare from "@/pages/chicks-sales/SpinnerSquare.jsx";

const chicksBookingService = new ChicksBookingService();

export default function SalesBooking({
  salesPoints,
  employees,
  setSelectedUnit,
  setValidationErrors,
  validationErrors,
  setFormData,
  formData,
  setAddProducts,
  selectedBookingDetails,
  setSelectedBookingDetails,
  allEdit,
  reloadData,
  setReloadData,
  setAllEdit,
}) {
  const [salesBookings, setSalesBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Transform the bookings data into options format for SearchableSelect
  const transformBookingsToOptions = (bookings) => {
    return bookings.map((booking) => ({
      value: booking.id,
      label: `${booking.cBookingId} - ${booking.dealer.tradeName} (${booking.bookingPoint.name})`,
      rawData: booking,
    }));
  };

  // Set salesPoint, salesPerson, and bookingId when allEdit or selectedBookingDetails changes
  useEffect(() => {
    if (allEdit || selectedBookingDetails) {
      const updatedFormData = {
        ...formData,
        salesPoint:
          allEdit?.sector?.id || selectedBookingDetails?.bookingPoint?.id || "",
        salesPerson: Number(
          allEdit?.employee?.id ||
            selectedBookingDetails?.employee?.employeeId ||
            "",
        ),
        salesBooking: allEdit?.booking?.id || selectedBookingDetails?.id || "",
        bookingId:
          allEdit?.booking?.id || selectedBookingDetails?.cBookingId || "",
      };

      setFormData(updatedFormData);
      setSelectedUnit(
        allEdit?.salesPointId || selectedBookingDetails?.bookingPoint?.id || "",
      );
    }
  }, [allEdit, selectedBookingDetails]);

  // Fetch all sales bookings on component mount
  useEffect(() => {
    const fetchStockDetails = async () => {
      setError(null);
      setIsLoading(true);
      try {
        const data = await chicksBookingService.getChicksBookList();
        setSalesBookings(transformBookingsToOptions(data));
      } catch (error) {
        console.error("Failed to fetch stock details:", error);
        setError("Failed to load sales bookings");
      } finally {
        setIsLoading(false);
      }
    };

    fetchStockDetails();
  }, []);

  // Fetch booking details when a booking is selected
  useEffect(() => {
    if (formData.salesBooking) {
      const fetchBookingDetails = async () => {
        try {
          const data = await chicksBookingService.getChicksBookingById(
            formData.salesBooking,
          );
          setSelectedBookingDetails(data);

          // Update form data with booking details
          // setFormData((prev) => ({
          //   ...prev,
          //   bookingDetails: data,
          // }));

          setAllEdit({
            id: data.id,
            bookingId: data.cBookingId,
            dealer: data.dealer,
            sector: data.bookingPoint,
            company: {
              id: 3,
              nameEn: "Demo Trading Ltd.",
            },
            cZone: data.cZone,
            // routeIds: [13, 22], // not found
            // routes: [
            //   {
            //     id: 13,
            //     name: "13. Gazipur to Mymensingh",
            //   },
            //   {
            //     id: 22,
            //     name: "22.Gazipur To Hobigonj-2",
            //   },
            // ],
            employee: data.employee,
            isMultiDelivery: data.isMultiDelivery,
            // deliveryAddress: "শিবচর, মাদারিপুর",
            totalAmount: data.totalAmount,
            // subTotal: "311661",
            // discount: data.discount,
            // discountType: data.discountType,
            paymentType: "Bank Transfer",
            saleType: "Wholesale",
            discountType: "fixed",
            fDiscount: data.discount,
            vat: "0",
            invoiceDate: data.invoiceDate,
            bookingDate: data.bookingDate,
            dueDate: "2025-12-28",
            pOverRideBy: null,
            isBookingMoney: data.isBookingMoney,
            othersCost: [],
            note: data.note,
            crBy: data.crBy,
            deliveryDetails: data.deliveryDetails,
            appBy: data.appBy,
            authBy: null,
            chicks_details: data.chicks_bookings.map((e) => ({
              id: e.id,

              chicks: {
                id: e.chicksBooking?.id,
                chicksId: e.chicksBooking?.cBookingId,
              },

              product: {
                id: e.product?.id,
                productName: e.product?.productName,
                sizeOrWeight: e.product?.sizeOrWeight,
                shortName: e.product?.shortName,
              },

              invoiceName: e.product?.productName,

              boxQty: null, // calculate if needed
              saleQty: e.bQty,
              dQty: e.bQty,

              zonePrice: e.salePrice,
              salePrice: e.salePrice,

              // batchNo: e.product?.batchNo,
              batchNo: "25-60-C-123", //most be batchNo match
              note: e.note,
            })),
          });
        } catch (error) {
          console.error("Failed to fetch booking details:", error);
          setError("Failed to load booking details");
        }
      };

      fetchBookingDetails();
    } else {
      setSelectedBookingDetails(null);
    }
  }, [formData.salesBooking]);

  const handleSelectChange = (name) => (selectedOption) => {
    const value = selectedOption ? selectedOption.value : "";

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when field changes
    setValidationErrors((prev) => ({
      ...prev,
      [name]: undefined,
    }));

    // For salesPoint selection, update selected unit
    if (name === "salesPoint") {
      setSelectedUnit(selectedOption);
      setAddProducts([]);
    }
  };

  // console.log("dataLoaded", reloadData);

  return (
    <div className="rounded-md p-4 pb-4 shadow dark:bg-gray-800">
      <div class="flex justify-between">
        <h1 className="mb-4 text-2xl font-bold">Sales Order</h1>
        {reloadData && <SpinnerSquare />}
        <button
          onClick={() => setReloadData(true)}
          className="mb-4 text-2xl font-bold"
        >
          <ArrowPathIcon
            className={clsx(
              "h-8 w-8 cursor-pointer hover:text-amber-500",
              reloadData && "animate-spin",
            )}
          />
        </button>
      </div>

      {error && <div className="mb-4 text-red-500">{error}</div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Sales Point Field */}
        <div className="flex flex-col">
          <LabelField htmlFor="salesPoint">Sales Point</LabelField>
          <SearchableSelect
            options={salesPoints}
            value={salesPoints.find(
              (option) => option.value === formData.salesPoint,
            )}
            onChange={handleSelectChange("salesPoint")}
            placeholder="Search Sales Point..."
            isInvalid={!!validationErrors.salesPoint}
            key={`salesPoint-${formData.salesPoint}`} // Force re-render on value change
          />
          {validationErrors.salesPoint && (
            <p className="mt-1 text-xs text-red-500">
              {validationErrors.salesPoint}
            </p>
          )}
        </div>
        {/* Sales Person Field */}
        <div className="flex flex-col">
          <LabelField htmlFor="salesPerson">Sales Person</LabelField>
          <SearchableSelect
            options={employees}
            value={employees.find(
              (option) => option.value === Number(formData.salesPerson),
            )}
            onChange={handleSelectChange("salesPerson")}
            placeholder="Search Sales Person..."
            isInvalid={!!validationErrors.salesPerson}
            key={`salesPerson-${formData.salesPerson}`} // Force re-render on value change
          />
          {validationErrors.salesPerson && (
            <p className="mt-1 text-xs text-red-500">
              {validationErrors.salesPerson}
            </p>
          )}
        </div>

        {/* Sales Booking Field */}
        <div className="flex flex-col">
          <LabelField htmlFor="salesBooking">Sales Booking</LabelField>
          <SearchableSelect
            options={salesBookings}
            value={salesBookings.find(
              (option) => option.value === formData.salesBooking,
            )}
            onChange={handleSelectChange("salesBooking")}
            placeholder="Search Booking..."
            isLoading={isLoading}
            className={clsx("dark:bg-gray-600")}
            isInvalid={!!validationErrors.salesBooking}
            key={`salesBooking-${formData.salesBooking}`} // Force re-render on value change
          />
          {validationErrors.salesBooking && (
            <p className="mt-1 text-xs text-red-500">
              {validationErrors.salesBooking}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
