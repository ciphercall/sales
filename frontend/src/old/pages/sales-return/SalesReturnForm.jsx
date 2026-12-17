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

import { Link, useNavigate } from 'react-router-dom';
// Services

import ProductService from '@/services/ProductService.js';
import UnitService from '@/services/UnitService.js';
import SalesReturnService from '@/services/SalesReturnService.js';
import SalesOrderService from '@/services/SalesOrderService.js';
import DealerService from '@/services/DealerService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';

const SalesReturnForm = () => {
  // Supplementary states
  const [saleOrders, setSaleOrders] = useState([]);
  const [saleOrder, setSaleOrder] = useState(null);
  const [dealers, setDealers] = useState([]);

  //saleReturnDetails
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [units, setUnits] = useState([]);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // Form States
  const [saleId, setSaleId] = useState('');
  const [dealerId, setDealerId] = useState('');
  const [returnPurpose, setReturnPurpose] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  // const [returnDate, setReturnDate] = useState('');
  const [returnDate, setReturnDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [totalReturnAmount, setTotalReturnAmount] = useState('');
  const [discount, setDiscount] = useState('');
  const [note, setNote] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [returnList, setReturnList] = useState([
    {
      productId: '',
      unitId: '',
      tradePrice: '',
      salePrice: '',
      qty: '',
      rQty: '',
      // discount: '',
      note: '',
    },
  ]);

  const navigate = useNavigate();

  useEffect(() => {
    let localTotal = returnList.reduce(
      (acc, curr) => acc + parseFloat(curr?.rQty) * parseFloat(curr?.salePrice),
      0
    );
    if (!isNaN(localTotal)) {
      localTotal = Number(localTotal) - Number(discount);
      //setTotalReturnAmount(localTotal); // without round
      setTotalReturnAmount(Math.round(localTotal)); // round
    }
  }, [returnList, discount]);

  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const uniData = await new UnitService().getAll();
      const orderData = await new SalesOrderService().getReOrderList();
      //const dealData = await new DealerService().getDealList();
      const dealData = await new DealerService().getEggDealList();

      const optProducts = proData?.map((item, i) => ({
        label: item?.productName,
        value: item?.id || i,
        cateId: item?.category?.id,
      }));

      const unis = uniData?.map((uni) => ({
        label: uni?.name,
        value: uni?.id,
      }));

      const orders = orderData?.map((sr) => ({
        //label: sr?.saleId,
        label: `(${sr?.saleId}-${sr?.invoiceDate}) (${sr?.dealer?.dealerCode}) ${sr?.dealer?.tradeName}-${sr?.dealer?.phone}-${sr?.dealer?.zoneName} `,
        value: sr?.id,
      }));
      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
      }));

      setProducts(optProducts);
      setUnits(unis);
      setSaleOrders(orders);
      setDealers(deals);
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

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      const payload = {
        saleId,
        dealerId,
        returnPurpose,
        totalReturnAmount,
        discount,
        invoiceDate: dayjs(invoiceDate).format('YYYY-MM-DD'),
        // returnDate: dayjs(returnDate).format('YYYY-MM-DD'),
        returnDate,
        note,
        sales_return_details: returnList?.filter(
          (item) => item?.rQty && item.salePrice
        ),
      };

      //console.log('return List:', returnList);
      //console.log('Payload:', payload);

      await new SalesReturnService().create(payload);
      const msg = 'Sales Return created!';
      setSuccess(msg);
      toast.success(msg);
      navigate('/old-egg-sales/sales-returns');
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || 'Something went wrong!'
      );
      console.log(err);
    }
    setLoading(false);
  }

  //order data save to get return page
  const handleOrderSelect = async (e) => {
    const selectedSaleId = e.target.value;
    setSaleId(selectedSaleId);

    if (!selectedSaleId) {
      toast.error('Please select a valid Sales Order.');
      return;
    }

    try {
      const sale = await new SalesOrderService().getOrderById(selectedSaleId);
      console.log('Order Data:', sale);

      setDealerId(sale.dealer?.id || '');
      setInvoiceDate(sale?.invoiceDate);

      const detailOrderList = sale?.sales_details?.map((orderreturn) => ({
        ...orderreturn,
        productId: orderreturn?.product?.id || '',
        unitId: orderreturn?.unit?.id || '',
        unitName: orderreturn?.unit?.name || '',
        tradePrice: orderreturn?.tradePrice || '',
        salePrice: orderreturn?.salePrice || '',
        qty: orderreturn?.qty || '',
      }));

      setReturnList(detailOrderList || []);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || 'Failed to load order!'
      );
      console.error(err);
    }
  };

  // const removeField = (index) => {
  //   const newList = returnList.filter((item, i) => i !== index);
  //   setReturnList(newList);
  // };

  // const handleFieldChange = (e, index) => {
  //   const { name, value } = e.target;
  //   console.log(value); // Inspect value

  //   const newList = returnList.map((item, i) => {
  //     if (i === index) {
  //       return { ...item, [name]: value || '' };
  //     }
  //     return item;
  //   });

  //   setReturnList(newList);
  // };

  //with validation
  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;
    const newList = returnList.map((item, i) => {
      if (i === index) {
        if (name === 'rQty' && parseFloat(value) > parseFloat(item.qty)) {
          toast.error('Return quantity cannot be greater than sold quantity!');
          return { ...item, [name]: item.qty }; // Keep rQty as qty if exceeded
        }
        return { ...item, [name]: value };
      }
      return item;
    });
    setReturnList(newList);
  };

  return (
    <form
      className='text-base text-slate-600 dark:text-slate-300'
      onSubmit={handleCreate}
    >
      <div className='flex justify-end'>
        <Link to='/old-egg-sales/sales-returns'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>
      <h4 className=''>Create Sales Return</h4>
      <div className='grid grid-cols-6  gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        {/* <div>
          <Select
            label='Select O ID'
            placeholder='Sales Order'
            options={saleOrders}
            value={saleId}
            onChange={handleOrderSelect}
            required
          />
        </div> */}
        <div className=''>
          <label className='form-label'>Select Order ID</label>
          <Select2
            className='react-select'
            classNamePrefix='select'
            placeholder='Select Order ID'
            options={saleOrders}
            value={saleOrders.find((item) => item.value === saleId) || null}
            onChange={(selectedOption) => {
              setSaleOrder(selectedOption);
              handleOrderSelect({
                target: { value: selectedOption?.value },
              });
            }}
            isSearchable={true}
          />
        </div>
        <div className=''>
          <label className='form-label'>Dealer</label>
          <Select2
            className='react-select'
            classNamePrefix='select'
            placeholder='Dealer'
            options={dealers}
            value={dealers.find((d) => d.value === dealerId)}
            onChange={(selectedOption) => {
              setDealerId(selectedOption ? selectedOption.value : '');
            }}
            isClearable
            //disabled={supLoading}
            isDisabled={true}
            required
          />
        </div>
        <Textinput
          label='Return Purpose'
          placeholder='Return Purpose'
          type='text'
          value={returnPurpose}
          onChange={(e) => setReturnPurpose(e.target.value)}
          required
        />
        <Textinput
          label='Invoice Date'
          placeholder='Invoice Date'
          type='date'
          value={invoiceDate}
          onChange={(e) => setInvoiceDate(e.target.value)}
          required
          readonly
        />
        <Textinput
          label='Return Date'
          placeholder='Return Date'
          type='date'
          value={returnDate}
          // onChange={(e) => setReturnDate(e.target.value)}
          required
        />
        <Textarea
          label='Note'
          placeholder='Note'
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <h4 className='my-2'>Add Return Items</h4>
      <div>
        <div className='p-4 border-[1px] border-primary-500 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-10 gap-2 text-white text-center bg-primary-500'>
          <div className='col-span-2'>Product</div>
          <div className=''>Unit</div>
          <div className=''>Tr Price</div>
          <div className=''>S Price</div>
          <div className=''>S Qty</div>
          <div className=''>R Qty</div>
          {/* <div className=''>Discount</div> */}
          <div className=''>Tl Price</div>
          <div className=''>Note</div>
        </div>

        {returnList.map((item, i) => (
          <div
            className='p-2 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 lg:grid-cols-10 gap-2 border-b-[1px] border-primary-500'
            key={i}
          >
            <div className='col-span-2'>
              <Select2
                className='react-select'
                classNamePrefix='select'
                options={products}
                name='productId'
                value={products.find((p) => p.value === item.productId) || null}
                onChange={(selectedOption) => {
                  const updatedList = [...returnList];
                  updatedList[i] = {
                    ...updatedList[i],
                    productId: selectedOption ? selectedOption.value : '',
                  };
                  setReturnList(updatedList);
                }}
                isClearable
                //disabled={supLoading}
                isDisabled={true}
                required
              />
            </div>
            <div>
              {/* <Select
                options={units}
                placeholder='Unit'
                name='unitId'
                register={() => {}}
                dataIndex={i}
                value={item.unitId}
                onChange={(e) => handleFieldChange(e, i)}
                disabled={supLoading}
                required
              /> */}
              <Textinput
                placeholder='Unit'
                type='text'
                // name='unitId'
                name='unitName'
                register={() => {}}
                dataIndex={i}
                // value={item.unitId}
                value={item?.unitName}
                onChange={(e) => handleFieldChange(e, i)}
                required
                readonly
              />
            </div>
            <div>
              <Textinput
                placeholder='Tr Price'
                type='number'
                name='tradePrice'
                register={() => {}}
                value={item.tradePrice}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                readonly
                required
              />
            </div>
            <div>
              <Textinput
                placeholder='S Price'
                type='number'
                name='salePrice'
                register={() => {}}
                value={item.salePrice}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                readonly
                required
              />
            </div>
            <div>
              <Textinput
                placeholder='S Qty'
                type='number'
                name='qty'
                register={() => {}}
                value={item.qty}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
                required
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
              />
            </div>
            {/* <div>
              <Textinput
                placeholder='Discount'
                type='number'
                name='discount'
                register={() => {}}
                value={item.discount}
                dataIndex={i}
                onChange={(e) => handleFieldChange(e, i)}
              />
            </div> */}
            <div>
              <Textinput
                placeholder='Tl Price'
                name='totalPrice'
                register={() => {}}
                value={item?.salePrice * item?.rQty}
                dataIndex={i}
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
      </div>
      <br></br>
      <div className='flex justify-end gap-4'>
        <div className=''>
          <Textinput
            label='Discount(Received)'
            placeholder='Discount'
            type='text'
            value={discount}
            onChange={(e) => setDiscount(e.target.value)}
            // required
          />
          <Textinput
            label='Total Return Amount'
            placeholder='Total Return Amount'
            type='text'
            className='font-bold text-xl'
            value={totalReturnAmount}
            readonly
          />
        </div>
      </div>
      {success ? (
        <Alert label={success} className='alert-success my-2' />
      ) : null}
      {error ? <Alert label={error} className='alert-danger my-2' /> : null}

      <div className='flex justify-end'>
        <Button className='my-2 btn-primary' type='submit' isLoading={loading}>
          Create sales Return
        </Button>
      </div>
    </form>
  );
};

export default SalesReturnForm;
