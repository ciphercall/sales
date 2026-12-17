import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';
// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import SalesBookingService from '@/services/SalesBookingService.js';
import dayjs from 'dayjs';
import Signature from '@/old/components/ui/Signature.jsx';

const columns = [
  'ID',
  // 'Booking Id',
  'B ID & B Point',
  'Bok & INV Date',
  'Sale Booking Details',
  'Dealer',
  'AdvanceAmount',
  'TotalAmount',
  'DiscountType',
  'Discount',
  'Category',
  // 'B Point',
  'B Person',
  'B Type',
  'Is B Money',

  // 'Booking Date',
  // 'Invoice Date',
  'Note',
  'Status',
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
        limit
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

      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm text-white'
        />
        <Link to='/old-egg-sales/sales-bookings'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>Egg Sales Booking</h2>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {salesbookings.map((sbo, i) => (
            <tr key={i}>
              <Td>{sbo.id}</Td>
              {/* <Td>{sbo.bookingId}</Td> */}
              <Td>
                {' '}
                <strong>BID:</strong>
                {sbo.bookingId || 'N/A'} <br /> <strong>BPOint:</strong>{' '}
                {sbo?.bookingPoint?.name || 'N/A'}
              </Td>
              <Td>
                <strong>Bok D:</strong>{' '}
                {dayjs(sbo.bookingDate).format('DD-MM-YYYY')}
                <br />
                <strong>Inv D:</strong>{' '}
                {dayjs(sbo.invoiceDate).format('DD-MM-YYYY')}{' '}
              </Td>
              <Td>
                <div className='text-center'>
                  {sbo.sales_bookings?.map((detail, index) => (
                    <div
                      key={index}
                      className='text-xs border-b border-gray-300 pb-1'
                    >
                      {index + 1}. {detail.product?.productName || 'N/A'}:{' '}
                      <strong>
                        {detail.bookingQty || 'N/A'}{' '}
                        {detail.unit?.name || 'N/A'} ×{' '}
                        {detail.bookingPrice || 'N/A'} /-
                      </strong>
                    </div>
                  ))}
                </div>
              </Td>
              <Td>{`(${sbo?.dealer?.dealerCode}) ${sbo?.dealer?.tradeName} ${sbo?.dealer?.phone} ${sbo?.dealer?.zoneName}`}</Td>
              <Td>{sbo.advanceAmount || 'N/A'}</Td>
              <Td>{sbo.totalAmount}</Td>
              <Td>{sbo.discountType || 'N/A'}</Td>
              <Td>{sbo.discount || 'N/A'}</Td>
              <Td>{sbo?.saleCategory?.name}</Td>
              {/* <Td>{sbo?.bookingPoint?.name}</Td> */}
              <Td>{sbo?.employeeName || 'N/A'}</Td>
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
      <div className='mt-6 w-full hidden print:flex justify-between text-sm'>
        <div className='text-center'>
          <Signature name='Prepared By' />
        </div>
        <div className='text-center'>
          <Signature name='Approved By' />
        </div>
      </div>
    </div>
  );
};

export default PrintBooking;
