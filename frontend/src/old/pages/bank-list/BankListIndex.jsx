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
import Button from '@/old/components/ui/Button.jsx';
import Loading from '@/old/components/Loading.jsx';
import Alert from '@/old/components/ui/Alert.jsx';
import Select2 from 'react-select';
import Checkbox from '@/old/components/ui/Checkbox.jsx';

import { toast } from 'react-toastify';
import EffectModal from '@/old/components/ui/EffectModal.jsx';
import { Link } from 'react-router-dom';

// New data table
import DataTable from 'react-data-table-component';
import { useSelector } from 'react-redux';
// For custom dark theme
import initTheme from '@/old/components/ui/data-table-component/CustomTheme.js';
//  for CSV
import ExportCSV from '@/old/components/ui/data-table-component/ExportCSV.jsx';
// for custom styles
import customStyles from '@/old/components/ui/data-table-component/CustomStyles.js';
import { FiRotateCw } from 'react-icons/fi';

// Services
import BankListService from '@/services/BankListService.js';
import CompanyService from '@/services/CompanyService.js';

// specific components
import UpdateBankListModal from '@/old/components/encaps/banklists/UpdateBankListModal.jsx';
import DeleteBankListDialog from '@/old/components/encaps/banklists/DeleteBankListDialog.jsx';
import BankListDetails from '@/old/components/encaps/banklists/BankListDetails.jsx';
import UpdateBankListStatus from '@/old/components/encaps/banklists/UpdateBankListStatus.jsx';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import QSURL from '@/services/QSURL.js';

// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';

import GlobalPdfViewer from '@/old/components/printing/GlobalPdfViewer.jsx';
import BankListPdf from './BankListPdf';
import { getErrorMessage } from "@/lib/errorEnvelope";

const BankListIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: 'ID',
      selector: (row) => row?.id,
      sortable: true,
      width: '4.5rem',
    },
    {
      name: 'Company',
      selector: (row) => row?.company,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Bank Info',
      cell: (row) => (
        <div>
          <span className='font-bold'>{row?.shortName || 'N/A'}</span>
          <br />
          <span className=''>{row?.bankName}</span>
          <br />

          <span className=''>({row?.accountNo})</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    // {
    //   name: 'Opening Balance',
    //   selector: (row) => row?.openingBalance,
    //   sortable: true,
    //   wrap: true,
    //   width: '9.5rem',
    // },
    {
      name: 'Balance',
      selector: (row) => row?.partyCurrentBalance,
      sortable: true,
      wrap: true,
      width: '9.5rem',
    },
    {
      name: 'Account Type',
      selector: (row) => row?.bankaAccountType,
      sortable: true,
      wrap: true,
      width: '9.5rem',
    },
    {
      name: 'Branch',
      selector: (row) => row?.bankBranch || 'N/A',
      sortable: true,
      wrap: true,
    },
    {
      name: 'Account Holder',
      selector: (row) => row?.accountHolder,
      sortable: true,
      wrap: true,
      width: '10rem',
    },
    {
      name: 'Routing No',
      selector: (row) => row?.routingNo || 'N/A',
      sortable: true,
      wrap: true,
      width: '8rem',
    },

    {
      name: 'Is Cash',
      selector: (row) => row.isCash,
      sortable: true,
      wrap: true,
      width: '9.5rem',
      cell: (row) => (
        <>
          <span>
            {row.isCash?.toLowerCase() === 'yes' ? 'Cash' : 'Not Cash'}
          </span>
        </>
      ),
    },
    {
      name: 'Is Mobile Banking',
      selector: (row) => row.isMobileBanking,
      sortable: true,
      wrap: true,
      width: '9.5rem',
      cell: (row) => (
        <>
          <span>
            {row.isMobileBanking?.toLowerCase() === 'yes'
              ? 'MobileBanking'
              : 'Not MobileBanking'}
          </span>
        </>
      ),
    },
    {
      name: 'Phone',
      selector: (row) => row?.contactNo,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Address',
      selector: (row) => row?.bankAddress || 'N/A',
      sortable: true,
      wrap: true,
    },
    {
      name: 'Note',
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Cr By',
      cell: (row) => (
        <div>
          <span className='text-purple-700 dark:text-purple-400'>
            {row?.crBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Status',
      selector: (row) => row?.status,
      cell: (row) => {
        //  banklist details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new BankListService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        return (
          <Renderer
            permissions={[permissions.bankList.approved]}
            status={row?.status?.status}
          >
            <UpdateBankListStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      },
    },
    {
      name: 'Action',
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new BankListService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className='flex space-x-3 rtl:space-x-reverse'>
            <Renderer permissions={[permissions.bankList.read]}>
              <EffectModal
                title='Bank List Details'
                label='Details'
                className='max-w-4xl'
                labelClass='btn-success'
                onOpen={() => getOne(id)}
              >
                <BankListDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.bankList.update]}>
              <UpdateBankListModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.bankList.delete]}>
              <DeleteBankListDialog id={id} onSuccess={getAll} name={''} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // banklist list
  const [banklists, setBankLists] = useState([]);
  const [pdfPreview, setPdfPreview] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  async function openPdfPreview() {
    setPdfLoading(true);
    try {
      const rows = await new BankListService().getAll(
        filterBankName, filterBankBranch, filterAccountType, filterAccountNo, filterStatus
      );
      if (!Array.isArray(rows)) throw new Error('Invalid bank list response');
      setPdfPreview({ rows, generatedAt: new Date().toLocaleDateString('en-GB') });
    } catch (err) {
      toast.error('Could not load the bank list PDF. Please try again.');
    } finally {
      setPdfLoading(false);
    }
  }

  console.log('banklists', banklists);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [companies, setCompanies] = useState([]);

  async function getAll(
    filterBankName,
    filterBankBranch,
    filterAccountType,
    filterAccountNo,
    filterStatus
  ) {
    setGetLoading(true);
    try {
      const data = await new BankListService().getAll(
        filterBankName,
        filterBankBranch,
        filterAccountType,
        filterAccountNo,
        filterStatus
      );
      setBankLists(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));

      setCompanies(coms);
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
      banklists?.map((bank) => ({
        ...bank,
        company: bank?.company?.nameEn,
        action: bank?.id,
        status: {
          id: bank?.id,
          status: bank?.status,
        },
      })),
    [banklists]
  );

  // Form state
  const [bankName, setBankName] = useState('');
  const [bankBranch, setBankBranch] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [accountNo, setAccountNo] = useState('');
  const [routingNo, setRoutingNo] = useState('');
  const [isMobileBanking, setIsMobileBanking] = useState(false);
  const [isCash, setIsCash] = useState(false);
  const [contactNo, setContactNo] = useState('');
  const [bankAddress, setBankAddress] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [bankaAccountType, setBankaAccountType] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [shortName, setShortName] = useState('');
  const [crBy, setCrBy] = useState('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState('');

  // Filtering state
  const [filterBankName, setFilterBankName] = useState('');
  const [filterBankBranch, setFilterBankBranch] = useState('');
  const [filterAccountType, setFilterAccountType] = useState('');
  const [filterAccountNo, setFilterAccountNo] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess('');
      setError('');
      setValMsgs({});

      const payload = new FormData();
      payload.append('bankName', bankName);
      payload.append('bankBranch', bankBranch);
      payload.append('accountHolder', accountHolder);
      payload.append('accountNo', accountNo);
      payload.append('routingNo', routingNo);
      payload.append('isMobileBanking', isMobileBanking ? 'Yes' : 'No');
      payload.append('isCash', isCash ? 'Yes' : 'No');
      payload.append('contactNo', contactNo);
      payload.append('bankAddress', bankAddress);
      payload.append('openingBalance', openingBalance);
      payload.append('bankaAccountType', bankaAccountType);
      payload.append('companyId', companyId);
      payload.append('shortName', shortName);
      payload.append('crBy', crBy);
      payload.append('note', note);
      payload.append('status', status);

      if (!isMobileBanking) {
        payload.append('bankBranch', bankBranch);
        payload.append('routingNo', routingNo);
        payload.append('bankAddress', bankAddress);
        payload.append('shortName', shortName);
      }

      await new BankListService().create(payload);

      const msg = 'Bank List added!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setBankName('');
      setBankBranch('');
      setAccountHolder('');
      setAccountNo('');
      setRoutingNo('');
      setIsMobileBanking(false);
      setContactNo('');
      setBankAddress('');
      setOpeningBalance('');
      setBankaAccountType('');
      setCompanyId('');
      setShortName('');
      setCrBy('');
      setNote('');
      setStatus('');
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterBankName('');
    setFilterBankBranch('');
    setFilterAccountType('');
    setFilterAccountNo('');
    setFilterStatus('');
  };

  return (
    <div>
      <h4>Search Bank List</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-5 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Bank Name'
          type='text'
          placeholder={'Bank Name'}
          value={filterBankName}
          onChange={(e) => setFilterBankName(e.target.value)}
        />
        <Textinput
          label='Bank Branch'
          type='text'
          placeholder={'Bank Branch'}
          value={filterBankBranch}
          onChange={(e) => setFilterBankBranch(e.target.value)}
        />
        <Select
          label='Account Type'
          value={filterAccountType}
          onChange={(e) => setFilterAccountType(e.target.value)}
          options={[
            {
              label: 'Cash',
              value: 'Cash',
            },
            { label: 'Savings Account', value: 'Savings Account' },
            {
              label: 'Current Account',
              value: 'Current Account',
            },
            { label: 'Loan Account', value: 'Loan Account' },
          ]}
        />
        <Textinput
          label='Account Number'
          type='text'
          placeholder={'Account Number'}
          value={filterAccountNo}
          onChange={(e) => setFilterAccountNo(e.target.value)}
        />
        <Select
          label={'Status'}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: 'Active', value: 'active' },
            { label: 'Inactive', value: 'inactive' },
          ]}
          className=''
        />

        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterBankName,
                filterBankBranch,
                filterAccountType,
                filterAccountNo,
                filterStatus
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
      <div className='flex flex-wrap justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.bankList.print]}>
          <Button
            text={pdfPreview ? 'Close PDF Preview' : 'PDF Preview (New)'}
            icon={pdfPreview ? 'heroicons:x-mark' : 'heroicons:printer'}
            className={pdfPreview ? 'bg-danger-600 btn-sm text-white' : 'bg-primary-600 btn-sm text-white'}
            isLoading={pdfLoading}
            disabled={pdfLoading}
            onClick={() => pdfPreview ? setPdfPreview(null) : openPdfPreview()}
          />
        </Renderer>
        <Renderer permissions={[permissions.bankList.print]}>
          <Link
            //to='/_print/old-accounts/banklp'
            to={new QSURL('/_print/old-accounts/banklp')
              .append('filterBankName', filterBankName)
              .append('filterBankBranch', filterBankBranch)
              .append('filterAccountType', filterAccountType)
              .append('filterAccountNo', filterAccountNo)
              .append('filterStatus', filterStatus)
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
        <Renderer permissions={[permissions.bankList.create]}>
          <Modal
            title='Add Bank List'
            label='Add Bank List'
            className='max-w-5xl'
            themeClass='bg-primary-500'
            activeModal={showCreateModal}
            setActiveModal={() => setShowCreateModal(true)}
            onClose={() => setShowCreateModal(false)}
          >
            <form
              className='text-base text-slate-600 dark:text-slate-300'
              onSubmit={handleCreate}
            >
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 items-center'>
                <Select
                  className='whitespace-nowrap text-xs'
                  classNamePrefix='select'
                  label='Company'
                  placeholder='Company'
                  options={companies}
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  required
                />
                <div className='flex flex-col gap-1'>
                  <Checkbox
                    label='Is Mobile Banking'
                    type='checkbox'
                    value={isMobileBanking}
                    onChange={() => setIsMobileBanking(!isMobileBanking)}
                    activeClass='outline-1 outline-primary-500 bg-primary-500'
                  />
                  <Checkbox
                    label='Is Cash'
                    type='checkbox'
                    value={isCash}
                    onChange={() => setIsCash(!isCash)}
                    activeClass='outline-1 outline-primary-500 bg-primary-500'
                  />
                </div>
              </div>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div className=''>
                  <Textinput
                    label='Bank/MBank Name'
                    placeholder='Enter Bank/MBank Name'
                    type='text'
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    required
                  />
                  <Select
                    label='Account Type'
                    placeholder='Account Type'
                    options={[
                      {
                        label: 'Cash',
                        value: 'Cash',
                      },
                      { label: 'Savings Account', value: 'Savings Account' },
                      {
                        label: 'Current Account',
                        value: 'Current Account',
                      },
                      { label: 'Loan Account', value: 'Loan Account' },
                    ]}
                    value={bankaAccountType}
                    onChange={(e) => setBankaAccountType(e.target.value)}
                  />
                  <Textinput
                    label='Opening Balance'
                    placeholder='Enter Opening Balance'
                    type='text'
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                  />
                  {!isMobileBanking && (
                    <>
                      <Textinput
                        label='Bank Short Name '
                        placeholder='Enter Bank Short Name'
                        type='text'
                        value={shortName}
                        onChange={(e) => setShortName(e.target.value)}
                        // required
                      />
                      <Textinput
                        label='Bank Branch'
                        placeholder='Enter Bank Branch'
                        type='text'
                        value={bankBranch}
                        onChange={(e) => setBankBranch(e.target.value)}
                        //required
                      />
                      <Textinput
                        label='Bank Address'
                        placeholder='Enter Bank Address'
                        type='text'
                        value={bankAddress}
                        onChange={(e) => setBankAddress(e.target.value)}
                        // required
                      />
                      <Textinput
                        label='Routing No'
                        placeholder='Enter Routing No'
                        type='text'
                        value={routingNo}
                        onChange={(e) => setRoutingNo(e.target.value)}
                        // required
                      />
                    </>
                  )}
                </div>
                <div className=''>
                  <Textinput
                    label='Account Holder'
                    placeholder='Enter Account Holder'
                    type='text'
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    required
                  />
                  <Textinput
                    label='Account/Mobile No'
                    placeholder='Enter Account No'
                    type='text'
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                    required
                  />

                  <Textinput
                    label='Contact No'
                    placeholder='Enter Contact No'
                    type='text'
                    value={contactNo}
                    onChange={(e) => setContactNo(e.target.value)}
                    required
                  />
                  <Textarea
                    label='Note'
                    placeholder='Note Details here'
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
              {success ? (
                <Alert label={success} className='alert-success my-2' />
              ) : null}
              {error ? (
                <Alert label={error} className='alert-danger my-2' />
              ) : null}

              <div className='flex justify-end'>
                <Button
                  className='my-2 btn-primary'
                  type='submit'
                  isLoading={loading}
                >
                  Create
                </Button>
              </div>
            </form>
          </Modal>
        </Renderer>
      </div>
      {pdfPreview && (
        <Renderer permissions={[permissions.bankList.print]}>
          <div className='mb-4'>
            <GlobalPdfViewer title='Bank List PDF Preview'>
              <BankListPdf data={pdfPreview.rows} generatedAt={pdfPreview.generatedAt} />
            </GlobalPdfViewer>
          </div>
        </Renderer>
      )}
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={banklists} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Bank List'
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            paginationPerPage={25}
          />
        </Card>
      )}
    </div>
  );
};
export default BankListIndex;
