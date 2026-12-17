import { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Fileinput from '@/old/components/ui/Fileinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import Loading from '@/old/components/Loading.jsx';
import Alert from '@/old/components/ui/Alert.jsx';
import DealerService from '@/services/DealerService.js';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Icon from '@/old/components/ui/Icon.jsx';
import Card from '@/old/components/ui/Card.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
//import FlockService from '@/services/FlockService.js';
import Select2 from 'react-select';
import CompanyService from '@/services/CompanyService.js';
import SectorService from '@/services/SectorService.js';
import BankListService from '@/services/BankListService.js';
import BankTransferInfoService from '@/services/BankTransferInfoService.js';
import AccountLedgerNameService from '@/services/AccountLedgerNameService.js';
import { sectorLabel } from "@/services/SectorService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const BankTransferUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const id = params.id;
  //const { id } = params;

  const [details, setDetails] = useState(null);

  // Supplementary form states
  const [companies, setCompanies] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [banks, setBanks] = useState([]);
  const [banklists, setBankLists] = useState([]);
  const [heads, setHeads] = useState([]);

  // Form state
  const [btrId, setBtrId] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [headId, setHeadId] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [bankIdFrom, setBankIdFrom] = useState('');
  const [bankIdTo, setBankIdTo] = useState('');
  const [transactionDate, setTransactionDate] = useState('');
  const [transferType, setTransferType] = useState('');
  const [trPurpose, setTrPurpose] = useState('');
  const [modeOfTransfer, setModeOfTransfer] = useState('');
  const [amount, setAmount] = useState('');
  const [chequeNo, setChequeNo] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [note, setNote] = useState('');
  const [entryBy, setEntryBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');
  const [toBankBalance, setToBankBalance] = useState(0);
  const [fromBankBalance, setFromBankBalance] = useState(0);
  const [bankToOptions, setBankToOptions] = useState('');
  const [transferId, setTransferId] = useState('');

  useEffect(() => {
    if (details) {
      setBtrId(details.btrId || '');
      setCompanyId(details.company?.id || '');
      setSectorId(details.sector?.id || '');
      setBankIdTo(details.bankTo?.id || '');
      setBankIdFrom(details.bankFrom?.id || '');
      setHeadId(details.accountLedgerName?.id || '');
      setTransactionId(details.transactionId || '');
      setTransactionDate(details.transactionDate || '');
      setTransferType(details.transferType || '');
      setTrPurpose(details.trPurpose || '');
      setModeOfTransfer(details.modeOfTransfer || '');
      setAmount(details.amount || '');
      setChequeNo(details.chequeNo || '');
      setChequeDate(details.chequeDate || '');
      setNote(details.note || '');
      setEntryBy(details.entryBy || '');
      setAppBy(details.appBy || '');
      setStatus(details.status || '');

      setToBankBalance(details.toBankBalance || '');
      setFromBankBalance(details.fromBankBalance || '');
      setBankToOptions(details.bankToOptions || '');
      setTransferId(details.transferId || '');
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState('');
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState('');
  const [valMsgs, setValMsgs] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
    try {
      setSuccess('');
      setError('');

      const payload = new FormData();
      payload.append('_method', 'PATCH');
      payload.append('companyId', companyId);
      payload.append('sectorId', sectorId);
      payload.append('headId', headId);
      payload.append('transactionId', transactionId);
      payload.append('bankIdFrom', bankIdFrom);
      payload.append('bankIdTo', bankIdTo);
      payload.append('transactionDate', transactionDate);
      payload.append('transferType', transferType);
      payload.append('trPurpose', trPurpose);
      payload.append('modeOfTransfer', modeOfTransfer);
      payload.append('amount', amount);
      payload.append('chequeNo', chequeNo);
      payload.append('chequeDate', chequeDate);
      payload.append('note', note);
      payload.append('entryBy', entryBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const svc = new BankTransferInfoService();
      const data = await svc.update(details?.id, payload);
      const msg = 'Bank Transfer updated successfully';
      setSuccess(msg);
      toast.success(msg);
      navigate('/old-accounts/bt-infos');
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new BankTransferInfoService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const comData = await new CompanyService().getAll();
      const secData = await new SectorService().getSecList();
      const bankData = await new BankListService().getBankList();
      const bankListData = await new BankListService().getBankList();
      const headData = await new AccountLedgerNameService().getAll();

      console.log('companyId', companyId);
      console.log('comData', comData);
      console.log('secData', secData);
      console.log('Bank Data:', bankData);
      console.log('Bank list', bankListData);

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
        // comId: ban?.company?.id,
      }));

      const banls = bankListData?.map((banl) => ({
        label: banl?.bankName,
        value: banl?.id,
        // comFId: banl?.company?.id,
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

  useEffect(() => {
    getOne(id);
    getSupplements();
  }, []);

  //
  // useEffect(() => {
  //   const data = banklists?.filter((c) => c?.comFId === parseInt(companyId));
  //   console.log('dddd', data);

  //   const filtered = data?.filter((c) => c?.value !== parseInt(bankIdFrom));

  //   // Set an empty option followed by the filtered options
  //   setBankToOptions(filtered);

  //   console.log('filtered', filtered);
  // }, [banklists, bankIdFrom]);

  //without company validation
  useEffect(() => {
    const filtered = banklists?.filter(
      (c) => c?.value !== parseInt(bankIdFrom)
    );
    setBankToOptions(filtered);

    console.log('Filtered Banks:', filtered);
  }, [banklists, bankIdFrom]);

  if (readLoading) return <Loading />;

  return (
    <>
      <div className='flex justify-end my-2 gap-4'>
        <Link to='/old-accounts/bt-infos'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500'
          />
        </Link>
      </div>
      <div>
        <Card title='Update Bank Transfer Info'>
          <div>
            <div className='conten-box'>
              <form onSubmit={handleUpdate}>
                <div>
                  <div className='grid md:grid-cols-4 grid-cols-1 gap-5 pt-10'>
                    <Textinput
                      label=' Bank Transfer ID'
                      disabled={true}
                      placeholder=' Bank Transfer ID'
                      type='text'
                      value={btrId}
                      onChange={(e) => setBtrId(e.target.value)}
                    />
                    <Textinput
                      label='Transfer Date'
                      placeholder='Transfer Date'
                      type='date'
                      value={transactionDate}
                      onChange={(e) => setTransactionDate(e.target.value)}
                      required
                    />
                    {/* <Select
                      label='Company'
                      placeholder='Company'
                      options={companies}
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                    />
                    <Select
                      label='Sector'
                      placeholder='Sector'
                      options={sectors}
                      value={sectorId}
                      onChange={(e) => setSectorId(e.target.value)}
                    />
                    <Select
                      label='Head'
                      placeholder='Head'
                      options={heads}
                      value={headId}
                      onChange={(e) => setHeadId(e.target.value)}
                    /> */}

                    <Select
                      label='From Bank'
                      placeholder='Select From Bank'
                      options={banklists}
                      value={bankIdFrom}
                      onChange={(e) => setBankIdFrom(e.target.value)}
                    />
                    <Textinput
                      label='Balance'
                      disabled={true}
                      placeholder='Bank Balance'
                      type='text'
                      value={fromBankBalance}
                    />
                    <Select
                      label='To Bank'
                      placeholder='Select To Bank'
                      options={bankToOptions}
                      value={bankIdTo}
                      onChange={(e) => setBankIdTo(e.target.value)}
                    />
                    <Textinput
                      label='Balance'
                      disabled={true}
                      placeholder='Bank Balance'
                      type='text'
                      value={toBankBalance}
                      // onChange={(e) => setToBankBalance(e.target.value)}
                    />
                    <Select
                      label='Transfer Purpose'
                      placeholder='Transfer Purpose'
                      options={[
                        { label: 'Salary', value: 'Salary' },
                        { label: 'Personal', value: 'Personal' },
                      ]}
                      value={trPurpose}
                      onChange={(e) => setTrPurpose(e.target.value)}
                    />

                    <Select
                      label='Transfer Mode'
                      placeholder='Select Transfer Mode'
                      options={[
                        { label: 'Cash', value: 'Cash' },
                        { label: 'Online Banking', value: 'Online Banking' },
                        {
                          label: 'Online Transfer',
                          value: 'Online Transfer',
                        },
                        { label: 'Mobile Banking', value: 'Mobile Banking' },
                        { label: 'Pay Order', value: 'Pay Order' },
                        { label: 'Check', value: 'Check' },
                        { label: 'DD', value: 'DD' },
                        { label: 'TT', value: 'TT' },
                      ]}
                      value={modeOfTransfer}
                      onChange={(e) => {
                        setModeOfTransfer(e.target.value);
                      }}
                    />
                    <Select
                      label='Transfer Type'
                      placeholder='Select Transfer Type'
                      options={[
                        {
                          label: 'Salary Transfer',
                          value: 'Salary Transfer',
                        },
                        { label: 'Fee Payment', value: 'Fee Payment' },
                        {
                          label: 'Interbank Transfer',
                          value: 'Interbank Transfer',
                        },
                      ]}
                      value={transferType}
                      onChange={(e) => setTransferType(e.target.value)}
                    />
                    <Textinput
                      label='Transaction ID'
                      placeholder='Enter transaction ID'
                      type='text'
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                    />
                    <Textinput
                      label='Check No'
                      placeholder='Enter check number'
                      type='text'
                      value={chequeNo}
                      onChange={(e) => setChequeNo(e.target.value)}
                    />
                    <Textinput
                      label='Check Date'
                      placeholder='Select check date'
                      type='date'
                      value={chequeDate}
                      onChange={(e) => setChequeDate(e.target.value)}
                    />
                    <Textinput
                      label='Amount'
                      placeholder='Enter amount'
                      type='number'
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                    <Textarea
                      label='Note'
                      placeholder='Enter any note'
                      row={2}
                      type='text'
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      className=''
                    />
                  </div>
                </div>
                <div className='flex justify-end my-2'>
                  <Button
                    text={'update'}
                    isLoading={uLoading}
                    disabled={uLoading}
                    className='btn-dark'
                    type='submit'
                  />
                </div>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default BankTransferUpdate;
