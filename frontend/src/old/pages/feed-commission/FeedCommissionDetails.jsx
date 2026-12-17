import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '@/old/components/ui/Icon.jsx';
import Card from '@/old/components/ui/Card.jsx';
import BasicArea from '@/old/pages/chart/appex-chart/BasicArea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import dayjs from 'dayjs';
//import KeyValuePair from '@/old/components/ui/KeyValuePair.jsx';
import Loading from '@/old/components/Loading.jsx';
import FeedCommissionService from '@/services/FeedCommissionService.js';
import { commissionTypeMapping } from '@/old/util/data.js';

const FeedCommissionDetails = () => {
  const params = useParams();
  const { id } = params;

  const KeyValuePair = ({ name, value }) => (
    <div className='flex justify-between'>
      <span className='font-medium w-1/2'>{name}:</span>
      <span className='w-1/2 text-left'>{value}</span>
      {/* Align the value to the right */}
    </div>
  );

  const [loading, setLoading] = useState(false);

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    setLoading(true);
    try {
      const data = await new FeedCommissionService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setLoading(false);
  }

  useEffect(() => {
    getOne(id);
  }, []);

  if (loading) return <Loading />;
  const mappedCommissionType =
    commissionTypeMapping[details?.commissionType] || 'Unknown';

  const sorDetails = `${details?.dealer?.tradeName} (${details?.dealer?.dealerCode}) `;
  return (
    <>
      <div className='flex justify-end my-2 gap-4'>
        <Link to={`/_print/old-feed-sales/commission-d-print/${details?.id}`}>
          <Button
            text={'Print Feed Commission Details'}
            icon={'heroicons:printer'}
            className='bg-success-600 btn-sm'
            textColor='text-black'
          />
        </Link>
        <Link to='/old-feed-sales/feed-commission-index'>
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
                <th className='border border-gray-300 p-2'>Product Name</th>
                <th className='border border-gray-300 p-2'>% PerBag</th>
                <th className='border border-gray-300 p-2'>Incentive PB</th>
                <th className='border border-gray-300 p-2'>MTargetQty</th>
                <th className='border border-gray-300 p-2'>MTargetPBAmount</th>
                <th className='border border-gray-300 p-2'>YTargetQty</th>
                <th className='border border-gray-300 p-2'>YTargetPBAmount</th>
                <th className='border border-gray-300 p-2'>PBTransDisAmount</th>
                <th className='border border-gray-300 p-2'>SpecialTargetQty</th>
                <th className='border border-gray-300 p-2'>SpTargetPBAmount</th>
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
    </>
  );
};

export default FeedCommissionDetails;
