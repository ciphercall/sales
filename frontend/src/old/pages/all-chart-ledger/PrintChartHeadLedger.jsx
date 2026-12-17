import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';
// Services
import CompanyLedgerService from '@/services/CompanyLedgerService.js';

import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import Signature from '@/old/components/ui/Signature.jsx';
import dayjs from 'dayjs';
import DealerLedgerService from '@/services/DealerLedgerService.js';

const PrintChartHeadLedger = () => {
  // Company ledger list
  const [searchParams] = useSearchParams();
  const [trackList, setTrackList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const chartOfHeadId = searchParams.get('selectedHeadId');
        const fromDate = searchParams.get('fromDate');
        const toDate = searchParams.get('toDate');

        const payload = {
          chartOfHeadId: chartOfHeadId || null,
          fromDate: fromDate,
          toDate: toDate,
        };

        const data = await new DealerLedgerService().chartOfHeadLedgerReport(
          payload
        );

        setLedgerData({
          previousBalance: data?.previousBalance || 0,
          reportData: data?.reportData || [],
        });
      } catch (err) {
        console.log('Error fetching data:', err);
      }
      setLoading(false);
    };

    fetchData();
  }, [searchParams]);

  return (
    // <div>
    <div className='print-black'>
      {/* Inline CSS for Print-Specific Styles */}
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
        <Link to='/old-accounts/all-chart-ledgers'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>
      <br />
      <h5 className='print-black text-center'> ChartOfHead Ledger</h5>
      <br />
      <div>
        {ledgerData?.reportData?.length > 0 ? (
          <table className='table-auto w-full border-collapse border border-gray-300'>
            <thead>
              <tr className=''>
                <th className='border border-gray-300 p-2'>SN</th>
                <th className='border border-gray-300 p-2'>ID</th>
                <th className='border border-gray-300 p-2'>Company</th>
                <th className='border border-gray-300 p-2'>D/B Name</th>
                <th className='border border-gray-300 p-2'>Voucher No</th>
                <th className='border border-gray-300 p-2'>Voucher Type</th>
                <th className='border border-gray-300 p-2'>Voucher Date</th>
                <th className='border border-gray-300 p-2'>Debit</th>
                <th className='border border-gray-300 p-2'>Credit</th>
                <th className='border border-gray-300 p-2'>Balance</th>
                <th className='border border-gray-300 p-2'>Note</th>
                {/* <th className='border border-gray-300 p-2'>Status</th> */}
              </tr>
            </thead>
            <tbody>
              {(() => {
                let runningBalance = Number(ledgerData.previousBalance);
                let totalDebit = 0;
                let totalCredit = 0;

                const isDarkMode =
                  document.documentElement.classList.contains('dark');

                const rows = [];

                // Add BF row at the top
                rows.push(
                  <tr
                    key='bf-initial'
                    className={`font-bold text-black${
                      isDarkMode
                        ? 'bg-gray-700 text-black'
                        : 'bg-blue-100 text-black'
                    }`}
                  >
                    <td
                      className='border border-gray-300 p-2 text-center'
                      colSpan='7'
                    >
                      BF
                    </td>
                    <td className='border border-gray-300 p-2 text-center'>
                      0
                    </td>
                    <td className='border border-gray-300 p-2 text-center'>
                      0
                    </td>
                    <td className='border border-gray-300 p-2 text-center text-blue-600'>
                      {runningBalance.toLocaleString()}
                    </td>
                    <td colSpan='2' className='border border-gray-300 p-2'></td>
                  </tr>
                );

                // Process each transaction row
                ledgerData.reportData.forEach((item, index) => {
                  const debit = Number(item.debit) || 0;
                  const credit = Number(item.credit) || 0;

                  // Update running balance
                  runningBalance += debit - credit;

                  // Accumulate totals
                  totalDebit += debit;
                  totalCredit += credit;

                  rows.push(
                    <tr key={item.id}>
                      <td className='border border-gray-300 p-2 text-center'>
                        {index + 1}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.chartOfHeadId}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.companyname}
                      </td>
                      {/* <td className='border border-gray-300 p-2'>
                        {item.name}
                      </td> */}
                      <td className='border border-gray-300 p-2 text-center'>
                        <span className='text-md text-center font-bold'>
                          {item.name}
                        </span>{' '}
                        <br />
                        {item.salesOrderDetails &&
                        item.salesOrderDetails.length > 0 ? (
                          item.salesOrderDetails.map((detail, idx) => (
                            <div key={idx} className='text-sm'>
                              {detail.productName} - {detail.qty} *
                              {detail.salePrice} =
                              {(detail.qty * detail.salePrice).toLocaleString()}
                            </div>
                          ))
                        ) : (
                          <span className='text-sm text-gray-500'>null</span>
                        )}
                      </td>
                      <td className='border border-gray-300 p-2 text-center text-blue-600'>
                        {item.voucherNo}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.voucherType}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.voucherDate}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {debit}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {credit}
                      </td>
                      <td className='border border-gray-300 p-2 text-center text-blue-600'>
                        {runningBalance.toLocaleString()}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.note}
                      </td>
                      {/* <td className="border border-gray-300 p-2">{item.status}</td> */}
                    </tr>
                  );
                });

                // Add Total row at the bottom
                rows.push(
                  <tr
                    key='total'
                    className={`font-bold text-black${
                      isDarkMode ? 'bg-gray-800 text-gray-300' : 'bg-gray-200'
                    }`}
                  >
                    <td
                      colSpan='7'
                      className='border border-gray-300 p-2 text-right'
                    >
                      Total
                    </td>
                    <td className='border border-gray-300 p-2 text-center'>
                      {totalDebit}
                    </td>
                    <td className='border border-gray-300 p-2 text-center'>
                      {totalCredit}
                    </td>
                    <td className='border border-gray-300 p-2 text-center'>
                      {runningBalance}
                    </td>
                    <td colSpan='2' className='border border-gray-300 p-2'></td>
                  </tr>
                );

                return rows;
              })()}
            </tbody>
          </table>
        ) : (
          <p>No data available.</p>
        )}
      </div>

      {/* Signature Section */}
      <div className='grid grid-cols-3 gap-6 mt-6 print-black'>
        <div>
          <Signature name='Prepared By' />
        </div>
        <div>
          <Signature name='Authorized By' />
        </div>
        <div>
          <Signature name='Approved By' />
        </div>
      </div>
    </div>
  );
};

export default PrintChartHeadLedger;
