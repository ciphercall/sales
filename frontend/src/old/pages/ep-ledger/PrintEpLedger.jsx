import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import EpLedgerService from '@/services/EpLedgerService.js';
import { sectorLabel } from "@/services/SectorService.js";

const columns = [
  'ID',
  'Sector',
  'Product',
  'Date',
  'Transaction Id',
  'Tr Type',
  'Qty',
  'Lock Qty',
  'Closing Balance',
  //'Sector Balance',
  'Remarks',
  'Status',
];

const PrintEpLedger = () => {
  // epLedger list
  const [epledgers, setEpLedgers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterSector,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterSector = sp.get('filterSector');
        filterChildCategory = sp.get('filterChildCategory');
        filterProduct = sp.get('filterProduct');
        filterTrType = sp.get('filterTrType');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new EpLedgerService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      // setEpLedgers(data);
      setEpLedgers(data.mergedData);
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
        <Link to='/old-egg-inventory/ep-ledgers'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>
        Egg Production Ledger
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
          {epledgers.map((epl, i) => (
            <tr key={i}>
              <Td>{epl.id}</Td>
              <Td>{sectorLabel(epl.sector)}</Td>
              <Td>{epl.product?.productName}</Td>
              <Td>{epl.date}</Td>
              <Td>{epl.transactionId}</Td>
              <Td>{epl.trType}</Td>
              <Td>{epl.qty}</Td>
              <Td>{epl.lockQty}</Td>
              <Td>{epl.closingBalance}</Td>
              {/* <Td>{epl.sectorBalance}</Td> */}
              <Td>{epl.remarks}</Td>
              <Td>{epl.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintEpLedger;
