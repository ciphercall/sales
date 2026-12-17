import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import StockAdjustmentService from '@/services/StockAdjustmentService.js';
import { sectorLabel } from "@/services/SectorService.js";

const columns = [
  'ID',
  'AdjId',
  'Sector',
  'Product',
  'Date',
  'InitialQty',
  'AdjQty',
  'FinalQty',
  'AdjType',
  'AdjCategory',
  'Note',
  'Status',
];

const PrintStockAdjustment = () => {
  // Stock Adjustment list
  const [stockadjustments, setStockAdjustments] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterAdjId,
        filterSector,
        filterChildCategory,
        filterProduct,
        filterAdjCategory,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterAdjId = sp.get('filterAdjId');
        filterSector = sp.get('filterSector');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        filterAdjCategory = sp.get('filterAdjCategory');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new StockAdjustmentService().getAll(
        filterAdjId,
        filterSector,
        filterChildCategory,
        filterProduct,
        filterAdjCategory,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      //setStockAdjustments(data);
      setStockAdjustments(data.mergedData);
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
        <Link to='/old-egg-inventory/stock-adj-index'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>
        Egg Stock Adjustments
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
          {stockadjustments.map((esa, i) => (
            <tr key={i}>
              <Td>{esa.id}</Td>
              <Td>{esa.adjId}</Td>
              <Td>{sectorLabel(esa.sector)}</Td>
              {/* <Td>{esa.product?.productName}</Td> */}
              <Td>{esa.product?.shortName}</Td>
              <Td>{esa.date}</Td>
              <Td>{esa.initialQty}</Td>
              <Td>{esa.adjQty}</Td>
              <Td>{esa.finalQty}</Td>
              <Td>{esa.adjType}</Td>
              <Td>{esa.adjCategory}</Td>
              <Td>{esa.note}</Td>
              <Td>{esa.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintStockAdjustment;
