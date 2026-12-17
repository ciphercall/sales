import React, { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import Card from '@/old/components/ui/Card.jsx';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import Select2 from 'react-select';
import ProductService from '@/services/ProductService.js';
import FarmEggProductionService from '@/services/FarmEggProductionService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel } from '@/services/SectorService.js';
import FlockService from '@/services/FlockService.js';
import CategoryService from '@/services/CategoryService.js';
import SubCategoryService from '@/services/SubCategoryService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import dayjs from 'dayjs';

const FarmEggProductionForm = () => {
  const [rows, setRows] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');
  const [flocks, setFlocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [theme, setTheme] = useState('light'); // Manage theme here

  const [flockId, setFlockId] = useState('');
  //const [date, setDate] = useState('');
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [note, setNote] = useState('');
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubCategories] = useState([]);
  const [categoryId, setCategoryId] = useState('');
  const [subCategoryId, setSubCategoryId] = useState('');
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    const getSupplements = async () => {
      try {
        const secData = await new SectorService().getFarmList();
        const chiData = await new ChildCategoryService().getAll();
        //console.log('Child Categories:', chiData);

        const flockData = await new FlockService().getAll();

        const cateData = await new CategoryService().getCateList();
        const subData = await new SubCategoryService().getAll();

        setFlocks(
          flockData?.map((flc) => ({
            label: flc?.flockName,
            value: flc?.id,
          }))
        );

        setCategories(
          cateData?.map((cat) => ({
            label: cat?.name,
            value: cat?.id,
          }))
        );
        setSubCategories(
          subData?.map((sub) => ({
            label: sub?.subCategoryName,
            value: sub?.id,
            cateId: sub?.category?.id,
          }))
        );

        setChildCategories(
          chiData?.map((chi) => ({
            label: chi?.childCategoryName,
            value: chi?.id,
            subCateId: chi?.subCategory?.id,
          }))
        );
        setSectors(
          secData?.map((sec) => ({
            // label: `${sec?.name} (${
            //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
            // })`,
            label: sectorLabel(sec),
            value: sec?.id,
          }))
        );
      } catch (err) {
        console.log(err);
      }
    };

    getSupplements();
  }, []);

  const handleCategoryChange = (e) => {
    setCategoryId(e.target.value);
    setSubCategoryId('');
    setChildCategoryId('');
    setRows([]);
  };

  const handleSubCategoryChange = (e) => {
    setSubCategoryId(e.target.value);
    setChildCategoryId('');
    setRows([]);
    // console.log('Subcategory ID:', e.target.value);
  };

  // const handleChildCategoryChange = async (selectedOption) => {
  //   setChildCategoryId(selectedOption);

  //   try {
  //     const productData = await new ProductService().getProductsByChildCategory(
  //       selectedOption.value
  //     );
  //     setRows(
  //       productData.map((product) => ({
  //         productId: product.id,
  //         productName: product.productName,
  //         qty: '',
  //         closingBalance: '',
  //         lockquantity: '',
  //       }))
  //     );
  //   } catch (err) {
  //     console.log('Error fetching products:', err);
  //   }
  // };

  const handleChildCategoryChange = async (selectedOption) => {
    setChildCategoryId(selectedOption);

    if (!sector) {
      setValMsgs((prev) => ({ ...prev, sector: 'Sector is required' }));
      return;
    }

    try {
      const productData = await new ProductService().getProductsByChildCategory(
        selectedOption.value,
        sector.value
      );
      setRows(
        productData.map((product) => ({
          productId: product.id,
          productName: product.productName,
          qty: '',
          closingBalance: product.closingBalance || 0,
          lockquantity: product.lockquantity || 0,
        }))
      );
    } catch (err) {
      console.log('Error fetching products:', err);
    }
  };

  const handleRemoveRow = (index) => {
    const updatedRows = rows.filter((_, rowIndex) => rowIndex !== index);
    setRows(updatedRows);
  };

  const validateFields = () => {
    const errors = {};

    if (!sector) errors.sector = 'Sector is required';
    if (!flockId) errors.flockId = 'Flock is required';
    if (!date) errors.date = 'Date is required';
    if (!childCategoryId) errors.childCategoryId = 'Child Category is required';

    rows.forEach((row, index) => {
      if (!row.qty) {
        errors[`qty-${index}`] = 'Quantity is required';
      }
    });

    return errors;
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);

    const errors = validateFields();

    if (Object.keys(errors).length > 0) {
      setValMsgs(errors);
      setLoading(false);
      return;
    }

    try {
      const payload = new FormData();
      payload.append('sectorId', sector?.value);
      payload.append('flockId', flockId);
      payload.append('date', date);
      payload.append('note', note);

      rows.forEach((row, index) => {
        payload.append(`rows[${index}][productId]`, row.productId);
        payload.append(`rows[${index}][qty]`, row.qty);
      });

      await new FarmEggProductionService().create(payload);
      toast.success('Egg Production added!');
      navigate('/old-egg-inventory/farm-productions');
      resetFormFields();
    } catch (err) {
      console.log(err);
      toast.error('Something went wrong');
    }
    setLoading(false);
  };

  const resetFormFields = () => {
    setCategoryId('');
    setSubCategoryId('');
    setChildCategoryId('');
    setFlockId('');
    setDate('');
    setNote('');
    setRows([]);
    setValMsgs({});
  };

  const handleRowChange = (index, field, value) => {
    const updatedRows = [...rows];
    updatedRows[index][field] = value;
    setRows(updatedRows);
  };
  useEffect(() => {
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

  const totalProductionQty = rows.reduce(
    (sum, row) => sum + Number(row.qty || 0),
    0
  );

  return (
    <div className='w-full'>
      <div className='flex justify-end my-2 gap-4'>
        <Link to='/old-egg-inventory/farm-productions'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500'
          />
        </Link>
      </div>
      <Card title='Create Farm Egg Production'>
        <div className='content-box'>
          <form onSubmit={handleCreate}>
            <div className='min-h-screen flex flex-col'>
              <div className='bg-white dark:bg-[#0F172A] p-4 shadow flex justify-between items-center'>
                <div className='w-full flex flex-col md:flex-row gap-x-6 gap-y-4'>
                  <div className='p-4 flex flex-col gap-2 md:w-[45%] border-[1px] rounded  border-primary-500'>
                    <div className='grid grid-cols-2 gap-2'>
                      <div className='w-full'>
                        <label className='form-label'>Sector</label>
                        <Select2
                          className='react-select'
                          classNamePrefix='select'
                          options={sectors}
                          value={sector}
                          onChange={setSector}
                        />
                        {valMsgs.sector && (
                          <span className='text-red-500 error-text'>
                            {valMsgs.sector}
                          </span>
                        )}
                      </div>
                      <div className='w-full'>
                        <label className='form-label'>Flock</label>
                        <Select
                          placeholder='Select Flock'
                          options={flocks}
                          value={flockId}
                          onChange={(e) => setFlockId(e.target.value)}
                        />
                        {valMsgs.flockId && (
                          <span className='text-red-500 error-text'>
                            {valMsgs.flockId}
                          </span>
                        )}
                      </div>
                      <div className='w-full'>
                        <label className='form-label mb-0'>Date</label>
                        <Textinput
                          placeholder='mm/dd/yyyy'
                          type='date'
                          value={date}
                          //onChange={(e) => setDate(e.target.value)}
                          required
                        />
                        {valMsgs.date && (
                          <span className='text-red-500 error-text'>
                            {valMsgs.date}
                          </span>
                        )}
                      </div>
                      <div className='w-full'>
                        <label className='form-label mb-0'>Category</label>
                        <Select
                          options={categories}
                          value={categoryId}
                          onChange={handleCategoryChange}
                        />
                      </div>
                      <div className='w-full'>
                        <label className='form-label mb-0'>SubCategory</label>
                        <Select
                          options={subcategories.filter(
                            (sub) => sub.cateId === parseInt(categoryId)
                          )}
                          value={subCategoryId}
                          onChange={handleSubCategoryChange}
                        />
                      </div>
                      <div className='w-full'>
                        <label className='form-label mb-0'>
                          Child Category
                        </label>
                        <Select2
                          className='react-select'
                          classNamePrefix='select'
                          options={childCategories.filter(
                            (child) =>
                              child.subCateId === parseInt(subCategoryId)
                          )}
                          value={childCategoryId}
                          onChange={handleChildCategoryChange}
                        />
                      </div>
                      <div className='w-full'>
                        <label className='form-label mb-0'>Note</label>
                        <Textarea
                          placeholder='Note Details here'
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className='p-4 flex flex-col gap-2 md:w-[55%] border-[1px] rounded  border-primary-500'>
                    <div className='p-5'>
                      <div className='grid grid-cols-5 text-blue-500 text-center font-semibold mb-2 sticky top-0  z-10'>
                        <div>Product Name</div>
                        <div>Production Qty</div>
                        <div>Unit Stock</div>
                        <div>Lock Qty</div>
                        <div>Action</div>
                      </div>
                      <ul>
                        {rows.map((row, index) => (
                          <li
                            key={index}
                            className='flex justify-between items-start py-3 border-b border-gray-600'
                          >
                            <div className='grid md:grid-cols-5 grid-cols-1 gap-3 w-full'>
                              <span className='text-sm'>{row.productName}</span>

                              <div className='flex flex-col'>
                                <Textinput
                                  className='h-8 text-sm'
                                  placeholder='Qty'
                                  type='text'
                                  value={row.qty}
                                  onChange={(e) =>
                                    handleRowChange(
                                      index,
                                      'qty',
                                      e.target.value
                                    )
                                  }
                                />
                                {valMsgs[`qty-${index}`] && (
                                  <span className='error-text text-red-500'>
                                    {valMsgs[`qty-${index}`]}
                                  </span>
                                )}
                              </div>
                              <div className='flex flex-col'>
                                <Textinput
                                  className='h-8 text-sm'
                                  placeholder='Stock'
                                  type='text'
                                  value={row.closingBalance}
                                  disabled
                                />
                              </div>
                              <div className='flex flex-col'>
                                <Textinput
                                  className='h-8 text-sm'
                                  placeholder='Stock'
                                  type='text'
                                  value={row.lockquantity}
                                  disabled
                                />
                              </div>
                              <div className='flex flex-col items-center'>
                                <Button
                                  className='btn-xs bg-red-500 hover:bg-red-600 text-white font-semibold px-2 py-1 rounded'
                                  icon='heroicons-outline:trash'
                                  onClick={() => handleRemoveRow(index)}
                                />
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      {/* <div className='flex justify-start font-semibold text-blue-500 mt-4'>
                        Total Production Qty: {totalProductionQty}
                      </div> */}
                      <div className='flex justify-start font-semibold text-white-500 mt-4'>
                        Total Production Qty:{' '}
                        <span className='text-white'>
                          {' '}
                          {totalProductionQty}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className='flex justify-end my-2'>
                <Button
                  text='Submit'
                  isLoading={loading}
                  disabled={loading}
                  className='btn-dark btn-sm'
                  type='submit'
                />
              </div>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
};

export default FarmEggProductionForm;
