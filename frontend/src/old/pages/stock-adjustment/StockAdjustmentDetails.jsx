import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import Loading from '@/old/components/Loading.jsx';
import dayjs from 'dayjs';
import StockAdjustmentService from '@/services/StockAdjustmentService.js';
import Logo from '@/assets/images/logo/logo.svg';

const StockAdjustmentDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(false);
  const [details, setDetails] = useState(null);
  const [companyData, setCompanyData] = useState(null);

  const fetchData = async (id) => {
    setLoading(true);
    try {
      const data = await new StockAdjustmentService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData(id);
  }, [id]);

  if (loading) return <Loading />;

  const print = () => {
    window.print();
  };

  return (
    <>
      <div className='flex justify-start'>
        <Link to='/old-egg-inventory/stock-adj-index'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <br></br>
      <div className='max-w-4xl mx-auto p-6 border border-gray-300 rounded-lg '>
        <div className='text-center mb-6'>
          <img
            src={companyData?.image ? companyData?.image : Logo}
            alt='company logo'
            className='mx-auto w-10 h-auto mb-4'
          />
          <h2 className='text-xl font-bold'>Demo Egg</h2>
          <p>Head Office: Moghbazar, Dhaka, Bangladesh</p>
          <p>Mobile: +880 1705463350</p>
          <p>Email: support@demo.local</p>
          <p>Website: https://sales.ciphercall.dev</p>
        </div>

        {details && (
          <div className='flex justify-between items-center mb-6'>
            {/* <h4 className='text-lg font-semibold'>Stock Adjustment</h4> */}
            <h4 className='text-lg font-semibold'>
              Sector:
              {details[0]?.sector?.name || 'N/A'}
            </h4>

            <h4 className='text-lg font-semibold'>
              Date:
              {dayjs(details[0]?.date).format('DD/MM/YYYY') || 'N/A'}
            </h4>
            <div>
              <p className='text-sm'>
                <strong>AdjId:</strong> {details[0]?.adjId || 'N/A'}
              </p>
              <p className='text-sm'>
                <strong>Adj Type:</strong> {details[0]?.adjType || 'N/A'}
              </p>
              <p className='text-sm'>
                <strong>Adj Category:</strong>{' '}
                {details[0]?.adjCategory || 'N/A'}
              </p>
            </div>
          </div>
        )}

        <table className='w-full border-collapse border border-secondary-400 mb-6'>
          <thead>
            <tr>
              <th className='border border-gray-400 p-2 text-center'>
                Product
              </th>
              <th className='border border-gray-400 p-2 text-center'>
                Initial Qty
              </th>
              <th className='border border-gray-400 p-2 text-center'>
                Adj Qty
              </th>
              <th className='border border-gray-400 p-2 text-center'>
                Final Qty
              </th>
              <th className='border border-gray-400 p-2 text-center'>
                Remarks
              </th>
            </tr>
          </thead>
          <tbody>
            {details &&
              details.map((item) => (
                <tr key={item.id}>
                  <td className='border border-gray-400 p-2 text-center'>
                    {/* {item.product.productName} */}
                    {item.product.shortName}
                  </td>
                  <td className='border border-gray-400 p-2 text-center'>
                    {item.initialQty}
                  </td>
                  <td className='border border-gray-400 p-2 text-center'>
                    {item.adjQty}
                  </td>
                  <td className='border border-gray-400 p-2 text-center'>
                    {item.finalQty}
                  </td>
                  <td className='border border-gray-400 p-2 text-center'>
                    {item.note}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        {/* Remarks */}
        {/* <div className='mb-6'>
        <h6 className='font-semibold'>Remarks:</h6>
        <p>{details[0]?.note || 'N/A'}</p>
      </div> */}

        {/* Footer */}
        <div className='flex justify-between items-center'>
          <div>
            <h6 className='font-semibold'>Signature</h6>
            <div className='border-t-2 border-black w-40 mt-4'></div>
          </div>

          {/* <Button
          text='Print Stock Adjustment'
          onClick={print}
          className='bg-primary-500 text-white'
        /> */}

          {/* <Link to={`/_print/old-egg-inventory/stock-adj-d-print/${details?.id}`}> */}
          <Link to={`/_print/old-egg-inventory/stock-adj-d-print/${details?.[0]?.adjId}`}>
            <Button
              text={'Print Stock Adjustment Details'}
              icon={'heroicons:printer'}
              className='bg-success-600 btn-sm'
              textColor='text-black'
            />
          </Link>
        </div>
      </div>
    </>
  );
};

export default StockAdjustmentDetails;
