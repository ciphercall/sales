import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';
// Services

import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import BankTransferInfoService from '@/services/BankTransferInfoService.js';
import { sectorLabel } from "@/services/SectorService.js";

const columns = [
  'ID',
  'BTR ID',
  'Transfer Date',
  // 'Company',
  // 'Sector',
  // 'Head',
  'Bank From',
  'Bank To',
  'Transfer Type',
  'Transfer Purpose',
  'Transfer Mode',
  'Transaction ID',
  'Check No',
  'Check Date',
  'Amount',
  // 'Particular',
  'Note',
  'Status',
];

const PrintBankTransfer = () => {
  // bank transfer list
  const [banktransfers, setBankTransfers] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterBtInfoId, filterTransferMode, filterStatus, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterBtInfoId = sp.get('filterBtInfoId');
        filterTransferMode = sp.get('filterTransferMode');
        filterStatus = sp.get('filterStatus');
        start = sp.get('start');
        end = sp.get('end');
      }
      const data = await new BankTransferInfoService().getAll(
        filterBtInfoId,
        filterTransferMode,
        filterStatus,
        start,
        end
      );
      setBankTransfers(data);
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
        <Link to='/old-accounts/bt-infos'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <h2 className='text-xl font-bold text-center mb-2'>Bank Transfer</h2>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {banktransfers.map((bti, i) => (
            <tr key={i}>
              <Td>{bti.id}</Td>
              <Td>{bti.btrId}</Td>
              <Td>{bti.transactionDate}</Td>
              {/* <Td>{bti.company?.nameEn}</Td>
              <Td>{sectorLabel(bti.sector)}</Td>
              <Td>{bti.accountLedgerName?.name}</Td> */}
              <Td>{bti.bankFrom?.bankName}</Td>
              <Td>{bti.bankTo?.bankName}</Td>
              <Td>{bti.transferType}</Td>
              <Td>{bti.trPurpose}</Td>
              <Td>{bti.modeOfTransfer}</Td>
              <Td>{bti.transactionId || 'N/A'}</Td>
              <Td>{bti.chequeNo || 'N/A'}</Td>
              <Td>{bti.chequeDate || 'N/A'}</Td>
              <Td>{bti.amount}</Td>
              {/* <Td>{bti.particular}</Td> */}
              <Td>{bti.note}</Td>
              <Td>{bti.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintBankTransfer;
