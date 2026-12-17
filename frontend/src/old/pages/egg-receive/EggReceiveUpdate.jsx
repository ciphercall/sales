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
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductService from '@/services/ProductService.js';
import EggTransferService from '@/services/EggTransferService.js';
import EggReceiveService from '@/services/EggReceiveService.js';
import SectorService from '@/services/SectorService.js';
import Loading from '@/old/components/Loading.jsx';
import { sectorLabel } from "@/services/SectorService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const EggReceiveUpdate = () => {
  const navigate = useNavigate();

  // Route params
  const params = useParams();
  const id = params.id;

  // Supplementary states
  const [transfers, setTransfers] = useState([]);
  //transferDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);

  //transferFrom & recStore states
  const [sectors, setSectors] = useState([]);
  const [toStores, setToStores] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [readLoading, setReadLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  const [details, setDetails] = useState(null);

  // Form States
  const [transferId, setTransferId] = useState('');
  const [transferFrom, setTransferFrom] = useState('');
  const [recHead, setRecHead] = useState('');
  const [recStore, setRecStore] = useState('');
  const [chalanNo, setChalanNo] = useState('');
  const [date, setDate] = useState('');
  const [unLoadBy, setUnLoadBy] = useState('');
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

  async function getSupplements() {
    try {
      // const transData = await new EggTransferService().getAll();
      const transData = await new EggTransferService().getTransferSecList();
      const proData = await new ProductService().getApproveProList();
      const secData = await new SectorService().getSecList();
      const secFData = await new SectorService().getSecList();

      const trans = transData?.map((etr) => ({
        // label: `(${etr?.trId}) ${etr?.fromStore}`,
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
  }, []);

  async function handleUpdate(e) {
    e.preventDefault();
    setLoading(true);
    const payload = {
      transferId,
      transferFrom,
      recHead,
      recStore,
      chalanNo,
      date: dayjs(date).format('YYYY-MM-DD'),
      unLoadBy,
      remarks,
      status,
      details: receiveList?.map((item) => ({
        productId: item?.productId || '',
        trQty: item?.trQty || 0,
        rQty: item?.rQty || 0,
        deviationQty: item?.deviationQty || 0,
        batchNo: item?.batchNo || '',
        note: item?.note || '',
      })),
      _method: 'PUT',
    };

    console.log('Payload check', payload);

    try {
      await new EggReceiveService().update(id, payload);

      const msg = 'Egg Receive Updated successfully!';
      setSuccess(msg);
      toast.success(msg);
      navigate('/old-egg-inventory/egg-receives');
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
    } finally {
      setLoading(false); // Stop loading regardless of success or failure
    }
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new EggReceiveService().getOne(id);

      setDetails(data);

      setTransferId(data?.eggTransfers?.id);
      setTransferFrom(data?.transferFrom?.id);
      setRecHead(data?.recHead);
      setRecStore(data?.recStore?.id);
      setChalanNo(data?.chalanNo);
      setDate(data?.date);
      setUnLoadBy(data?.unLoadBy);
      setRemarks(data?.remarks);
      setStatus(data?.status);
      const updatedReceiveList = data?.details?.map((receive) => ({
        ...receive,
        productId: receive?.product?.id || '',
      }));

      setReceiveList(updatedReceiveList || []);
      //setReceiveList(data?.details || []);
    } catch (err) {
      console.log(err);
    } finally {
      setReadLoading(false); // Stop loading after fetching data
    }
  }

  const addNewField = () => {
    setReceiveList([
      ...receiveList,
      {
        productId: '',
        trQty: '',
        rQty: '',
        deviationQty: '',
        batchNo: '',
        note: '',
      },
    ]);
  };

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

  useEffect(() => {
    getOne(id);
  }, []);

  // Calculate total quantity
  const totalQty = receiveList.reduce((sum, item) => {
    return sum + (parseFloat(item.rQty) || 0);
  }, 0);
  if (readLoading) return <Loading />;

  return (
    <form
      className='text-base text-slate-600 dark:text-slate-300'
      onSubmit={handleUpdate}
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

      <h4 className='my-2'>Update Egg Receive </h4>

      <div className='grid grid-cols-8 text-center gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Select
          label='Egg Transfers'
          placeholder='Egg Transfers'
          options={transfers}
          value={transferId}
          onChange={(e) => setTransferId(e.target.value)}
        />
        <Select
          label='Transfer From'
          options={sectors}
          value={transferFrom}
          onChange={(e) => setTransferFrom(e.target.value)}
          disabled={true}
        />
        <Select
          label='Rec Head'
          placeholder='Rec Head'
          options={[
            { label: 'Sales Point', value: 'Sales Point' },
            {
              label: 'Farm',
              value: 'Farm',
            },
          ]}
          value={recHead}
          onChange={(e) => setRecHead(e.target.value)}
          disabled={true}
        />
        <Select
          label='Rec Store'
          options={toStores}
          value={recStore}
          onChange={(e) => setRecStore(e.target.value)}
          disabled={true}
        />
        <Textinput
          label='Chalan No'
          placeholder='Chalan No'
          type='text'
          value={chalanNo}
          onChange={(e) => setChalanNo(e.target.value)}
        />
        <Textinput
          label='Rec Date'
          placeholder='Egg Receive Date'
          type='date'
          value={date}
          onChange={(e) => setDate(e.target.value)}
          disabled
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
        <Textarea
          label='Remarks'
          placeholder='Remarks here...'
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </div>

      <h4 className='my-2'>Add Items</h4>
      <div>
        <div className='p-4 border-[1px] border-primary-500 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-8 gap-2 text-white text-center bg-primary-500'>
          <div className='col-span-2'>Product</div>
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
            <div className='col-span-2'>
              {/* Product Selection using Select2 */}
              <Select2
                className='react-select'
                classNamePrefix='select'
                options={products}
                name='productId'
                value={products.find((p) => p.value === item.productId) || null}
                onChange={(selectedOption) => {
                  const updatedList = [...receiveList];
                  updatedList[i] = {
                    ...updatedList[i],
                    productId: selectedOption ? selectedOption.value : '',
                  };
                  setReceiveList(updatedList);
                }}
                isClearable
                //disabled={supLoading}
                isDisabled
              />
            </div>
            <div>
              <Textinput
                placeholder='T Qty'
                type='number'
                name='trQty'
                register={() => {}}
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
          </div>
        ))}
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

      {success ? (
        <Alert label={success} className='alert-success my-2' />
      ) : null}
      {error ? <Alert label={error} className='alert-danger my-2' /> : null}

      <div className='flex justify-end'>
        <Button className='my-2 btn-primary' type='submit' isLoading={loading}>
          Update
        </Button>
      </div>
    </form>
  );
};

export default EggReceiveUpdate;
