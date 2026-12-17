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
import EggTransferService from '@/services/EggTransferService.js';

const PrintEggTransferDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [details, setDetails] = useState(null);

  async function getOne(id) {
    try {
      const data = await new EggTransferService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
  }, []);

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
          <Link to={`/old-egg-inventory/egg-transfer-details/${id}`}>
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
            <h2 className='text-xl font-bold mb-2'>Egg Transfer Details</h2>
            <br />
            <div className='grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 '>
              <div className='space-y-2'>
                <KeyValuePair value={details?.trId} name='Transfer Id' />
                <KeyValuePair value={details?.trType} name='Transfer Type' />
                <KeyValuePair
                  value={details?.transportType}
                  name='Transport Type'
                />
                <KeyValuePair value={details?.vehicleNo} name='Vehicle No' />
              </div>
              <div className='space-y-2'>
                <KeyValuePair
                  value={details?.transferHead}
                  name='Transfer Head'
                />
                <KeyValuePair
                  value={details?.fromStore?.name}
                  name='Transfer From'
                />

                <KeyValuePair value={details?.driverName} name='Driver Name' />
                <KeyValuePair value={details?.note} name='Note' />
              </div>
              <div className='space-y-2'>
                <KeyValuePair
                  value={dayjs(details?.date).format('MMMM D, YYYY')}
                  name='Transfer Date'
                />
                <KeyValuePair
                  value={details?.tStore?.name}
                  name='Transfer To'
                />
                <KeyValuePair value={details?.mobile} name='Phone No' />
                <KeyValuePair value={details?.status} name='Status' />
              </div>
            </div>
          </div>
          {/* Details Section */}
          <div className='overflow-x-auto w-full'>
            <table className='table-auto w-full border-collapse border border-gray-300'>
              <thead>
                <tr className='bg-secondary-500 text-white text-sm'>
                  <th className='border border-gray-300 p-2'>Product Name</th>
                  <th className='border border-gray-300 p-2'>Qty</th>
                  <th className='border border-gray-300 p-2'>Transfer For</th>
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
                    <td className='border border-gray-300 p-2'>{item?.qty}</td>

                    <td className='border border-gray-300 p-2'>
                      {item?.transferFor}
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
                <p className='font-semibold'>Load By: {details?.loadBy}</p>
              </div>
              <div className='flex justify-between'>
                <p className='font-semibold'>Created By: {details?.crBy}</p>
              </div>
              <div className='flex justify-between'>
                <p className='font-semibold'>Approved By: {details?.appBy}</p>
              </div>
              {/* <div className='flex justify-between'>
                <p className='font-semibold'>Status: {details?.status}</p>
              </div> */}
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

export default PrintEggTransferDetails;
