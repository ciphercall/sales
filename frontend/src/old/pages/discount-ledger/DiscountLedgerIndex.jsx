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

// specific components
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import DiscountLedgerService from '@/services/DiscountLedgerService.js';
import SalesOrderService from '@/services/SalesOrderService.js';
import DealerService from '@/services/DealerService.js';
import CategoryService from '@/services/CategoryService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';

const DiscountLedgerIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: 'ID',
      selector: (row) => row?.id,
      sortable: true,
      width: '4.5rem',
    },
    {
      name: 'Sales',
      selector: (row) => row?.sale,
      sortable: true,
    },
    {
      name: 'Sale Category',
      selector: (row) => row?.saleCategory,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Dealer',
      selector: (row) => row?.dealer,
      sortable: true,
    },

    {
      name: 'Sale Details',
      selector: (row) => row?.saleDetails,
      sortable: true,
      wrap: true,
      width: '9.5rem',
    },

    {
      name: 'Total Price',
      selector: (row) => row?.totalPrice,
      sortable: true,
      wrap: true,
      width: '8.5rem',
    },
    {
      name: 'Discount Price',
      selector: (row) => row?.discountPrice,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Date',
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format('MMMM D, YYYY'),
      wrap: true,
    },
    {
      name: 'App By',
      cell: (row) => (
        <div>
          <span className='text-green-700 dark:text-green-400'>
            {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: '9rem',
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // discount ledger list
  const [ledgers, setDiscountLedgers] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [salesorders, setSalesOrders] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);

  async function getAll(
    filterSale,
    filterSaleCategory,
    filterDealer,
    filterTotalPrice,
    start,
    end
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');

      const data = await new DiscountLedgerService().getAll(
        filterSale,
        filterSaleCategory,
        filterDealer,
        filterTotalPrice,
        start,
        end
      );
      setDiscountLedgers(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data
  async function getSupplements() {
    try {
      const saleData = await new SalesOrderService().getAll();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getDealList();

      const sales = saleData?.map((sale) => ({
        label: sale?.saleId,
        value: sale?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: del?.dealerCode,
        value: del?.id,
      }));

      setSalesOrders(sales);
      setSalesCategories(cates);
      setDealers(deals);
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
      ledgers?.map((led) => ({
        ...led,
        sale: led?.sale?.saleId,
        saleCategory: led?.saleCategory?.name,
        dealer: led?.dealer?.dealerCode,
        action: led?.id,
        saleDetails: `${led?.saleDetails?.saleId}, ${led?.saleDetails?.productId}, ${led?.saleDetails?.qty},${led?.saleDetails?.unitPrice},${led?.saleDetails?.totalPrice}, ${led?.saleDetails?.discount}`,
      })),
    [ledgers]
  );

  // Filtering state
  const [filterSale, setFilterSale] = useState(null);
  const [filterSaleCategory, setFilterSaleCategory] = useState(null);
  const [filterDealer, setFilterDealer] = useState(null);
  const [filterTotalPrice, setFilterTotalPrice] = useState('');
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  return (
    <div>
      <h4>Search Discount Ledger</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-3 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className='z-10'>
          <label className='form-label'>Sales</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={salesorders}
            value={filterSale}
            onChange={setFilterSale}
          />
        </div>
        <div className='z-10'>
          <label className='form-label'>Sale Category</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={salescategories}
            value={filterSaleCategory}
            onChange={setFilterSaleCategory}
          />
        </div>
        <div className='z-10'>
          <label className='form-label'>Dealer</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={dealers}
            value={filterDealer}
            onChange={setFilterDealer}
          />
        </div>
        <Textinput
          label='Total Price'
          type='text'
          placeholder={'Total price'}
          value={filterTotalPrice}
          onChange={(e) => setFilterTotalPrice(e.target.value)}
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
        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterSale?.value,
                filterSaleCategory?.value,
                filterDealer?.value,
                filterTotalPrice,
                start,
                end
              )
            }
          >
            Search
          </Button>
        </div>
      </div>
      <div className='flex justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.discountLedger.print]}>
          <Link
            to={new QSURL('/_print/old-egg-sales/discount-ledger-print')
              .append('filterSale', filterSale?.value)
              .append('filterSaleCategory', filterSaleCategory?.value)
              .append('filterDealer', filterDealer?.value)
              .append('filterTotalPrice', filterTotalPrice)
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
          <ExportCSV data={ledgers} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Discount Ledgers'
            columns={columns}
            // These two lines for fixed header and scroll size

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
export default DiscountLedgerIndex;
