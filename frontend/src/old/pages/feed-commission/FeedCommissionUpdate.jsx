import React, { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import Select2 from 'react-select';
import Alert from '@/old/components/ui/Alert.jsx';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { handleSidebarCollapsed } from '@/store/layout.js';
import SalesOrderService from '@/services/SalesOrderService.js';
import DealerService from '@/services/DealerService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel } from '@/services/SectorService.js';
import CategoryService from '@/services/CategoryService.js';
import ProductService from '@/services/ProductService.js';
import SalesDraftService from '@/services/SalesDraftService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';
import SubCategoryService from '@/services/SubCategoryService.js';
import CompanyService from '@/services/CompanyService.js';
import FeedCommissionService from '@/services/FeedCommissionService.js';
import ZoneService from '@/services/ZoneService.js';

const FeedCommissionUpdate = () => {
  const params = useParams();
  const { id } = params;
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState('');

  const [commissions, setCommissions] = useState([
    { label: 'Individual Dealer', value: 1 },
    { label: 'Zone', value: 2 },
    { label: 'Dealer Type', value: 3 },
  ]);
  const [zones, setZones] = useState([
    { label: 'Zone A', value: 1 },
    { label: 'Zone B', value: 2 },
    { label: 'Zone C', value: 3 },
    { label: 'Zone D', value: 4 },
  ]);
  const [dealertypes, setDealerTypes] = useState([
    { label: 'Dealer A', value: 0 },
    { label: 'Dealer B', value: 1 },
    { label: 'Dealer C', value: 2 },
  ]);
  const [commissionId, setCommissionId] = useState('');
  const [commissionDate, setCommissionDate] = useState('');
  const [commissionData, setCommissionData] = useState(null);
  const [note, setNote] = useState('');
  const [sectors, setSectors] = useState([]);
  const [products, setProducts] = useState([]);
  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState('');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [supLoading, setSupLoading] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [saleCategoryId, setSaleCategoryId] = useState('');
  const [dealerId, setDealerId] = useState('');
  const [salesPointId, setSalesPointId] = useState('');
  const [sector, setSector] = useState(null);
  const [zoneId, setZoneId] = useState('');
  const [dealerTypeId, setDealerTypeId] = useState('');

  const [orderList, setOrderList] = useState([
    {
      productId: '',
      productBasePrice: '',
      generalCommissionPercentagePerBag: '',
      cashIncentivePerBag: '',
      monthlyTargetQuantity: '',
      monthlyTargetPerBagCashAmount: '',
      yearlyTargetQuantity: '',
      yearlyTargetPerBagCashAmount: '',
      perBagTransportDiscountAmount: '',
      specialTargetQuantity: '',
      specialTargetPerBagCashAmount: '',
      incentiveCashBack: '',
    },
  ]);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchCommissionData = async () => {
      const data = await new FeedCommissionService().getOne(id);
      setCommissionData(data);
    };
    fetchCommissionData();
  }, [id]);

  console.log('commission data', commissionData);

  useEffect(() => {
    const getProductData = async () => {
      const productWithStock =
        await new ProductService().getFeedProductsWithStock(
          parseInt(childCategoryId),
          sector.value
        );
      const productOptions = productWithStock?.data?.map((item) => ({
        label: `${item.productName} (${item.closingBalance})`,
        value: item?.id,
        stock: item.closingBalance,
      }));
      setProducts(productOptions);
    };
    if (childCategoryId && sector) {
      getProductData();
    }
  }, [childCategoryId, sector]);

  useEffect(() => {
    const getZoneData = async () => {
      const zones = await new ZoneService().getAll();
      const zoneOptions = zones?.map((item) => ({
        label: `${item.zoneName}`,
        value: item?.id,
      }));
      setZones(zoneOptions);
      console.log('zoneOptions', zoneOptions);
    };
    if (commissionId === 2) {
      getZoneData();
    }
  }, [commissionId]);

  async function getSupplements() {
    try {
      const dealData = await new DealerService().getFeedDealList();
      const comData = await new CompanyService().getAll();
      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();
      const secData = await new SectorService().getSalesPointList();

      const coms = comData?.map((com) => ({
        label: com?.nameEn,
        value: com?.id,
      }));
      const deals = dealData?.map((del) => ({
        label: `${del?.tradeName} (${del?.dealerCode})`,
        value: del?.id,
        address: del?.address,
      }));
      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));
      const subs = subData?.map((sub) => ({
        label: sub?.subCategoryName,
        value: sub?.id,
        cateId: sub?.category?.id,
      }));
      const chils = chiData?.map((chi) => ({
        label: chi?.childCategoryName,
        value: chi?.id,
        subCateId: chi?.subCategory?.id,
      }));
      const secs = secData?.map((sec) => ({
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      setSectors(secs);
      setSalesCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
      setDealers(deals);
      setCompanies(coms);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getSupplements();
    dispatch(handleSidebarCollapsed(true));
    setIsDarkMode(
      window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
    );
    return () => {
      dispatch(handleSidebarCollapsed(false));
    };
  }, []);

  const addNewField = () => {
    setOrderList([
      ...orderList,
      {
        productId: '',
        generalCommissionPercentagePerBag: '',
        cashIncentivePerBag: '',
        monthlyTargetQuantity: '',
        monthlyTargetPerBagCashAmount: '',
        yearlyTargetQuantity: '',
        yearlyTargetPerBagCashAmount: '',
        perBagTransportDiscountAmount: '',
        specialTargetQuantity: '',
        specialTargetPerBagCashAmount: '',
        incentiveCashBack: '',
      },
    ]);
  };

  const calculateTotalAmount = (item) => {
    const basePrice = parseFloat(item.productBasePrice) || 0;
    const commissionPercentage =
      parseFloat(item.generalCommissionPercentagePerBag) || 0;
    const cashIncentive = parseFloat(item.cashIncentivePerBag) || 0;
    const transportDiscount =
      parseFloat(item.perBagTransportDiscountAmount) || 0;
    const incentiveCashBack = parseFloat(item.incentiveCashBack) || 0;

    const totalAmount =
    (basePrice+ incentiveCashBack)-
      (basePrice * commissionPercentage) / 100 -
      cashIncentive -
      transportDiscount;

    return totalAmount.toFixed(2);
  };

  const handleFieldChange = (e, index) => {
    const { name, value } = e.target;
    const newList = [...orderList];
    newList[index] = { ...newList[index], [name]: value };
    newList[index].totalAmount = calculateTotalAmount(newList[index]);
    setOrderList(newList);
  };

  const removeField = (index) => {
    const newList = orderList.filter((item, i) => i !== index);
    setOrderList(newList);
  };

  const handleProductChange = async (selectedOption, index) => {
    const newList = [...orderList];
    newList[index].productId = selectedOption ? selectedOption.value : '';

    if (selectedOption) {
      try {
        const productDetails = await new ProductService().getOne(
          selectedOption.value
        );
        newList[index].productBasePrice = Number(productDetails.basePrice);
        newList[index].totalAmount = calculateTotalAmount(newList[index]);
      } catch (err) {
        console.error('Error fetching product details:', err);
      }
    } else {
      newList[index].productBasePrice = 0;
    }

    setOrderList(newList);
  };

  const getAvailableProducts = (index) => {
    const selectedProductIds = orderList
      .map((item, i) => (i !== index ? item.productId : null))
      .filter(Boolean);
    return products.filter(
      (product) => !selectedProductIds.includes(product.value)
    );
  };

  const renderTotalAmountField = (item, index) => {
    return (
      <div className='w-[8%]'>
        <Textinput
          placeholder='Total Amount'
          type='number'
          name='totalAmount'
          value={item.totalAmount}
          readOnly
          register={() => {}}
        />
      </div>
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const payload = new FormData();
      payload.append('fields[0][companyId]', Number(companyId));
      payload.append('fields[0][commissionDate]', commissionDate);
      payload.append('fields[0][commissionType]', parseInt(commissionId));
      if (dealerId) {
        payload.append('fields[0][dealerId]', Number(dealerId));
      }
      if (dealerTypeId) {
        payload.append('fields[0][categoryId]', Number(dealerTypeId));
      }
      if (zoneId) {
        payload.append('fields[0][zoneId]', Number(zoneId));
      }
      payload.append('fields[0][note]', note);

      orderList.forEach((item, index) => {
        payload.append(
          `fields[0][products][${index}][productId]`,
          item.productId
        );
        payload.append(
          `fields[0][products][${index}][generalCommissionPercentagePerBag]`,
          item.generalCommissionPercentagePerBag
        );
        payload.append(
          `fields[0][products][${index}][cashIncentivePerBag]`,
          item.cashIncentivePerBag
        );
        payload.append(
          `fields[0][products][${index}][monthlyTargetQuantity]`,
          item.monthlyTargetQuantity
        );
        payload.append(
          `fields[0][products][${index}][monthlyTargetPerBagCashAmount]`,
          item.monthlyTargetPerBagCashAmount
        );
        payload.append(
          `fields[0][products][${index}][yearlyTargetQuantity]`,
          item.yearlyTargetQuantity
        );
        payload.append(
          `fields[0][products][${index}][yearlyTargetPerBagCashAmount]`,
          item.yearlyTargetPerBagCashAmount
        );
        payload.append(
          `fields[0][products][${index}][perBagTransportDiscountAmount]`,
          item.perBagTransportDiscountAmount
        );
        payload.append(
          `fields[0][products][${index}][specialTargetQuantity]`,
          item.specialTargetQuantity
        );
        payload.append(
          `fields[0][products][${index}][specialTargetPerBagCashAmount]`,
          item.specialTargetPerBagCashAmount
        );
        payload.append(
          `fields[0][products][${index}][incentiveCashBack]`,
          item.incentiveCashBack
        );
      });

      await new FeedCommissionService().create(payload);

      setSuccess('Commission created successfully!');
      toast.success('Commission created successfully!');
      navigate('/old-feed-sales/feed-commission-index');
    } catch (err) {
      console.error('Error creating commission:', err);
      setError('An error occurred while creating the commission.');
      toast.error('An error occurred while creating the commission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='content-box'>
      <form
        className='text-base text-slate-600 dark:text-slate-300'
        onSubmit={handleSubmit}
      >
        <div className='flex justify-end'>
          <Link to='/old-feed-sales/feed-commission-index'>
            <Button
              text='Back'
              icon='heroicons:arrow-left'
              className='btn-sm bg-primary-500 '
            />
          </Link>
        </div>
        <h4 className=''>Update Feed Commission</h4>
        <div className='min-h-screen flex flex-col'>
          <div className='bg-white dark:bg-[#0F172A] p-4 shadow flex justify-between items-center'>
            <div className='w-full flex flex-col md:flex-row gap-x-6 gap-y-4'>
              <div className='p-4 flex flex-col gap-2 md:w-[100%] border-[1px] rounded  border-primary-500'>
                <div className='grid grid-cols-1 md:grid-cols-4 gap-4 mt-2'>
                  <div className=''>
                    <label className='form-label'>Company</label>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      placeholder='Select Company'
                      options={companies}
                      value={companies.find((c) => c.value === companyId)}
                      onChange={(selected) => setCompanyId(selected?.value)}
                      required
                    />
                  </div>
                  <div className='z-10'>
                    <label className='form-label'>Sales Point</label>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      placeholder='Sales point'
                      options={sectors}
                      value={sector}
                      onChange={(selected) => {
                        setSector(selected);
                        setSalesPointId(selected?.value);
                      }}
                      isDisabled={supLoading}
                      required
                    />
                  </div>
                  <div className=''>
                    <label className='form-label'>Commission Type</label>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      placeholder='Select Commission'
                      options={commissions}
                      value={commissions.find((c) => c.value === commissionId)}
                      onChange={(selected) => setCommissionId(selected?.value)}
                      required
                    />
                  </div>
                  {commissionId === 1 && (
                    <div className=''>
                      <label className='form-label'>Dealer</label>
                      <Select2
                        className='react-select'
                        classNamePrefix='select'
                        placeholder='Select Dealer'
                        options={dealers}
                        value={dealers.find((d) => d.value === dealerId)}
                        onChange={(selected) => setDealerId(selected?.value)}
                        required
                      />
                    </div>
                  )}
                  {commissionId === 2 && (
                    <div className=''>
                      <label className='form-label'>Zone</label>
                      <Select2
                        className='react-select'
                        classNamePrefix='select'
                        placeholder='Select Zone'
                        options={zones}
                        value={zones.find((d) => d.value === zoneId)}
                        onChange={(selected) => setZoneId(selected?.value)}
                        required
                      />
                    </div>
                  )}
                  {commissionId === 3 && (
                    <div className=''>
                      <label className='form-label'>Dealer Type</label>
                      <Select2
                        className='react-select'
                        classNamePrefix='select'
                        placeholder='Select Dealer Type'
                        options={dealertypes}
                        value={dealertypes.find(
                          (d) => d.value === dealerTypeId
                        )}
                        onChange={(selected) =>
                          setDealerTypeId(selected?.value)
                        }
                        required
                      />
                    </div>
                  )}
                  <Textinput
                    label='Commission Date'
                    placeholder='Commission Date'
                    type='date'
                    value={commissionDate}
                    onChange={(e) => setCommissionDate(e.target.value)}
                    required
                    register={() => {}}
                  />
                  <Select
                    label='Category'
                    placeholder='Sale Categories'
                    options={salescategories}
                    value={saleCategoryId}
                    onChange={(e) => setSaleCategoryId(e.target.value)}
                  />
                  <Select
                    label='SubCategory'
                    placeholder='SubCategory'
                    options={subcategories?.filter(
                      (sub) => sub?.cateId === parseInt(saleCategoryId)
                    )}
                    value={subCategoryId}
                    onChange={(e) => setSubCategoryId(e.target.value)}
                  />
                  <Select
                    label='ChildCategory'
                    placeholder='ChildCategory'
                    options={childcategories?.filter(
                      (chi) => chi?.subCateId === parseInt(subCategoryId)
                    )}
                    value={childCategoryId}
                    onChange={(e) => setChildCategoryId(e.target.value)}
                  />
                  <Textarea
                    label='Note'
                    placeholder='Note'
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>

          <h5 className='my-2'>Add Items</h5>
          <div>
            <div className=' text-sm border-[1px] border-primary-500 flex  text-white text-center bg-primary-500 w-full'>
              <div className='w-[17%] text-center'>
                <p className='border-b border-r py-1'>General Commission</p>
                <div className='flex items-center w-full'>
                  <p className='flex-1 border-r py-1'>Product</p>
                  <p className='flex-1 border-r py-1'>%</p>
                </div>
              </div>
              <div className='w-[8%] text-center'>
                <p className='border-b border-r py-1'>C Incentive</p>
                <p className='border-r py-1'>Taka</p>
              </div>

              <div className='w-[17%] text-center'>
                <p className='border-b border-r py-1'>Monthly Incentive</p>
                <div className='flex items-center w-full'>
                  <p className='flex-1 border-r py-1'>Target</p>
                  <p className='flex-1 border-r py-1'>Taka</p>
                </div>
              </div>
              <div className='w-[17%] text-center'>
                <p className='border-b border-r py-1'>Special Incentive</p>
                <div className='flex items-center w-full'>
                  <p className='flex-1 border-r py-1'>Target</p>
                  <p className='flex-1 border-r py-1'>Taka</p>
                </div>
              </div>
              <div className='w-[17%] text-center'>
                <p className='border-b border-r py-1'>Yearly Incentive</p>
                <div className='flex items-center w-full'>
                  <p className='flex-1 border-r py-1'>Target</p>
                  <p className='flex-1 border-r py-1'>Taka</p>
                </div>
              </div>
              <div className='w-[8%] text-center'>
                <p className='border-b border-r py-1'>Transport</p>
                <p className='border-r py-1'>Taka</p>
              </div>
              <div className='w-[8%] text-center'>
                <p className='border-b border-r py-1'>I Cashback</p>
                <p className='border-r py-1'>Taka</p>
              </div>
              <div className='w-[8%] text-center'>
                <p className='border-b py-1'>Total</p>
                <p className='py-1'>Taka</p>
              </div>

              {/* <div className="">Commission(%)</div>
              <div className="">Cash Incentive</div>
              <div className="">T.Quantity (monthly)</div>
              <div className="">T.Cash (monthly)</div>
              <div className="">T.Quantity (yearly)</div>
              <div className="">T.Cash (yearly)</div>
              <div className="">Transport Discount</div>
              <div className="">S.T.Quantity</div>
              <div className="">S.T.Cash </div>
              <div className="">Incentive Cashback</div> */}
              {/* <div className="">T.Amount</div> */}
            </div>
            {orderList.map((item, i) => (
              <div
                key={i}
                className='border-[1px] border-primary-500 pb-1 px-1'
              >
                <div className='pt-2 flex gap-2 w-full'>
                  <div className='w-[8%]'>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      options={getAvailableProducts(i)}
                      name='productId'
                      value={
                        products.find((p) => p.value === item.productId) || null
                      }
                      onChange={(selectedOption) =>
                        handleProductChange(selectedOption, i)
                      }
                      required
                      isClearable
                      disabled={supLoading}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Commission (%)'
                      type='number'
                      name='generalCommissionPercentagePerBag'
                      defaultValue={item.generalCommissionPercentagePerBag}
                      onChange={(e) => handleFieldChange(e, i)}
                      register={() => {}}
                      required
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Cash Incentive'
                      type='number'
                      name='cashIncentivePerBag'
                      value={item.cashIncentivePerBag}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Monthly Target Quantity'
                      type='number'
                      name='monthlyTargetQuantity'
                      value={item.monthlyTargetQuantity}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Monthly Target Cash'
                      type='number'
                      name='monthlyTargetPerBagCashAmount'
                      value={item.monthlyTargetPerBagCashAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Special Target Quantity'
                      type='number'
                      name='specialTargetQuantity'
                      value={item.specialTargetQuantity}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Special Target Cash'
                      type='number'
                      name='specialTargetPerBagCashAmount'
                      value={item.specialTargetPerBagCashAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Yearly Target Quantity'
                      type='number'
                      name='yearlyTargetQuantity'
                      value={item.yearlyTargetQuantity}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Yearly Target Cash'
                      type='number'
                      name='yearlyTargetPerBagCashAmount'
                      value={item.yearlyTargetPerBagCashAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Transport Discount'
                      type='number'
                      name='perBagTransportDiscountAmount'
                      value={item.perBagTransportDiscountAmount}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>

                  <div className='w-[8%]'>
                    <Textinput
                      placeholder='Incentive Cashback'
                      type='number'
                      name='incentiveCashBack'
                      value={item.incentiveCashBack}
                      onChange={(e) => handleFieldChange(e, i)}
                      required
                      register={() => {}}
                    />
                  </div>
                  {renderTotalAmountField(item, i)}
                </div>
                <div className='pt-1'>
                  <Button
                    onClick={() => removeField(i)}
                    text='Delete'
                    className='btn-sm btn-danger-500 bg-danger-500'
                  />
                </div>
              </div>
            ))}
            <Button
              className='btn-sm btn-success-500 bg-success-700 mt-2'
              text='Add Item'
              onClick={addNewField}
            />
          </div>

          {success && <Alert label={success} className='alert-success my-2' />}
          {error && <Alert label={error} className='alert-danger my-2' />}

          <div className='flex justify-end gap-2'>
            <Button
              className='my-2 btn-primary'
              type='submit'
              isLoading={loading}
              // disabled={true}
            >
              Create Commission
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default FeedCommissionUpdate;
