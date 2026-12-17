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
import StockAdjustmentService from '@/services/StockAdjustmentService.js';
import Logo from '@/assets/images/logo/logo.svg';
import { sectorLabel } from "@/services/SectorService.js";

const PrintAdjustmentDetails = () => {
  const params = useParams();
  const { id } = params;

  function print() {
    window.print();
  }
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);
  const [companyData, setCompanyData] = useState(null);

  async function getOne(id) {
    try {
      const data = await new StockAdjustmentService().getOne(id);

      setDetails(data);
    } catch (err) {
      console.error('Error fetching Stock Adjustments Details:', err);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    getOne(id);
  }, [id]);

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
          <Link to={`/old-egg-inventory/stock-adj-details/${id}`}>
            <Button
              text='Back'
              icon='heroicons:arrow-left'
              className='btn-sm bg-primary-500 text-white'
            />
          </Link>
        </div>
        <br />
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
                {sectorLabel(details[0]?.sector, 'N/A')}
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

          <div className='flex justify-around'>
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

export default PrintAdjustmentDetails;
