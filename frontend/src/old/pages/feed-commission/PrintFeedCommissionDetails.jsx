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
import { commissionTypeMapping } from '@/old/util/data.js';
import FeedCommissionService from '@/services/FeedCommissionService.js';

const PrintFeedCommissionDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new FeedCommissionService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (id) {
      getOne(id);
    }
  }, [id]);

  const mappedCommissionType =
    commissionTypeMapping[details?.commissionType] || 'Unknown';

  const sorDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;

  return (
    <>
      <div className='print-black'>
        <style>
          {`
        /* Print-specific styles */
        @media print {
          body {
            color: black !important;
            background: white !important;
          }
          .print-black {
            color: black !important;
          }
          table, th, td {
            color: black !important;
            border-color: black !important;
          }
        }
      `}
        </style>
        <LetterHead />
        <div className='flex print:hidden gap-4'>
          <Button
            onClick={() => print()}
            text={'Print'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm text-white'
          />
          <Link to={`/old-feed-sales/commission-details/${id}`}>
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
            <h2 className='text-xl text-center  text-green font-bold mb-2'>
              Feed Commission Details
            </h2>
            <div className='grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1'>
              <div className=''>
                <p>Company: {details?.company?.nameEn}</p>
                <p>Dealer: {sorDetails}</p>
              </div>
            </div>
            <br />
            <div className='grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-4'>
              <div className='space-y-2'>
                <KeyValuePair
                  value={mappedCommissionType}
                  name='Commission Type'
                />
                <KeyValuePair
                  value={details?.dealerTypeId || 'N/A'}
                  name='Dealer Type'
                />
              </div>
              <div className='space-y-2'>
                <KeyValuePair
                  value={dayjs(details?.commissionDate).format('MMMM D, YYYY')}
                  name='Commission Date'
                />
                <KeyValuePair value={details?.status} name='Status' />
              </div>
              <div className='space-y-2'>
                <KeyValuePair
                  value={details?.zone?.zoneName || 'N/A'}
                  name='Zone'
                />
                <KeyValuePair value={details?.status} name='Note' />
              </div>
            </div>
          </div>

          {/* Details Section */}
          <div className='overflow-x-auto w-full'>
            <table className='table-auto w-full border-collapse border border-gray-300'>
              <thead>
                <tr className='bg-primary-500 text-white text-sm'>
                  <th className='border border-gray-300 p-2'>P Name</th>
                  <th className='border border-gray-300 p-2'>% PB</th>
                  <th className='border border-gray-300 p-2'>In PB</th>
                  <th className='border border-gray-300 p-2'>MTQty</th>
                  <th className='border border-gray-300 p-2'>MTPBAmount</th>
                  <th className='border border-gray-300 p-2'>YTQty</th>
                  <th className='border border-gray-300 p-2'>YTPBAmount</th>
                  <th className='border border-gray-300 p-2'>
                    PBTransDisAmount
                  </th>
                  <th className='border border-gray-300 p-2'>SpTQty</th>
                  <th className='border border-gray-300 p-2'>SpTPBAmount</th>
                  <th className='border border-gray-300 p-2'>
                    IncentiveCashBack
                  </th>
                  <th className='border border-gray-300 p-2'>T Amount</th>
                </tr>
              </thead>
              <tbody>
                {details?.products?.map((item, index) => (
                  <tr
                    key={index}
                    className={'bg-black text-black text-center text-sm'}
                  >
                    <td className='border border-gray-300 p-2'>
                      {item?.product?.shortName || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.generalCommissionPercentagePerBag || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.cashIncentivePerBag || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.monthlyTargetQuantity || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.monthlyTargetPerBagCashAmount || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.yearlyTargetQuantity || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.yearlyTargetPerBagCashAmount || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.perBagTransportDiscountAmount || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.specialTargetQuantity || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.specialTargetPerBagCashAmount || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.incentiveCashBack || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.currentProductAmount || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrintFeedCommissionDetails;
