import React, { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import dayjs from 'dayjs';
// For alert
import { toast } from 'react-toastify';
import Select2 from 'react-select';
import Alert from '@/old/components/ui/Alert.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';

// Services
import { Link, useNavigate } from 'react-router-dom';
import ProductService from '@/services/ProductService.js';
import EggTransferService from '@/services/EggTransferService.js';
import EggReceiveService from '@/services/EggReceiveService.js';
import SectorService from '@/services/SectorService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import { sectorLabel } from "@/services/SectorService.js";

const EggReceiveForm = () => {
  // Supplementary states
  const [totalTransferData, setTotalTransferData] = useState(null);
  const [transfers, setTransfers] = useState([]);
  const [transfer, setTransfer] = useState(null);

  console.log('transfer', transfer);

  //transferDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  //
  const [sectors, setSectors] = useState([]);
  const [toStores, setToStores] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [showPopup, setShowPopup] = useState(false);
  const [trId, setTrId] = useState('');

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  // Form States
  const [transferId, setTransferId] = useState('');
  const [transferFrom, setTransferFrom] = useState('');
  const [recHead, setRecHead] = useState('');
  const [recStore, setRecStore] = useState('');
  const [chalanNo, setChalanNo] = useState('');
  // const [date, setDate] = useState('');
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [transferDate, setTransferDate] = useState('');
  const [unLoadBy, setUnLoadBy] = useState('');
  const [labourGroupId, setLabourGroupId] = useState('');
  const [labourBill, setLabourBill] = useState('');
  const [remarks, setRemarks] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  const [receiveList, setReceiveList] = useState([
    {
      productId: '',
      trQty: '',
      rQty: '',
      deviationQty: '',
      batchNo: '',
      note: '',
    },
  ]);

  const navigate = useNavigate();

  async function getSupplements() {
    try {
      //const transData = await new EggTransferService().getTransferList();
      const transData = await new EggTransferService().getTransferSecList();
      const proData = await new ProductService().getApproveProList();
      const secData = await new SectorService().getSecList();
      const secFData = await new SectorService().getSecList();

      setTotalTransferData(transData);

      console.log('transData', transData);

      const trans = transData?.map((etr) => ({
        //label: `(${etr?.trId}) ${etr?.fStore} ${etr?.tStore}`,
        //label: etr?.trId,
        label: `(${etr?.trId}-${etr?.date})From-${etr?.f_store?.name} To-${etr?.t_store?.name}`,
        value: etr?.id,
      }));

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
      }));

      const secs = secData?.map((sec) => ({
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: sec?.id,
      }));

      const secsF = secFData?.map((secf) => ({
        label: `${sectorLabel(secf)} (${!!Number(secf?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: secf.id,
        isSalesPoint: secf.isSalesPoint,
        isFarm: secf.isFarm,
      }));

      setTransfers(trans);
      setProducts(optProducts);
      setToStores(secs);
      setSectors(secsF);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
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

  const hasPreviousUnreceivedTransfers = (selectedDate) => {
    return totalTransferData.some((transfer) => {
      const transferDate = dayjs(transfer.date);
      const selectedTransferDate = dayjs(selectedDate);
      return transferDate.isBefore(selectedTransferDate) && !transfer.received;
    });
  };

  async function handleCreate(e) {
    e.preventDefault();

    // Check if there are any previous unreceived transfers
    if (hasPreviousUnreceivedTransfers(transferDate)) {
      toast.error('Need to create previous receivable first');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        transferId,
        transferFrom,
        recHead,
        recStore,
        chalanNo,
        //date: dayjs(date).format('YYYY-MM-DD'),
        date,
        unLoadBy,
        remarks,
        details: receiveList,
      };

      //console.log('ReceiveList:', receiveList);
      console.log('Payload:', payload);

      await new EggReceiveService().create(payload);
      const msg = 'Egg Receive created!';
      setSuccess(msg);
      toast.success(msg);
      navigate('/old-egg-inventory/egg-receives');
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || 'Something went wrong!'
      );
      console.log(err);
    }
    setLoading(false);
  }

  // const addNewField = () => {
  //   setReceiveList([
  //     ...receiveList,
  //     {
  //       productId: '',
  //       trQty: '',
  //       rQty: '',
  //       deviationQty: '',
  //       batchNo: '',
  //       note: '',
  //     },
  //   ]);
  // };

  //transfer data save to get receive page
  // const handleTransferSelect = async (e) => {
  //   const selectedTransferId = e.target.value;
  //   setTransferId(selectedTransferId);

  //   if (!selectedTransferId) {
  //     toast.error("Please select a valid Egg Transfer.");
  //     return;
  //   }

  //   try {
  //     const transfer = await new EggTransferService().getTransferById(
  //       selectedTransferId
  //     );
  //     console.log("Transfer Data:", transfer);

  //     setTransferFrom(transfer.fromStore?.id || "");
  //     setRecStore(transfer.tStore?.id || "");
  //     setRecHead(transfer?.transferHead);
  //     // Map transfer details to receiveList
  //     const detailTransferList = transfer?.details?.map((eggtransfer) => ({
  //       productId: eggtransfer?.product?.id || "",
  //       trQty: eggtransfer?.qty || "",
  //       note: eggtransfer?.note || "",
  //       // rQty: '',
  //       rQty: eggtransfer?.qty || "",
  //       deviationQty: "",
  //       batchNo: "",
  //     }));

  //     setReceiveList(detailTransferList || []);
  //   } catch (err) {
  //     toast.error(
  //       err?.response?.data?.message ||
  //         err?.message ||
  //         "Failed to load transfer!"
  //     );
  //     console.error(err);
  //   }
  // };
  const handleTransferSelect = async (e) => {
    const selectedTransferId = e.target.value;
    setTransferId(selectedTransferId);

    if (!selectedTransferId) {
      toast.error('Please select a valid Egg Transfer.');
      return;
    }

    try {
      const transfer = await new EggTransferService().getTransferById(
        selectedTransferId
      );
      console.log('Transfer Data:', transfer);

      setTransferFrom(transfer.fromStore?.id || '');
      setRecStore(transfer.tStore?.id || '');
      //setRecHead(transfer?.transferHead);
      setRecHead(transfer?.trType);
      // Store the selected transfer's date
      setTransferDate(transfer.date);

      // Map transfer details to receiveList
      const detailTransferList = transfer?.details?.map((eggtransfer) => ({
        productId: eggtransfer?.product?.id || '',
        trQty: eggtransfer?.qty || '',
        note: eggtransfer?.note || '',
        rQty: eggtransfer?.qty || '',
        deviationQty: '',
        batchNo: '',
      }));

      setReceiveList(detailTransferList || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to load transfer!'
      );
      console.error(err);
    }
  };

  // const removeField = (index) => {
  //   const newList = receiveList.filter((item, i) => i !== index);
  //   setReceiveList(newList);
  // };

  //
  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;

    const newList = receiveList.map((item, i) => {
      if (i === index) {
        const updatedItem = { ...item, [name]: value || '' };

        if (name === 'rQty') {
          const rQty = parseFloat(value) || 0;
          const trQty = parseFloat(item.trQty) || 0;
          const deviationQty = trQty - rQty;

          updatedItem.deviationQty =
            deviationQty > 0 ? deviationQty.toFixed(2) : '0.00';
        }

        return updatedItem;
      }
      return item;
    });

    setReceiveList(newList);
  };

  // Calculate total quantity
  const totalQty = receiveList.reduce((sum, item) => {
    return sum + (parseFloat(item.rQty) || 0);
  }, 0);

  //Declined
  const handleDecline = () => {
    setShowPopup(true);
  };

  const confirmDecline = async () => {
    console.log('Declining Transfer with id:', transferId);

    try {
      // Calling service function to update status
      await new EggTransferService().updateDeclined(transferId, 'declined');

      toast.success('Transfer declined successfully.');

      // Close popup and navigate
      setShowPopup(false);
      navigate('/old-egg-inventory/egg-receives');
    } catch (err) {
      toast.error(
        'Failed to decline transfer. ' +
          (err?.message || 'Unknown error occurred.')
      );
    }
  };

  const cancelDecline = () => {
    setShowPopup(false);
  };

  return (
    <div className='content-box'>
      {/* decline popup */}
      {showPopup && (
        <div className='fixed top-20 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-50 z-50 w-full'>
          <div className='bg-white rounded-lg shadow-lg max-w-sm w-full p-6 mx-auto'>
            <div className='text-xl font-semibold mb-4 text-black-500'>
              Confirm Decline
            </div>
            <p className='mb-6 text-black-500'>
              Are you sure you want to decline this transfer?
            </p>
            <div className='flex gap-4 justify-end'>
              <Button
                text='Yes'
                className='btn-sm bg-success-500 text-white hover:bg-success-700'
                onClick={confirmDecline}
              />
              <Button
                text='No'
                className='btn-sm bg-red-500 text-white hover:bg-red-600'
                onClick={cancelDecline}
              />
            </div>
          </div>
        </div>
      )}

      <form
        className='text-base text-slate-600 dark:text-slate-300'
        onSubmit={handleCreate}
      >
        <div className='flex justify-end'>
          <Link to='/old-egg-inventory/egg-receives'>
            <Button
              text='Back'
              icon='heroicons:arrow-left'
              className='btn-sm bg-primary-500 '
            />
          </Link>
        </div>
        <h4 className=''>Create Egg Receive</h4>
        <div className='min-h-screen flex flex-col'>
          <div className='bg-white dark:bg-[#0F172A] p-4 shadow flex justify-between items-center'>
            <div className='w-full flex flex-col md:flex-row gap-x-6 gap-y-4'>
              <div className='p-4 flex flex-col gap-2 md:w-[100%] border-[1px] rounded  border-primary-500'>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4 mt-2'>
                  {/* <div>
                    <Select
                      label='Select Transfer ID'
                      placeholder='Egg Transfers'
                      options={transfers}
                      value={transferId}
                      onChange={handleTransferSelect}
                    />
                  </div> */}
                  <div className=''>
                    <label className='form-label'>Select Transfer ID</label>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      placeholder='Select Transfer ID'
                      options={transfers}
                      value={
                        transfers.find((item) => item.value === transferId) ||
                        null
                      }
                      onChange={(selectedOption) => {
                        setTransfer(selectedOption);
                        handleTransferSelect({
                          target: { value: selectedOption?.value },
                        });
                      }}
                      isSearchable={true}
                    />
                  </div>
                  <Select
                    label='Receive Store'
                    options={toStores}
                    value={recStore}
                    onChange={(e) => setRecStore(e.target.value)}
                    required
                    disabled={true}
                  />
                  <Select
                    label='Transfer From'
                    options={sectors}
                    value={transferFrom}
                    onChange={(e) => setTransferFrom(e.target.value)}
                    required
                    disabled={true}
                  />
                </div>
              </div>
            </div>
          </div>
          <div className='bg-white dark:bg-[#0F172A] p-4 shadow flex justify-between items-center'>
            <div className='w-full flex flex-col md:flex-row gap-x-6 gap-y-4'>
              <div className='p-4 flex flex-col gap-2 md:w-[30%] border-[1px] rounded  border-primary-500'>
                <div className='grid grid-cols-2 gap-2'>
                  <Select
                    label='Receive Head'
                    placeholder='Receive Head'
                    options={[
                      { label: 'Sales Point', value: 'Sales Point' },
                      {
                        label: 'Farm',
                        value: 'Farm',
                      },
                    ]}
                    value={recHead}
                    onChange={(e) => setRecHead(e.target.value)}
                    required
                    disabled={true}
                  />

                  <Textinput
                    label='Chalan No'
                    placeholder='Chalan No'
                    type='text'
                    value={chalanNo}
                    onChange={(e) => setChalanNo(e.target.value)}
                    required
                  />
                  <Textinput
                    label='Receive Date'
                    placeholder='Egg Receive Date'
                    type='date'
                    value={date}
                    //onChange={(e) => setDate(e.target.value)}
                    required
                  />
                  <Select
                    label='UnLoad By'
                    placeholder='UnLoad By'
                    options={[
                      { label: 'LoadBy Employee', value: 'LoadBy Employee' },
                      {
                        label: 'Contractor',
                        value: 'Contractor',
                      },
                      { label: 'Labour', value: 'Labour' },
                      { label: 'Local Contractor', value: 'Local Contractor' },
                      { label: 'Local Labour', value: 'Local Labour' },
                    ]}
                    value={unLoadBy}
                    onChange={(e) => setUnLoadBy(e.target.value)}
                  />
                </div>
                <div className='grid grid-cols-1 gap-2'>
                  <Textarea
                    label='Remarks'
                    placeholder='Remarks here...'
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
              </div>
              <div className='p-4 flex flex-col gap-2 md:w-[70%] border-[1px] rounded  border-primary-500'>
                <h5 className='my-2'>Add Items</h5>
                <div>
                  <div className='p-4 border-[1px] border-primary-500 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-8 gap-2 text-white text-center bg-primary-500'>
                    <div className='col-span-3'>Product</div>
                    <div>T Qty</div>
                    <div>R Qty</div>
                    <div>D Qty</div>
                    <div>Batch N</div>
                    <div>Note</div>
                  </div>
                  {receiveList.map((item, i) => (
                    <div
                      className='p-2 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-8 gap-2 border-b-[1px] border-primary-500'
                      key={i}
                    >
                      <div className='col-span-3'>
                        {/* Product Selection using Select2 */}
                        <Select2
                          className='react-select'
                          classNamePrefix='select'
                          options={products}
                          name='productId'
                          value={
                            products.find((p) => p.value === item.productId) ||
                            null
                          }
                          onChange={(selectedOption) => {
                            const updatedList = [...receiveList];
                            updatedList[i] = {
                              ...updatedList[i],
                              productId: selectedOption
                                ? selectedOption.value
                                : '',
                            };
                            setReceiveList(updatedList);
                          }}
                          isClearable
                          //disabled={supLoading}
                          isDisabled={true}
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder='T Qty'
                          type='number'
                          //name='trQty'
                          //register={() => {}}
                          value={item.trQty}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                          readonly
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder='R Qty'
                          type='number'
                          name='rQty'
                          register={() => {}}
                          value={item.rQty}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                          required
                          disabled={true}
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder='D Qty'
                          type='number'
                          name='deviationQty'
                          register={() => {}}
                          value={item.deviationQty}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                          required
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder='Batch N'
                          type='text'
                          name='batchNo'
                          register={() => {}}
                          value={item.batchNo}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                        />
                      </div>
                      <div>
                        <Textinput
                          placeholder='Note'
                          type='text'
                          name='note'
                          register={() => {}}
                          value={item.note}
                          dataIndex={i}
                          onChange={(e) => handleFieldChange(e, i)}
                        />
                      </div>

                      {/* <div className='pt-1'>
                        <Button
                          onClick={() => removeField(i)}
                          className='btn-xs btn-center bg-red-500 hover:bg-red-600 text-white font-semibold px-2 py-1 rounded'
                          icon='heroicons-outline:trash'
                        />
                      </div> */}
                    </div>
                  ))}
                  {/* <Button
                    className='btn-sm btn-success-500 bg-success-500 mt-2'
                    text='Add Item'
                    onClick={() => addNewField()}
                  /> */}
                </div>
                <div className='flex justify-end gap-4'>
                  <div className='flex justify-end gap-4'>
                    <Textinput
                      label='Total Receive Qty'
                      value={totalQty}
                      readOnly
                      className='font-bold text-sm'
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          {success ? (
            <Alert label={success} className='alert-success my-2' />
          ) : null}
          {error ? <Alert label={error} className='alert-danger my-2' /> : null}

          <div className='flex justify-end gap-2'>
            {/* <Button className='my-2 btn-danger' onClick={handleDecline}>
              Decline
            </Button> */}
            <Button
              className='my-2 btn-danger'
              onClick={() => {
                console.log('Handle Decline Clicked'); // Debug log
                handleDecline();
              }}
            >
              Decline
            </Button>
            <Button
              className='my-2 btn-primary'
              type='submit'
              isLoading={loading}
            >
              Create
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default EggReceiveForm;
