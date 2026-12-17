import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';
// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import dayjs from 'dayjs';
import SalesReturnService from '@/services/SalesReturnService.js';
import Signature from '@/old/components/ui/Signature.jsx';

const columns = [
  'ID',
  'SR Id',
  'Return Date',
  'Invoice Date',
  'Sales Order',
  'Dealer',
  'Return Purpose',
  'TR Amount',
  'Discount(Rec)',
  'Note',
  'Status',
];

const PrintSalesReturn = () => {
  // SalesReturn list
  const [salesreturns, setSalesReturns] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;

      // if sp exists then take the values conditionally
      if (sp) {
        saleReturnId = sp.get('saleReturnId');
        filterSaleOrder = sp.get('filterSaleOrder');
        filterDealer = sp.get('filterDealer');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new SalesReturnService().getAll(
        saleReturnId,
        filterSaleOrder,
        filterDealer,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      //setSalesReturns(data);
      setSalesReturns(data.mergedData);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch sales return data');
    } finally {
      setLoading(false);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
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
        <Link to='/old-egg-sales/sales-returns'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>Egg Sales Return</h2>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {salesreturns.map((sr, i) => (
            <tr key={i}>
              <Td>{sr.id}</Td>
              <Td>{sr.saleReturnId}</Td>
              <Td>{dayjs(sr.returnDate).format('MMM D, YYYY')}</Td>
              <Td>{dayjs(sr.invoiceDate).format('MMM D, YYYY')}</Td>
              <Td>{`(${sr?.sale?.saleId}) (${sr?.sale?.dealerCode}) ${sr?.sale?.tradeName} ${sr?.sale?.phone} ${sr?.sale?.zoneName}`}</Td>
              <Td>{`(${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}`}</Td>
              <Td>{sr.returnPurpose}</Td>
              <Td>{sr.totalReturnAmount}</Td>
              <Td>{sr.discount}</Td>
              <Td>{sr.note}</Td>
              <Td>{sr.status}</Td>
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

export default PrintSalesReturn;
