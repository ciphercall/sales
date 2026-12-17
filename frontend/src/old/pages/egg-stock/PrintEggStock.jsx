import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';
import dayjs from 'dayjs';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import EggStockService from '@/services/EggStockService.js';

const columns = [
  'ID',
  'Sector',
  'Product',
  'Stock Date',
  'Opening Stock',
  'Closing Stock',
  'Lock Qty',
];

const PrintEggStock = () => {
  // Egg Stock list
  const [eggstocks, setEggStocks] = useState([]);
  const [lastClosingBalances, setLastClosingBalances] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterSector, filterChildCategory, filterProduct, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSector = sp.get('filterSector');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new EggStockService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        start,
        end
      );
      setEggStocks(data);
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

  const calculateLastClosingBalances = (data) => {
    const grouped = {};

    data.forEach((row) => {
      const sector = row.sectorName;
      const product = row.productName;
      const trDate = dayjs(row.trDate);

      if (!grouped[sector]) {
        grouped[sector] = {};
      }

      if (
        !grouped[sector][product] ||
        trDate.isAfter(dayjs(grouped[sector][product].trDate))
      ) {
        grouped[sector][product] = row;
      }
    });

    return Object.entries(grouped).flatMap(([sector, products]) =>
      Object.entries(products).map(([product, row]) => ({
        sector,
        product,
        lastClosingBalance: row.closingBalance,
      }))
    );
  };
  useEffect(() => {
    const latestClosingBalances = calculateLastClosingBalances(eggstocks);
    setLastClosingBalances(latestClosingBalances);
  }, [eggstocks]);

  // Total Latest closingBalance
  const totalClosingBalance = lastClosingBalances.reduce(
    (sum, item) => sum + (parseFloat(item.lastClosingBalance) || 0),
    0
  );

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
        <Link to='/old-egg-inventory/egg-stocks'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>Egg Stock Details</h2>

      {/* Total Stock Section */}
      <div className='mt-4'>
        <h3 className='font-bold text-lg mb-2'>
          Total Stock (Latest Closing Balance)
        </h3>
        <table className='mt-4 min-w-full border border-slate-600 table-fixed border-collapse'>
          <thead>
            <tr>
              <th className='border border-slate-300 p-2'>Sector</th>
              <th className='border border-slate-300 p-2'>Product</th>
              <th className='border border-slate-300 p-2'>Closing Balance</th>
            </tr>
          </thead>
          <tbody>
            {lastClosingBalances.map((stock, i) => (
              <tr key={i}>
                <td className='border border-slate-300 p-2 text-center'>
                  {stock.sector}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {stock.product}
                </td>
                <td className='border border-slate-300 p-2 font-bold text-center'>
                  {stock.lastClosingBalance}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td
                colSpan='2'
                className='border border-slate-300 p-2 font-bold text-right'
              ></td>
              <td className='border border-slate-300 p-2 font-bold text-center text-green-600'>
                Total Closing Balance: {totalClosingBalance.toFixed(2)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Egg Stocks Table */}
      <div className='mt-8'>
        <h3 className='font-bold text-lg mb-2'>Egg Stocks</h3>
        <table className='mt-4 min-w-full border border-slate-600 table-fixed border-collapse'>
          <thead>
            <tr>
              {columns.map((column, i) => (
                <th key={i} className='border border-slate-300 p-2'>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {eggstocks.map((egs, i) => (
              <tr key={i}>
                <td className='border border-slate-300 p-2 text-center'>
                  {egs.id}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {egs.sectorName}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {egs.productName}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {dayjs(egs.trDate).format('MMMM D, YYYY')}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {egs.openingBalance}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {egs.closingBalance}
                </td>
                <td className='border border-slate-300 p-2 text-center'>
                  {egs.lockQty}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {eggstocks.map((egs, i) => (
            <tr key={i}>
              <Td>{egs.id}</Td>
              <Td>{egs.sectorName}</Td>
              <Td>{egs.productName}</Td>
              <Td>{egs.trDate}</Td>
              <Td>{egs.openingBalance}</Td>
              <Td>{egs.closingBalance}</Td>
              <Td>{egs.lockQty}</Td>
            </tr>
          ))}
        </tbody>
      </table> */}
    </div>
  );
};

export default PrintEggStock;
