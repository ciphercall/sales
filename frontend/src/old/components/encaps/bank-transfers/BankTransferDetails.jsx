import React from 'react';
import dayjs from 'dayjs';

// KeyValuePair component for individual fields with colored labels and values
const KeyValuePair = ({ name, value }) => {
  return (
    <div className='flex justify-between py-2'>
      <div className='font-semibold text-gray-600 dark:text-gray-300'>
        {name}
      </div>
      <div className='text-gray-900 dark:text-gray-100'>{value}</div>
    </div>
  );
};

// StatusBadge component to handle the color of status based on its value
const StatusBadge = ({ status }) => {
  const statusColors = {
    approved: 'bg-green-500 text-white',
    pending: 'bg-orange-500 text-white',
    declined: 'bg-red-500 text-white',
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-sm font-semibold ${statusColors[status]}`}
    >
      {status}
    </span>
  );
};

// Main FarmEggProductionDetails component
const BankTransferDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className='bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-3xl mx-auto'>
      <h2 className='text-2xl font-bold text-gray-800 dark:text-white mb-4 text-center'>
        Bank Transfer Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className='flex gap-6'>
        {/* Left Column */}
        <div className='w-1/2'>
          <KeyValuePair value={details?.btrId} name={'Bank Transfer Id:'} />
          {/* <KeyValuePair value={details?.company?.nameEn} name={'Company:'} /> */}
          <KeyValuePair value={details?.bankFrom?.bankName} name='Bank From:' />
          {/* <KeyValuePair value={details?.accountLedgerName?.name} name='Head:' /> */}
          <KeyValuePair value={details?.trPurpose} name='Transfer Purpose:' />
          <KeyValuePair value={details?.chequeNo || 'N/A'} name='Cheque No:' />
          <KeyValuePair
            value={details?.transactionId || 'N/A'}
            name='Transaction Id:'
          />
          <KeyValuePair value={details?.note} name='Note:' />
          <KeyValuePair value={details?.entryBy} name='Entry By:' />
        </div>

        {/* Middle Divider with blue border */}
        <div className='border-l-2 border-blue-500'></div>

        {/* Right Column */}
        <div className='w-1/2'>
          <KeyValuePair
            value={dayjs(details?.transactionDate).format('MMMM D, YYYY')}
            name='Transfer Date:'
          />
          {/* <KeyValuePair value={details?.sector?.name} name={'Sector:'} /> */}
          <KeyValuePair value={details?.bankTo?.bankName} name='Bank To:' />
          <KeyValuePair value={details?.modeOfTransfer} name='Transfer Mode:' />
          <KeyValuePair
            value={details?.chequeDate || 'N/A'}
            name='Cheque Date:'
          />
          <KeyValuePair value={details?.transferType} name='Transfer Type:' />
          <KeyValuePair value={details?.amount} name='Amount:' />
          <KeyValuePair value={details?.appBy} name='Approved By:' />
        </div>
      </div>

      {/* Status at the bottom */}
      <div className='text-center mt-4'>
        <span>Status :</span> <StatusBadge status={details?.status} />
      </div>
    </div>
  );
};

export default BankTransferDetails;
