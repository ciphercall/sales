import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';
// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import dayjs from 'dayjs';
import FeedBookingService from '@/services/FeedBookingService.js';

const columns = [
  'ID',
  //'Booking Id',
  'B ID & B Point',
  'Dealer',
  'B Person',
  'Bok & INV Date',
  'Feed Booking Details',
  // 'Commission',
  'AdvAmount',
  'TotalAmount',
  // 'DiscountType',
  'Discount',
  'Category',
  // 'B Point',
  'B Type',
  'Is B Money',
  // 'Booking Date',
  // 'Invoice Date',
  'Note',
  'Status',
];

const PrintFeedBooking = () => {
  // FeedBooking list
  const [feedbookings, setFeedBookings] = useState([]);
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
        bookingId = sp.get('bookingId');
        filterDealer = sp.get('filterDealer');
        filterBookingPoint = sp.get('filterBookingPoint');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        filterBookingPerson = sp.get('filterBookingPerson');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new FeedBookingService().getAll(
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
        limit
      );
      //setFeedBookings(data);
      setFeedBookings(data.mergedData);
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

  // Grouping feed details by product and calculating average price
  const groupedSalesDetails = feedbookings.reduce((acc, fbo) => {
    fbo.feed_bookings?.forEach((detail) => {
      const productName = detail.product?.productName || 'N/A';
      if (!acc[productName]) {
        acc[productName] = {
          bookingQty: 0,
          bagQty: 0,
          totalPrice: 0,
          unit: detail.unit?.name || 'N/A',
        };
      }
      acc[productName].bookingQty += Number(detail.bookingQty) || 0;
      acc[productName].bagQty += Number(detail.bagQty) || 0;
      acc[productName].totalPrice +=
        (Number(detail.bookingQty) || 0) * (Number(detail.bookingPrice) || 0);
    });
    return acc;
  }, {});

  // Calculating  Total Quantity
  const overallTotalQty = Object.values(groupedSalesDetails).reduce(
    (acc, product) => acc + product.bookingQty,
    0
  );

  const overallTotalBagQty = Object.values(groupedSalesDetails).reduce(
    (acc, product) => acc + product.bagQty,
    0
  );

  return (
    <div className='bg-white text-black'>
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

      <div className='flex gap-4 mb-4 print:hidden'>
        <Button
          onClick={() => print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm text-white'
        />
        <Link to='/old-feed-sales/feed-bookings'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      {/* Letter Head */}
      <LetterHead />
      <h2
        className='text-xl font-bold text-center mb-2'
        style={{ color: '#000000', fontWeight: 'bold' }}
      >
        Feed Sales Booking
      </h2>
      {/* Table */}
      {/* <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'> */}
      <table className='mt-4'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {feedbookings.map((fbo, i) => (
            <tr key={i}>
              <Td>{fbo.id}</Td>
              {/* <Td>{fbo.bookingId}</Td> */}
              <Td>
                {' '}
                <strong>BID:</strong>
                {fbo.bookingId || 'N/A'} <br /> <strong>BPOint:</strong>{' '}
                {fbo?.bookingPoint?.name || 'N/A'}
              </Td>
              <Td>{`(${fbo?.dealer?.dealerCode}) ${fbo?.dealer?.tradeName} ${fbo?.dealer?.phone} ${fbo?.dealer?.zoneName}`}</Td>
              <Td>{fbo?.employeeName || 'N/A'}</Td>
              <Td>
                <strong>Bok D:</strong>{' '}
                {dayjs(fbo.bookingDate).format('DD-MM-YYYY')}
                <br />
                <strong>Inv D:</strong>{' '}
                {dayjs(fbo.invoiceDate).format('DD-MM-YYYY')}{' '}
              </Td>
              <Td>
                <div className='text-center'>
                  {fbo.feed_bookings?.map((detail, index) => (
                    <div
                      key={index}
                      className='text-xs border-b border-gray-300 pb-1'
                    >
                      {index + 1}. {detail.product?.productName || 'N/A'}:{' '}
                      <strong>
                        {detail.bagQty || 'N/A'} Bag (
                        {detail.bookingQty || 'N/A'}{' '}
                        {detail.unit?.name || 'N/A'}) ×{' '}
                        {detail.bookingPrice || 'N/A'} /-
                      </strong>
                    </div>
                  ))}
                </div>
              </Td>
              {/* <Td>{fbo?.commission?.commissionNo}</Td> */}
              <Td>{fbo.advanceAmount}</Td>
              <Td>{fbo.totalAmount}</Td>
              {/* <Td>{fbo.discountType || 'N/A'}</Td> */}
              <Td>{fbo.discount || 'N/A'}</Td>
              <Td>{fbo?.saleCategory?.name}</Td>
              {/* <Td>{fbo?.bookingPoint?.name}</Td> */}

              <Td>{fbo?.bookingType}</Td>
              <Td>{fbo.isBookingMoney}</Td>
              {/* <Td>{dayjs(fbo.bookingDate).format('MMM D, YYYY')}</Td>
              <Td>{dayjs(fbo.invoiceDate).format('MMM D, YYYY')}</Td> */}
              <Td>{fbo.note}</Td>
              <Td>{fbo.status}</Td>
            </tr>
          ))}
          <tr className='border border-slate-600 dark:border-slate-700'>
            <td colSpan='7' style={{ textAlign: 'center' }}>
              <strong>Feed Booking Details</strong>
            </td>

            <td className='text-center pt-2 border border-slate-600 dark:border-slate-700'>
              {feedbookings?.reduce(
                (prev, curr) => prev + Number(curr?.totalAmount || 'N/A'),
                0
              )}
            </td>
          </tr>
          {/* Product-wise Details */}
          {Object.entries(groupedSalesDetails).map(([productName, product]) => (
            <tr key={productName} className='font-bold'>
              <td colSpan='5'>
                {productName}: {product.bagQty} Bag ({product.bookingQty}{' '}
                {product.unit})
              </td>
              <td>
                AVP:
                {product.bookingQty > 0
                  ? (product.totalPrice / product.bookingQty).toFixed(2)
                  : 'N/A'}
                /-
              </td>
            </tr>
          ))}

          {/* Overall Total Quantity */}
          <tr className='font-bold'>
            <td colSpan='6' style={{ textAlign: 'center' }}>
              Total Quantity: {overallTotalBagQty.toFixed(2)} Bag (
              {overallTotalQty} Kg)
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export default PrintFeedBooking;
