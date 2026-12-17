import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import DailyPriceHistoryService from '@/services/DailyPriceHistoryService.js';

const columns = [
  'ID',
  'Product',
  'Category',
  'Date',
  'Available Qty',
  'Current Price',
  'Old Price',
  'Time',
];

const PrintDailyPriceHistory = () => {
  // daily price history list
  const [dailypricehistories, setDailyPriceHistories] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterChildCategory, filterProduct, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new DailyPriceHistoryService().getAll(
        filterChildCategory,
        filterProduct,
        start,
        end
      );
      setDailyPriceHistories(data);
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
        <Link to='/old-price-management/daily-p-histories'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>
        Daily Price History
      </h2>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {dailypricehistories.map((dph, i) => (
            <tr key={i}>
              <Td>{dph.id}</Td>
              <Td>{dph.product?.productName}</Td>
              <Td>{dph.category?.name}</Td>
              <Td>{dph.date}</Td>
              <Td>{dph.availableQty}</Td>
              <Td>{dph.newPrice}</Td>
              <Td>{dph.price}</Td>
              <Td>{dph.time}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintDailyPriceHistory;
