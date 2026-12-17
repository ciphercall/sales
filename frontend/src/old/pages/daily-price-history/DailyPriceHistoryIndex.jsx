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
import DataTable from 'react-data-table-component';
import { useSelector } from 'react-redux';
// For custom dark theme
import initTheme from '@/old/components/ui/data-table-component/CustomTheme.js';
//  for CSV
import ExportCSV from '@/old/components/ui/data-table-component/ExportCSV.jsx';
// for custom styles
import customStyles from '@/old/components/ui/data-table-component/CustomStyles.js';

// Services
import ProductService from '@/services/ProductService.js';
import CategoryService from '@/services/CategoryService.js';
import { FiRotateCw } from 'react-icons/fi';

// specific components
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import DailyPriceHistoryService from '@/services/DailyPriceHistoryService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';

const DailyPriceHistoryIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: 'ID',
      selector: (row) => row?.id,
      sortable: true,
      width: '4.5rem',
    },
    {
      name: 'Product',
      selector: (row) => row?.product,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Category',
      selector: (row) => row?.category,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Date',
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format('MMMM D, YYYY'),
      wrap: true,
    },
    {
      name: 'Available Qty',
      selector: (row) => row?.availableQty,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Old Price',
      selector: (row) => row?.price,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Current Price',
      selector: (row) => row?.newPrice,
      sortable: true,
      wrap: true,
      width: '9rem',
    },

    {
      name: 'Time',
      selector: (row) => row?.time,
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
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // dailyPriceHistory list
  const [dailypricehistories, setDailyPriceHistories] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(filterChildCategory, filterProduct, start, end) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');
      const data = await new DailyPriceHistoryService().getAll(
        filterChildCategory,
        filterProduct,
        start,
        end
      );
      setDailyPriceHistories(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getChildCateProApproveList();
      const cateData = await new CategoryService().getCateList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getChildActiveList();

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const pros = proData?.map((pro) => ({
        // label: `${pro?.productName} (${pro?.basePrice})`,
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setProducts(pros);
      setCategories(cates);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  const data = useMemo(
    () =>
      dailypricehistories?.map((dph) => ({
        ...dph,
        product: dph?.product?.productName,
        category: dph?.category?.name,
        action: dph?.id,
      })),
    [dailypricehistories]
  );
  // Form state
  const [productId, setProductId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [availableQty, setAvailableQty] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [price, setPrice] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [crBy, setCrBy] = useState('');

  // Filtering state
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId)
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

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
      payload.append('productId', productId);
      payload.append('categoryId', categoryId);
      payload.append('availableQty', availableQty);
      payload.append('newPrice', newPrice);
      payload.append('price', price);
      payload.append('date', date);
      payload.append('time', time);
      payload.append('crBy', crBy);

      const data = await new DailyPriceHistoryService().create(payload);

      const msg = 'Daily Price History added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductId('');
      setCategoryId('');
      setAvailableQty('');
      setNewPrice('');
      setPrice('');
      setDate('');
      setTime('');
      setCrBy('');
    } catch (err) {
      console.log(err);
      setError(
        err?.message || err?.response?.data?.message || 'Something went wrong!'
      );
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }
  const handleResetFilters = () => {
    // Clear all filter states

    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 25,
      page: 0,
      totalRecords: 0,
    });
  };
  return (
    <div>
      <h4>Search Daily Price History</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className='z-10'>
          <label className='form-label'> Child Category</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={childCategories}
            value={filterChildCategory}
            onChange={(selected) => {
              //console.log('Selected ChildCategoryID:', selected?.value);
              setFilterChildCategoryId(selected);
              setChildCategoryId(selected?.value || '');
              setFilterProductId(null); // Reset Product selection
            }}
          />
        </div>
        <div className='z-10'>
          <label className='form-label'>Product</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={filteredProducts}
            value={filterProduct}
            onChange={setFilterProductId}
          />
        </div>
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

        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterChildCategory?.value,
                filterProduct?.value,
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
        <Renderer permissions={[permissions.dailyPriceHistory.print]}>
          <Link
            to={new QSURL('/_print/old-price-management/daily-p-h-print')
              .append('filterChildCategory', filterChildCategory?.value)
              .append('filterProduct', filterProduct?.value)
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
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={dailypricehistories} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Daily Price History'
            columns={columns}
            // These two lines for fixed header and scroll size
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            paginationPerPage={25}
            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
          />
        </Card>
      )}
    </div>
  );
};
export default DailyPriceHistoryIndex;
