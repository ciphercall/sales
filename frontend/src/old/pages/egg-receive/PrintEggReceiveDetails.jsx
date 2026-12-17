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
import EggReceiveService from '@/services/EggReceiveService.js';

const PrintEggReceiveDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new EggReceiveService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
  }, []);

  const egrDetails = ` (${details?.eggTransfers?.trId}) ${details?.eggTransfers?.fromStore} `;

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
          <Link to={`/old-egg-inventory/egg-receive-details/${id}`}>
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
            <h2 className='text-xl font-bold mb-2'>Egg Receive Details</h2>
            <div className='grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1'>
              <div className=''>
                <p>Egg Transfer: {egrDetails}</p>
              </div>
            </div>
            <br />
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4'>
              <div className='space-y-2'>
                <KeyValuePair value={details?.recId} name='Receive Id' />
                <KeyValuePair
                  value={details?.transferFrom?.name}
                  name='Transfer From'
                />
                <KeyValuePair
                  value={dayjs(details?.date).format('MMMM D, YYYY')}
                  name='Receive Date'
                />
              </div>
              <div className='space-y-2'>
                <KeyValuePair value={details?.chalanNo} name='Chalan No' />
                <KeyValuePair value={details?.recHead} name='Receive Head' />
                <KeyValuePair
                  value={details?.recStore?.name}
                  name='Receive Store'
                />
              </div>
            </div>
          </div>
          {/* Details Section */}
          <div className='overflow-x-auto w-full'>
            <table className='table-auto w-full border-collapse border border-gray-300'>
              <thead>
                <tr className='bg-secondary-500 text-white text-sm'>
                  <th className='border border-gray-300 p-2'>Product Name</th>
                  <th className='border border-gray-300 p-2'>T Qty</th>
                  <th className='border border-gray-300 p-2'>R Qty</th>
                  <th className='border border-gray-300 p-2'>D Qty</th>
                  <th className='border border-gray-300 p-2'>Batch N</th>
                  <th className='border border-gray-300 p-2'>Note</th>
                </tr>
              </thead>
              <tbody>
                {details?.details?.map((item, index) => (
                  <tr
                    key={index}
                    className={'bg-black text-black text-center text-sm'}
                  >
                    <td className='border border-gray-300 p-2'>
                      {item?.product?.productName || 'N/A'}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.trQty}
                    </td>
                    <td className='border border-gray-300 p-2'>{item?.rQty}</td>
                    <td className='border border-gray-300 p-2'>
                      {item?.deviationQty}
                    </td>
                    <td className='border border-gray-300 p-2'>
                      {item?.batchNo}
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
                <p className='font-semibold'>UnLoad By: {details?.unLoadBy}</p>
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

export default PrintEggReceiveDetails;
