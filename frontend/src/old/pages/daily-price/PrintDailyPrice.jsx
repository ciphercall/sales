import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import DailyPriceService from '@/services/DailyPriceService.js';
import Signature from '@/old/components/ui/Signature.jsx';

const columns = [
  'ID',
  'Product',
  'Category',
  'Date',
  'Available Qty',
  'Old Price',
  'Current Price',
  'Note',
  'Status',
];

const PrintDailyPrice = () => {
  // daily price list
  const [dailyprices, setDailyPrices] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;

      // if sp exists then take the values conditionally
      if (sp) {
        filterCategory = sp.get('filterCategory');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new DailyPriceService().getAll(
        filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      //setDailyPrices(data);
      setDailyPrices(data.mergedData);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />

      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm text-white'
        />
        <Link to='/old-price-management/daily-prices'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>Daily Price List</h2>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {dailyprices.map((dpr, i) => (
            <tr key={i}>
              <Td>{dpr.id}</Td>
              <Td>{dpr.product?.productName}</Td>
              <Td>{dpr.category?.name}</Td>
              <Td>{dpr.date}</Td>
              <Td>{dpr.availableQty}</Td>
              <Td>{dpr.oldPrice}</Td>
              <Td>{dpr.currentPrice}</Td>
              <Td>{dpr.note}</Td>
              <Td>{dpr.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
      {/* Signature Section */}
      <div className='mt-6 w-full hidden print:flex justify-between text-sm'>
        <div className='text-center'>
          <Signature name='Prepared By' />
        </div>
        <div className='text-center'>
          <Signature name='Approved By' />
        </div>
      </div>
    </div>
  );
};

export default PrintDailyPrice;
