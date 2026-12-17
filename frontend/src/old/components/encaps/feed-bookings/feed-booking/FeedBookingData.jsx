import NameValue from './NameValue';

const FeedBookingData = ({ data }) => {
  return (
    <div>
      {/* <h1 className='text-xl my-4 text-gray-900 dark:text-white'>
        Sales Booking Details
      </h1> */}
      {data.feed_bookings.map((detail, index) => (
        <div
          className='grid grid-cols-5 px-4 border border-gray-300'
          style={{ fontSize: 'smaller' }}
        >
          <NameValue name='Product' value={`${detail.product?.productName}`} />
          {/* <NameValue name='Category' value={`${detail.category?.name}`} /> */}
          <NameValue name='Unit' value={`${detail.unit?.name}`} />
          {/* <NameValue name='Bag Qty' value={detail.bagQty} />
          <NameValue name='Booking Qty' value={detail.bookingQty} /> */}
          <NameValue
            name='Booking Qty'
            value={`${detail.bagQty} Bag (${detail.bookingQty} Kg)`}
          />
          <NameValue name='Booking Price' value={detail.bookingPrice} />
          <NameValue name='Note' value={detail.noteDetails} />
        </div>
      ))}
    </div>
  );
};

export default FeedBookingData;
