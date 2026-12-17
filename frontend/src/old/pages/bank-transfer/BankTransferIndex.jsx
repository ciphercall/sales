// General imports
import React, { useState, useMemo, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Icon from '@/old/components/ui/Icon.jsx';
import Tooltip from '@/old/components/ui/Tooltip.jsx';
import Modal from '@/old/components/ui/Modal.jsx';
import Select from '@/old/components/ui/Select.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Fileinput from '@/old/components/ui/Fileinput.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import Loading from '@/old/components/Loading.jsx';
import Button from '@/old/components/ui/Button.jsx';
import Alert from '@/old/components/ui/Alert.jsx';
import ReactSelect from 'react-select';
import Flatpickr from 'react-flatpickr';
import { toast } from 'react-toastify';
import Select2 from 'react-select';
import EffectModal from '@/old/components/ui/EffectModal.jsx';
import { Link } from 'react-router-dom';
// New data table
//import DataTable from 'react-data-table-component';
import { useSelector } from 'react-redux';
// For custom dark theme
import initTheme from '@/old/components/ui/data-table-component/CustomTheme.js';
//  for CSV
import ExportCSV from '@/old/components/ui/data-table-component/ExportCSV.jsx';
// for custom styles
import customStyles from '@/old/components/ui/data-table-component/CustomStyles.js';
// Services
import BankTransferInfoService from '@/services/BankTransferInfoService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel, toSectorCode } from '@/services/SectorService.js';
import BankListService from '@/services/BankListService.js';
import CompanyService from '@/services/CompanyService.js';
import AccountLedgerNameService from '@/services/AccountLedgerNameService.js';
// specific components
import BankTransferDetails from '@/old/components/encaps/bank-transfers/BankTransferDetails.jsx';
import DeleteBankTransferDialog from '@/old/components/encaps/bank-transfers/DeleteBankTransferDialog.jsx';
import UpdateBankTransferStatus from '@/old/components/encaps/bank-transfers/UpdateBankTransferStatus.jsx';

import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';

//react prime table
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { FaEdit, FaEye } from 'react-icons/fa';
import { InputText } from 'primereact/inputtext';
import useWidth from '@/old/hooks/useWidth.js';
import { FiRotateCw } from 'react-icons/fi';

// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';

const BankTransferIndex = () => {
  const { width } = useWidth();

  // bank transfer list
  const [banktransfers, setBankTransfers] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [banks, setBanks] = useState([]);
  const [banklists, setBankLists] = useState([]);
  const [heads, setHeads] = useState([]);

  const [details, setDetails] = useState(null); // State to store sales order details

  // Async function to fetch sales return details
  async function getOne(id) {
    try {
      const data = await new BankTransferInfoService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  async function getAll(
    filterBtInfoId,
    filterTransferMode,
    filterStatus,
    start,
    end
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');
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
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const secData = await new SectorService().getSecList();
      const bankData = await new BankListService().getBankList();
      const bankListData = await new BankListService().getBankList();
      const headData = await new AccountLedgerNameService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: sec?.id,
      }));

      const bans = bankData?.map((ban) => ({
        label: ban?.bankName,
        value: ban?.id,
        comId: ban?.company?.id,
      }));

      const banls = bankListData?.map((banl) => ({
        label: banl?.bankName,
        value: banl?.id,
        comFId: banl?.company?.id,
      }));

      const ahds = headData?.map((ahd) => ({
        label: ahd?.name,
        value: ahd?.id,
      }));

      setCompanies(coms);
      setSectors(secs);
      setBanks(bans);
      setBankLists(banls);
      setHeads(ahds);
    } catch (err) {
      console.log(err);
    }
  }
  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    // Detect dark mode based on a CSS class or theme setting
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const data = useMemo(
    () =>
      banktransfers?.map((bti) => ({
        ...bti,
        company: bti?.company?.nameEn,
        sector: sectorLabel(bti?.sector),

        sectorCode: toSectorCode(bti?.sector),
        bankTo: `${bti?.bankTo?.bankName} (${bti?.bankTo?.accountNo})`,
        bankFrom: `${bti?.bankFrom?.bankName} (${bti?.bankFrom?.accountNo})`,
        accountLedgerName: bti?.accountLedgerName?.name,
        action: bti?.id,
        status: {
          id: bti?.id,
          status: bti?.status,
        },
      })),
    [banktransfers]
  );

  //Filtering state
  const [filterBtInfoId, setFilterBtInfoId] = useState('');
  const [filterTransferMode, setFilterTransferMode] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  //prime react table
  const switchTheme = (theme) => {
    // Remove any existing theme
    const existingThemeLink = document.getElementById('theme-link');
    if (existingThemeLink) {
      existingThemeLink.remove();
    }

    // Create new link element for the theme
    const link = document.createElement('link');
    link.id = 'theme-link';
    link.rel = 'stylesheet';
    link.href = theme;
    document.head.appendChild(link); // Append new theme link to the document head
  };

  useEffect(() => {
    if (darkMode) {
      switchTheme(
        'https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-dark-indigo/theme.css'
      );
    } else {
      switchTheme(
        'https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-light-indigo/theme.css'
      );
    }
  }, [darkMode]);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterBtInfoId('');
    setFilterTransferMode('');
    setFilterStatus('');
    setStart(null);
    setEnd(dayjs());
  };
  return (
    <div>
      <h4>Search BankTransfer Info</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-5 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Bt Info Id'
          type='text'
          placeholder={'Bt Info Id'}
          value={filterBtInfoId}
          onChange={(e) => setFilterBtInfoId(e.target.value)}
        />
        <Select
          label='Transfer Mode'
          value={filterTransferMode}
          onChange={(e) => setFilterTransferMode(e.target.value)}
          options={[
            { label: 'Cash', value: 'Cash' },
            { label: 'Online Banking', value: 'Online Banking' },
            { label: 'Online Transfer', value: 'Online Transfer' },
            { label: 'Mobile Banking', value: 'Mobile Banking' },
            { label: 'Pay Order', value: 'Pay Order' },
            { label: 'Check', value: 'Check' },
            { label: 'DD', value: 'DD' },
            { label: 'TT', value: 'TT' },
          ]}
        />
        <Select
          label={'Status'}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: 'Approved', value: 'approved' },
            { label: 'Declined', value: 'declined' },
            { label: 'Pending', value: 'pending' },
          ]}
          className='my-2'
        />
        <div className=''>
          <label className='form-label'>Start date</label>
          <Flatpickr
            value={start}
            className='form-control py-2'
            onChange={(date) => setStart(date)}
          />
        </div>
        <div className=''>
          <label className='form-label'>End date</label>
          <Flatpickr
            value={end}
            className='form-control py-2'
            onChange={(date) => setEnd(date)}
          />
        </div>
        {/* <div></div> */}
        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterBtInfoId,
                filterTransferMode,
                filterStatus,
                start,
                end
              )
            }
          >
            Search
          </Button>
          {/* Reset Button */}
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-r from-purple-500 via-purple-600 to-purple-700 hover:bg-gradient-to-br focus:ring-4 focus:outline-none focus:ring-purple-300 dark:focus:ring-purple-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            onClick={handleResetFilters}
          >
            <FiRotateCw className='text-base' />
            Reset
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.btInfo.print]}>
          <Link
            to={new QSURL('/_print/old-accounts/bank-transfer-print')
              .append('filterBtInfoId', filterBtInfoId)
              .append('filterTransferMode', filterTransferMode)
              .append('filterStatus', filterStatus)
              .append('start', start ? dayjs(start).format('YYYY-MM-DD') : '')
              .append('end', end ? dayjs(end).format('YYYY-MM-DD') : '')
              .get()}
          >
            <Button
              text={'Print'}
              icon={'heroicons:printer'}
              className='bg-success-600 btn-sm'
              textColor='text-black'
            />
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.btInfo.create]}>
          <Link to='/old-accounts/bt-info-create'>
            <Button
              text={'Add Bank Transfer'}
              icon={'heroicons:plus'}
              className='bg-primary-500 btn-sm'
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={banktransfers} />
          <DataTable
            value={data}
            showGridlines
            stripedRows
            size='small'
            tableStyle={{ minWidth: '50rem' }}
            paginator
            rows={25}
            className={`custom-table text-sm`}
            rowsPerPageOptions={[25, 50, 75, 100]}
            scrollable // Enable scrollable for non-frozen columns
            dataKey='id'
            editMode='cell'
          >
            {/* Frozen Columns start */}
            <Column
              field='id'
              header='ID'
              sortable
              className='min-w-16 border border-gray-300' // Added border classes
              footer='ID'
              frozen={width > 768} // Mark the column as frozen
              footerClassName='border-0 text-center'
            />
            <Column
              field='btrId'
              header='BTR Id'
              sortable
              className='min-w-28 border border-gray-300'
              frozen={width > 768}
              footer='BTR Id'
              footerClassName='border-0 text-center'
            />
            <Column
              field='transactionDate'
              header='Transfer Date'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) =>
                dayjs(rowData?.transactionDate).format('MMMM D, YYYY')
              }
              footer='Transfer Date'
              footerClassName='border-0 text-center'
            />
            {/* <Column
              field='company'
              header='Company'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Company'
              frozen={width > 768} // Mark the column as frozen
              footerClassName='border-0 text-center'
            />
            <Column
              field='sector'
              header='Sector'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Sector'
              frozen={width > 768} // Mark the column as frozen
              footerClassName='border-0 text-center'
            />
            <Column
              field='accountLedgerName'
              header='Head'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Head'
              frozen={width > 768} // Mark the column as frozen
              footerClassName='border-0 text-center'
            /> */}

            <Column
              field='bankFrom'
              header='Bank From'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Bank From'
              footerClassName='border-0 text-center'
            />
            <Column
              field='bankTo'
              header='Bank To'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Bank To'
              footerClassName='border-0 text-center'
            />

            <Column
              field='transferType'
              header='Transfer Type'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Transfer Type'
              footerClassName='border-0 text-center'
            />
            <Column
              field='trPurpose'
              header='Transfer Purpose'
              sortable
              className='min-w-28 border border-gray-300'
              footer='Transfer Purpose'
              footerClassName='border-0 text-center'
            />
            <Column
              field='modeOfTransfer'
              header='Transfer Mode'
              sortable
              className='min-w-28 border border-gray-300'
              footer='ModeOfTransfer'
              footerClassName='border-0 text-center'
            />
            <Column
              field='transactionId'
              header='Transaction ID'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) => rowData?.transactionId || 'N/A'}
              footer='Transaction ID'
              footerClassName='border-0 text-center'
            />

            <Column
              field='chequeNo'
              header='Check No'
              sortable
              className='min-w-20 border border-gray-300'
              body={(rowData) => rowData?.chequeNo || 'N/A'}
              footer='Check No'
              footerClassName='border-0 text-center'
            />

            <Column
              field='chequeDate'
              header='Check Date'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) =>
                rowData?.chequeDate
                  ? dayjs(rowData?.chequeDate).format('MMMM D, YYYY')
                  : 'N/A'
              }
              footer='Check Date'
              footerClassName='border-0 text-center'
            />

            <Column
              field='amount'
              header='Amount'
              sortable
              className='min-w-20 border border-gray-300'
              footer='Amount'
              footerClassName='border-0 text-center'
            />
            {/* <Column
              field='particular'
              header='Particular'
              sortable
              className='min-w-40 border border-gray-300'
               footer='Particular'
              footerClassName='border-0 text-center'

            /> */}
            <Column
              field='note'
              header='Note'
              className='min-w-40 border border-gray-300'
              footer='Note'
              footerClassName='border-0 text-center'
            />
            <Column
              header='Auth By'
              className='min-w-40 border border-gray-300'
              body={(rowData) => (
                <div>
                  <span className='text-purple-700 dark:text-purple-400'>
                    E: {rowData?.entryBy}
                  </span>
                  <br />
                  <span className='text-green-700 dark:text-green-400'>
                    A: {rowData?.appBy}
                  </span>
                </div>
              )}
              footer='Auth By'
              footerClassName='border-0 text-center'
            />
            <Column
              header='Status'
              className='min-w-32 border border-gray-300'
              body={(rowData) => (
                <Renderer
                  permissions={[permissions.btInfo.approved]}
                  status={rowData?.status?.status}
                >
                  <UpdateBankTransferStatus
                    onOpen={() => getOne(rowData?.status?.id)}
                    label={rowData?.status?.status}
                    details={details}
                    onSuccess={getAll}
                  />
                </Renderer>
              )}
              footer='Status'
              footerClassName='border-0 text-center'
            />

            <Column
              // field="salesOrder"
              header='Action'
              className='min-w-40'
              footer='Action'
              footerClassName='border-0 text-center'
              body={(row) => (
                <div className='flex space-x-2 justify-center rtl:space-x-reverse'>
                  <Renderer permissions={[permissions.btInfo.read]}>
                    <EffectModal
                      title='Bank Transfer Details'
                      label='Details'
                      labelClass='btn-success'
                      className='max-w-5xl'
                      onOpen={() => getOne(row?.action)}
                    >
                      <BankTransferDetails details={details} />
                    </EffectModal>
                  </Renderer>
                  <Renderer permissions={[permissions.btInfo.update]}>
                    <Link to={`/old-accounts/update-bt-info/${row?.action}`}>
                      <Tooltip
                        content='Update'
                        placement='top'
                        arrow
                        animation='shift-away'
                        theme='warning'
                      >
                        <button
                          type='button'
                          className={`action-btn bg-warning-600 p-0.5`}
                        >
                          <FaEdit size={14} color='white' />
                        </button>
                      </Tooltip>
                    </Link>
                  </Renderer>
                  <Renderer permissions={[permissions.btInfo.delete]}>
                    <DeleteBankTransferDialog
                      id={row?.action}
                      onSuccess={getAll}
                      name={''}
                    />
                  </Renderer>
                </div>
              )}
            />
          </DataTable>
        </Card>
      )}
    </div>
  );
};
export default BankTransferIndex;
