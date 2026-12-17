import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '@/old/components/ui/Icon.jsx';
import Card from '@/old/components/ui/Card.jsx';
import BasicArea from '@/old/pages/chart/appex-chart/BasicArea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import dayjs from 'dayjs';
// import images
import ProfileImage from '@/assets/images/users/user-1.jpg';
//import KeyValuePair from '@/old/components/ui/KeyValuePair.jsx';
import Loading from '@/old/components/Loading.jsx';
import EmployeeService from '@/services/EmployeeService.js';
import FeedBookingService from '@/services/FeedBookingService.js';

const FeedBookingDetails = () => {
  const params = useParams();
  const { id } = params;

  const KeyValuePair = ({ name, value }) => (
    <div className='flex justify-between'>
      <span className='font-medium w-1/2'>{name}:</span>
      <span className='w-1/2 text-left'>{value}</span>
      {/* Align the value to the right */}
    </div>
  );

  const [employeeName, setEmployeeName] = useState('N/A');
  const [loading, setLoading] = useState(false);

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new FeedBookingService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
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
        const bookingPersonName = employeeMap[details?.bookingPerson] || 'N/A';
        setEmployeeName(bookingPersonName);
      } catch (error) {
        console.error('Failed to fetch employee data:', error);
      }
    };

    if (details?.bookingPerson) {
      fetchEmployeeName();
    }
  }, [details?.bookingPerson]);

  useEffect(() => {
    getOne(id);
  }, []);

  if (loading) return <Loading />;
  //const fboDetails = `(${details?.dealer?.dealerCode}) ${details?.dealer?.tradeName}-${details?.dealer?.contactPerson}${details?.dealer?.phone}${details?.dealer?.zoneName}   `;
  const fboDetails = ` (${details?.dealer?.dealerCode}) ${details?.dealer?.tradeName}-${details?.dealer?.zoneName} `;
  return (
    <>
      <div className='flex justify-end my-2 gap-4'>
        <Link to={`/_print/old-feed-sales/feed-booking-details-print/${details?.id}`}>
          <Button
            text={'Print Feed Booking Invoice'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
        <Link to='/old-feed-sales/feed-bookings'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <br />
      <div className='p-6 border border-gray-300 rounded-lg'>
        <div className='border-b-2 pb-4 mb-4'>
          <h2 className='text-xl text-center  text-green font-bold mb-2'>
            Feed Booking Invoice
          </h2>
          <div className='grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1'>
            <div className=''>
              <p>Booking Point: {details?.bookingPoint?.name}</p>
              <p>Sale Person: {employeeName}</p>
              <p>Dealer: {fboDetails}</p>
              <p>SaleCategory: {details?.saleCategory?.name}</p>
            </div>
          </div>
          <br />
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4'>
            <div className='space-y-2'>
              {/* <KeyValuePair
                value={details?.commission?.commissionNo}
                name='Commission'
              /> */}
              <KeyValuePair
                value={dayjs(details?.bookingDate).format('MMMM D, YYYY')}
                name='Booking Date'
              />

              <KeyValuePair
                value={
                  details?.isBookingMoney ? 'BookingMoney' : 'Not BookingMoney'
                }
                name='Is BookingMoney'
              />
            </div>

            <div className='space-y-2'>
              <KeyValuePair value={details?.bookingType} name='Booking Type' />

              <KeyValuePair
                value={dayjs(details?.invoiceDate).format('MMMM D, YYYY')}
                name='Invoice Date'
              />
              <KeyValuePair value={details?.note} name='Note' />
            </div>
          </div>
        </div>

        {/* Details Section */}
        <div className='overflow-x-auto w-full'>
          <table className='table-auto w-full border-collapse border border-gray-300'>
            <thead>
              <tr className='bg-secondary-500 text-white text-sm'>
                <th className='border border-gray-300 p-2'>Product Name</th>
                <th className='border border-gray-300 p-2'>Unit Name</th>
                <th className='border border-gray-300 p-2'>Booking Price</th>
                <th className='border border-gray-300 p-2'>Booking Qty</th>
                <th className='border border-gray-300 p-2'>Total Price</th>
                <th className='border border-gray-300 p-2'>Note Details</th>
              </tr>
            </thead>
            <tbody>
              {details?.feed_bookings?.map((item, index) => (
                <tr
                  key={index}
                  className={'bg-black text-black text-center text-sm'}
                >
                  <td className='border border-gray-300 p-2'>
                    {item?.product?.productName || 'N/A'}
                  </td>
                  <td className='border border-gray-300 p-2'>
                    {item?.unit?.name || 'N/A'}
                  </td>
                  <td className='border border-gray-300 p-2'>
                    {item?.bookingPrice}
                  </td>
                  <td className='border border-gray-300 p-2'>
                    {/* {item?.bookingQty} */}
                    {`${item.bagQty} Bag (${item.bookingQty} Kg)`}
                  </td>
                  <td className='border border-gray-300 p-2'>
                    {/* {item?.bookingPrice * item?.bookingQty} */}
                    {item?.bookingPrice * item?.bagQty}
                  </td>
                  <td className='border border-gray-300 p-2'>
                    {item?.noteDetails || 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className='md:flex px-6 py-6 items-center justify-end'>
          <div className='mt-4 text-right'>
            <div className='flex justify-between'>
              <p className='font-semibold'>
                Discount Type: {details?.discountType}
              </p>
            </div>
            <div className='flex justify-between'>
              <p className='font-semibold'>Discount: {details?.discount}</p>
            </div>
            <div className='flex justify-between'>
              <p className='font-semibold'>
                Advance Amount: {details?.advanceAmount || 0}
              </p>
            </div>
            <div className='flex justify-between'>
              <p className='font-semibold'>
                Total Amount: {details?.totalAmount}
              </p>
            </div>
            <div className='flex justify-between'>
              <p className='font-semibold'>Created By: {details?.crBy}</p>
            </div>
            <div className='flex justify-between'>
              <p className='font-semibold'>Approved By: {details?.appBy}</p>
            </div>
            <div className='flex justify-between'>
              <p className='font-semibold'>Status: {details?.status}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default FeedBookingDetails;
