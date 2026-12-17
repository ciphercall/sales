import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '@/old/components/ui/Icon.jsx';
import Card from '@/old/components/ui/Card.jsx';
import BasicArea from '@/old/pages/chart/appex-chart/BasicArea.jsx';
import Button from '@/old/components/ui/Button.jsx';

// import images
import KeyValuePair from '@/old/components/ui/KeyValuePair.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import dayjs from 'dayjs';
import Signature from '@/old/components/ui/Signature.jsx';
import SalesOrderService from '@/services/SalesOrderService.js';
import FeedSalesReturnService from '@/services/FeedSalesReturnService.js';

const PrintFeedSalesReturnDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new FeedSalesReturnService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.error('Error fetching sales return details:', err);
    } finally {
      setLoading(false); // Ensure loading state is set to false after fetching
    }
  }
  useEffect(() => {
    getOne(id);
  }, [id]);

  const srDetails = `${details?.feed?.feedId} (${details?.feed?.dealerCode}) ${details?.feed?.tradeName} ${details?.feed?.phone} ${details?.feed?.zoneName} `;

  return (
    <>
      <div>
        <LetterHead />
        <div className='flex print:hidden gap-4'>
          <Button
            onClick={() => print()}
            text={'Print'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm text-white'
          />
          <Link to={`/old-feed-sales/feed-sales-return-details/${id}`}>
            <Button
              text='Back'
              icon='heroicons:arrow-left'
              className='btn-sm bg-primary-500 text-white'
            />
          </Link>
        </div>
        <br />
        <div className='p-6 border border-gray-300 rounded-lg'>
          <div className='border-b-2 pb-4 mb-4'>
            <h2 className='text-xl text-center font-bold mb-2'>
              Feed Sales Return Details
            </h2>
            <div className='grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1'>
              <div className=''>
                <p>Feed Order: {srDetails}</p>
                <p>Return Purpose: {details?.returnPurpose}</p>
                <p>
                  Invoice Date:{' '}
                  {dayjs(details?.invoiceDate).format('MMMM D, YYYY')}
                </p>
                <p>
                  Return Date:{' '}
                  {dayjs(details?.returnDate).format('MMMM D, YYYY')}
                </p>
                <p>IsLabourBill: {details?.isLabourBill || 'false'}</p>
                <p>Note: {details?.note}</p>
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
                  <th className='border border-gray-300 p-2'>Trade Price</th>
                  <th className='border border-gray-300 p-2'>Sale Price</th>
                  <th className='border border-gray-300 p-2'>Qty</th>
                  <th className='border border-gray-300 p-2'>R Qty</th>
                  <th className='border border-gray-300 p-2'>Total Price</th>
                  <th className='border border-gray-300 p-2'>Note</th>
                </tr>
              </thead>
              <tbody>
                {details?.sales_return_details?.map((item, index) => (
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
                      {item?.tradePrice}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.salePrice}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {/* {item?.qty} */}
                      {`${item.bagQty} Bag (${item.qty} Kg)`}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {/* {item?.rQty} */}
                      {`${item.rBagQty} Bag (${item.rQty} Kg)`}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {/* {item?.salePrice * item?.rQty} */}
                      {item?.salePrice * item?.rBagQty}
                    </td>
                    <td className='border border-gray-300 p-2'>{item?.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className='md:flex px-6 py-6 items-center justify-end'>
            <div className='mt-4 text-right'>
              <div className='flex justify-between'>
                <p className='font-semibold'>
                  Discount(Rec): {details?.discount}
                </p>
              </div>
              <div className='flex justify-between'>
                <p className='font-semibold'>
                  Total Return Amount: {details?.totalReturnAmount}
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

          <div className='grid grid-cols-3 gap-6'>
            <div>
              <Signature name='Prepared By' />
            </div>
            <div>
              <Signature name='Authorized By' />
            </div>
            <div>
              <Signature name='Managing Director' />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintFeedSalesReturnDetails;
