import React from 'react';
import dayjs from 'dayjs';

export const KeyValuePair = ({ name, value }) => {
  return (
    <div className='grid grid-cols-2 px-4 py-2'>
      <div className='font-bold'>{name}</div>
      <div className=''>{value}</div>
    </div>
  );
};

const DailyPriceDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className='text-left'>
      <KeyValuePair value={details?.category?.name} name={'Category'} />
      <KeyValuePair value={details?.product?.productName} name={'Product'} />
      <KeyValuePair value={details?.availableQty} name='Available Qty' />
      <KeyValuePair value={details?.oldPrice} name='Old Price' />
      <KeyValuePair value={details?.currentPrice} name='Current Price' />
      <KeyValuePair
        value={dayjs(details?.date).format('MMMM D, YYYY')}
        name='Date'
      />
      <KeyValuePair value={details?.note} name='Note' />
      <KeyValuePair value={details?.crBy} name='CrBy' />
      <KeyValuePair value={details?.appBy} name='AppBy' />
      <KeyValuePair value={details?.status} name='Status' />
    </div>
  );
};

export default DailyPriceDetails;
