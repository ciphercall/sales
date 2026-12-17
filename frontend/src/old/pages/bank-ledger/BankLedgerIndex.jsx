import React, { useState, useEffect } from 'react';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import { useDispatch } from 'react-redux';
import { handleSidebarCollapsed } from '@/store/layout.js';
import Button from '@/old/components/ui/Button.jsx';
import AccountLedgerNameService from '@/services/AccountLedgerNameService.js';
import { Link } from 'react-router-dom';
import BankLedgerService from '@/services/BankLedgerService.js';
import CompanyService from '@/services/CompanyService.js';

const BankLedgerIndex = () => {
  const [ledgerData, setLedgerData] = useState({
    previousBalance: 0,
    reportData: [],
  });
  const [heads, setHeads] = useState([]);
  const [head, setHead] = useState(null);
  const [fromDate, setStart] = useState(null);
  const [toDate, setEnd] = useState(dayjs());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [company, setCompany] = useState(null);

  const dispatch = useDispatch();

  async function getSupplements() {
    try {
      const headData = await new AccountLedgerNameService().getAll();
      const comData = await new CompanyService().getAll();

      // Filter only entries where partyType is 'B'
      const filteredHeads = headData
        .filter((ahd) => ahd?.partyType === 'B')
        .map((ahd) => ({
          label: ahd?.name,
          value: ahd?.id,
        }));

      const options = comData.map((com) => ({
        label: com.nameEn,
        value: com.id,
      }));

      setHeads(filteredHeads);
      setCompanies(options);
    } catch (err) {
      toast.error('Failed to load ChartOfHeads!');
      console.error(err);
    }
  }

  async function getData(
    selectedHeadId,
    companyId,
    selectedFromDate,
    selectedToDate
  ) {
    setLoading(true);
    setError(null);
    try {
      const payload = {
        chartOfHeadId: selectedHeadId || null,
        companyId: companyId || null,
        fromDate: selectedFromDate
          ? dayjs(selectedFromDate).format('YYYY-MM-DD')
          : '',
        toDate: dayjs(selectedToDate).format('YYYY-MM-DD'),
      };
      const data = await new BankLedgerService().bankLedgerReport(payload);
      setLedgerData(data);
    } catch (err) {
      setError('Failed to load ledger data. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    return () => dispatch(handleSidebarCollapsed(false));
  }, [dispatch]);

  return (
    <div>
      <h4>Bank Ledger</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4 shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div>
          <label>Select Chart Of Head</label>
          <ReactSelect
            className='react-select '
            classNamePrefix='select'
            value={head}
            options={heads}
            onChange={setHead}
          />
        </div>
        <div>
          <label>Select Company</label>
          <ReactSelect
            className='react-select '
            classNamePrefix='select'
            value={company}
            options={companies}
            onChange={setCompany}
            isClearable
          />
        </div>
        <div>
          <label>From Date</label>
          <Flatpickr
            value={fromDate}
            className='form-control py-2'
            onChange={(date) => setStart(date)}
          />
        </div>
        <div>
          <label>To Date</label>
          <Flatpickr
            value={toDate}
            className='form-control py-2'
            onChange={(date) => setEnd(date)}
          />
        </div>
        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={loading}
            onClick={() =>
              getData(head?.value, company?.value, fromDate, toDate)
            }
          >
            Load Data
          </Button>
        </div>
      </div>
      {/*  */}
      <div className='flex justify-end my-2'>
        <Link
          to={`/_print/old-accounts/bank-ledger-print?selectedHeadId=${
            head?.value || ''
          }&companyId=${company?.value || ''}&fromDate=${dayjs(fromDate).format(
            'YYYY-MM-DD'
          )}&toDate=${dayjs(toDate).format('YYYY-MM-DD')}`}
        >
          <Button
            text='Print Bank Ledger'
            icon='heroicons:printer'
            className='bg-success-500 btn-sm'
            textColor='text-black'
          />
        </Link>
      </div>

      {/*  */}
      {error && <p className='text-red-500'>{error}</p>}
      <h6>Previous Balance: {ledgerData.previousBalance}</h6>
      <br />
      <div>
        {ledgerData.reportData.length > 0 ? (
          <table className='table-auto w-full border-collapse border border-gray-300'>
            <thead>
              <tr className=''>
                <th className='border border-gray-300 p-2'>SN</th>
                <th className='border border-gray-300 p-2'>Bank Code</th>
                <th className='border border-gray-300 p-2'>Bank</th>
                <th className='border border-gray-300 p-2'>Company</th>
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
                        {item.bankcode}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.bankname}
                      </td>
                      <td className='border border-gray-300 p-2 text-center'>
                        {item.companyname}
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
    </div>
  );
};

export default BankLedgerIndex;
