import React, { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Fileinput from '@/old/components/ui/Fileinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import Card from '@/old/components/ui/Card.jsx';
import Icon from '@/old/components/ui/Icon.jsx';
import { toast } from 'react-toastify';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '@/old/components/ui/Alert.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import ProductService from '@/services/ProductService.js';
import CategoryService from '@/services/CategoryService.js';
import DailyPriceService from '@/services/DailyPriceService.js';
import DailyPriceHistoryService from '@/services/DailyPriceHistoryService.js';
import Select2 from 'react-select';
import ChildCategoryService from '@/services/ChildCategoryService.js';
import SubCategoryService from '@/services/SubCategoryService.js';
import { getErrorMessage } from "@/lib/errorEnvelope";
const DailyPriceForm = () => {
  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);

  const [categories, setCategories] = useState([]);

  const [childcategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');
  const [subcategories, setSubCategories] = useState([]);
  const [subCategoryId, setSubCategoryId] = useState('');
  // UX
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  // flow
  const [flow, setFlow] = useState('');

  const [productId, setProductId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [availableQty, setAvailableQty] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  const navigate = useNavigate();

  useEffect(() => {}, []);

  const handlePrev = () => {
    setStepNumber(stepNumber - 1);
  };

  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getApproveProList();
      const cateData = await new CategoryService().getCateList();
      const subData = await new SubCategoryService().getAll();
      const chiData = await new ChildCategoryService().getAll();

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const pros = proData?.map((pro) => ({
        //label: `${pro?.productName}- ${pro?.basePrice} (${pro?.category?.name})`,
        label: `${pro?.shortName}- ${pro?.basePrice} (${pro?.category?.name})`,
        value: pro?.id,
        //cateId: pro?.category?.id,
        childCateId: pro?.childCategory?.id,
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

      setProducts(pros);
      setCategories(cates);
      setSubCategories(subs);
      setChildCategories(chils);
    } catch (err) {
      console.log(err);
    }
  }

  // Fetch old price when product changes2
  useEffect(() => {
    async function fetchOldPrice() {
      if (product?.value) {
        try {
          const dailyPriceHistory =
            await new DailyPriceHistoryService().getByProductId(product.value);
          setOldPrice(dailyPriceHistory?.price || '');
        } catch (err) {
          console.log(err);
        }
      }
    }

    fetchOldPrice();
  }, [product]);

  useEffect(() => {
    getSupplements();
  }, [setCategories, setSubCategories, setChildCategories]);

  const handleCreate = async (e) => {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess('');
      setError('');
      setValMsgs({});

      const payload = new FormData();
      payload.append('productId', product?.value);
      payload.append('categoryId', categoryId);
      payload.append('availableQty', availableQty);
      payload.append('oldPrice', oldPrice);
      payload.append('currentPrice', currentPrice);
      payload.append('date', date);
      payload.append('note', note);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new DailyPriceService().create(payload);

      const msg = 'Daily Price added successfully!';
      setSuccess(msg);
      toast.success(msg);
      navigate('/old-price-management/daily-prices');

      // Reset form fields
      resetFormFields();
    } catch (err) {
      console.log(err);
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  };

  const resetFormFields = () => {
    setProductId('');
    setCategoryId('');
    setAvailableQty('');
    setOldPrice('');
    setCurrentPrice('');
    setDate('');
    setNote('');
    setCrBy('');
    setAppBy('');
    setStatus('');
  };

  return (
    <>
      <div className='flex justify-end my-2 gap-4'>
        <Link to='/old-price-management/daily-prices'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500'
          />
        </Link>
      </div>
      <Card title='Create Daily Price'>
        <div>
          <div className='content-box'>
            <form onSubmit={handleCreate}>
              <div>
                <div className='grid md:grid-cols-5 grid-cols-1 gap-5 pt-10'>
                  <Select
                    label='Category'
                    placeholder='Select Category'
                    options={categories}
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                  />
                  <Select
                    label='SubCategory'
                    placeholder='SubCategory'
                    options={subcategories?.filter(
                      (sub) => sub?.cateId === parseInt(categoryId)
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
                  <div className=''>
                    <label className='form-label'>Product</label>
                    <Select2
                      className='react-select'
                      classNamePrefix='select'
                      options={products?.filter(
                        (pro) => pro?.childCateId === parseInt(childCategoryId)
                      )}
                      value={product}
                      onChange={(selectedProduct) => {
                        setProduct(selectedProduct);
                        setProductId(selectedProduct?.value);
                      }}
                      isClearable
                    />
                  </div>
                  <Textinput
                    label='Available Qty'
                    placeholder='Available Qty'
                    type='text'
                    value={availableQty}
                    onChange={(e) => setAvailableQty(e.target.value)}
                  />
                  <Textinput
                    label='Old Price'
                    placeholder='Old Price'
                    type='text'
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    readonly
                  />
                  <Textinput
                    label='Current Price'
                    placeholder='Enter Current Price'
                    type='text'
                    value={currentPrice}
                    onChange={(e) => setCurrentPrice(e.target.value)}
                    required
                  />
                  <Textinput
                    label='Date'
                    placeholder='Date'
                    type='date'
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                  <Textarea
                    label='Note'
                    placeholder='Note Details here'
                    type='text'
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
              </div>
              <div className='flex justify-end my-2'>
                <Button
                  text={'Submit'}
                  isLoading={loading}
                  disabled={loading}
                  className='btn-dark'
                  type='submit'
                />
              </div>
            </form>
          </div>
        </div>
      </Card>
    </>
  );
};

export default DailyPriceForm;
