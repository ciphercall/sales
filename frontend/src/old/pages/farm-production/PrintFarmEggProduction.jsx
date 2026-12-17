import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import FarmEggProductionService from '@/services/FarmEggProductionService.js';
import Signature from '@/old/components/ui/Signature.jsx';
import { sectorLabel } from "@/services/SectorService.js";

const columns = [
  'ID',
  'productionId',
  'Product',
  'Sector',
  'Date',
  'Flock',
  'Flock Total',
  'Qty',
  'Note',
  'Status',
];

const PrintFarmEggProduction = () => {
  // farm Egg Production list
  const [farmeggproductions, setFarmEggProductions] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterEggProduction,
        filterChildCategory,
        filterProduct,
        filterSector,
        filterFlock,
        filterFlockTotal,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;

      // if sp exists then take the values conditionally
      if (sp) {
        filterEggProduction = sp.get('filterEggProduction');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        filterSector = sp.get('filterSector');
        filterFlock = sp.get('filterFlock');
        filterFlockTotal = sp.get('filterFlockTotal');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new FarmEggProductionService().getAll(
        filterEggProduction,
        filterChildCategory,
        filterProduct,
        filterSector,
        filterFlock,
        filterFlockTotal,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      setFarmEggProductions(data.mergedData);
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

  const totalFlockTotal = farmeggproductions.reduce(
    (sum, item) => sum + (parseFloat(item.flockTotal) || 0),
    0
  );
  const totalQty = farmeggproductions.reduce(
    (sum, item) => sum + (parseFloat(item.qty) || 0),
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
        <Link to='/old-egg-inventory/farm-productions'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>
        Farm Egg Production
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
          {farmeggproductions.map((fep, i) => (
            <tr key={i}>
              <Td>{fep.id}</Td>
              <Td>{fep.productionId}</Td>
              <Td>{fep.product?.productName}</Td>
              <Td>{sectorLabel(fep.sector)}</Td>
              <Td>{fep.date}</Td>
              <Td>{fep.flock?.flockName}</Td>
              <Td>{fep.flockTotal}</Td>
              <Td>{fep.qty}</Td>
              <Td>{fep.note}</Td>
              <Td>{fep.status}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot className='font-semibold '>
          <tr>
            <td colSpan={6} className='text-right pr-2'>
              Total
            </td>
            <Td>{totalFlockTotal}</Td>
            <Td>{totalQty}</Td>
            <Td></Td>
            <Td></Td>
          </tr>
        </tfoot>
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

export default PrintFarmEggProduction;
