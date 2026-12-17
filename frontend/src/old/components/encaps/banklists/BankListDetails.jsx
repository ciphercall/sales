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
    active: 'bg-green-500 text-white',
    inactive: 'bg-red-500 text-white',
  };

  return (
    <span
      className={`px-3 py-1 rounded-full text-sm font-semibold ${statusColors[status]}`}
    >
      {status}
    </span>
  );
};

const BankListDetails = ({ details }) => {
  if (!details) {
    return <div>Loading...</div>;
  }

  return (
    <div className='bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 max-w-3xl mx-auto'>
      <h2 className='text-2xl font-bold text-gray-800 dark:text-white mb-4 text-center'>
        Bank List Details
      </h2>

      {/* Flexbox layout for two columns */}
      <div className='flex gap-6'>
        {/* Left Column */}
        <div className='w-1/2'>
          <KeyValuePair value={details?.company?.nameEn} name={'Company'} />
          <KeyValuePair
            value={details?.shortName || 'N/A'}
            name='Bank Short Name'
          />
          <KeyValuePair
            value={details?.openingBalance}
            name='Opening Balance'
          />
          <KeyValuePair
            value={details?.bankBranch || 'Null'}
            name='Bank Branch'
          />

          <KeyValuePair
            value={details?.routingNo || 'Null'}
            name='Routing No'
          />
          <KeyValuePair
            value={details?.isCash ? 'Cash' : 'Not cash'}
            name='Is Cash'
          />
          <KeyValuePair
            value={details?.bankAddress || 'Null'}
            name='Bank Address'
          />
        </div>

        {/* Middle Divider with blue border */}
        <div className='border-l-2 border-blue-500'></div>

        {/* Right Column */}
        <div className='w-1/2'>
          <KeyValuePair value={details?.bankName} name='Bank Name' />
          <KeyValuePair value={details?.accountNo} name='Account No' />
          <KeyValuePair value={details?.bankaAccountType} name='Account Type' />
          <KeyValuePair value={details?.accountHolder} name='Account Holder' />
          <KeyValuePair
            value={
              details?.isMobileBanking ? 'MobileBanking' : 'Not MobileBanking'
            }
            name='Is MobileBanking'
          />

          <KeyValuePair value={details?.contactNo} name='Contact No' />
          <KeyValuePair value={details?.note} name='Note' />

          {/* <KeyValuePair value={details?.crBy} name='Created By' /> */}
        </div>
      </div>

      {/* Status at the bottom */}
      <div className='text-center mt-4'>
        <span>Status :</span> <StatusBadge status={details?.status} />
      </div>
    </div>
  );
};

export default BankListDetails;
