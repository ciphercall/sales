export default function BookingDetails({ selectedBookingDetails }) {
  return (
    <div className="h-28 rounded-md bg-teal-500/20 p-4 shadow">
      <h1 className="mb-2 text-lg font-bold">Booking Details</h1>
      {selectedBookingDetails?.chicks_bookings.map((booking, index) => (
        <div key={booking.id}>
          <p className="mb-1 text-sm">
            {index + 1}. {booking.product.productName} {booking.bQty} X{" "}
            {booking.salePrice} = {booking.bQty * booking.salePrice}
          </p>
        </div>
      ))}
    </div>
  );
}
