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

// specific components
import DeleteEpLedgerDialog from '@/old/components/encaps/ep-ledgers/DeleteEpLedgerDialog.jsx';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import EpLedgerService from '@/services/EpLedgerService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel, toSectorCode } from '@/services/SectorService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';

// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import { FiRotateCw } from 'react-icons/fi';

const EpLedgerIndex = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(30);
  const [totalRows, setTotalRows] = useState(0);
  // Columns for showing data
  const COLUMNS = [
    {
      name: 'ID',
      selector: (row) => row?.id,
      sortable: true,
      width: '4.5rem',
    },
    {
      name: 'Sector',
      selector: (row) => row?.sector,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Product',
      selector: (row) => row?.product,
      sortable: true,
      width: '9rem',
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
      name: 'Transaction Id',
      selector: (row) => row?.transactionId,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Tr Type',
      selector: (row) => row?.trType,
      sortable: true,
      wrap: true,
      width: '9rem',
    },

    {
      name: 'Qty',
      selector: (row) => row?.qty,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Lock Qty',
      selector: (row) => row?.lockQty,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    // {
    //   name: 'Sector Balance',
    //   selector: (row) => row?.sectorBalance,
    //   sortable: true,
    //   wrap: true,
    //   width: '9rem',
    // },
    {
      name: 'Closing Balance',
      selector: (row) => row?.closingBalance,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Remarks',
      selector: (row) => row?.remarks,
      sortable: true,
      wrap: true,
      width: '9.5rem',
    },
    {
      name: 'App By',
      cell: (row) => (
        <div>
          <span className='text-purple-700 dark:text-purple-400'>
            {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    // {
    //   name: 'Status',
    //   selector: (row) => row?.status?.status,
    //   cell: (row) => (
    //     <span className={`status-label ${row?.status?.status?.toLowerCase()}`}>
    //       {row?.status?.status}
    //     </span>
    //   ),
    // },
    {
      name: 'Status',
      selector: (row) => row?.status?.status,
      cell: (row) => (
        <span
          className={`font-bold capitalize ${
            row?.status?.status === 'approved'
              ? 'text-green-600'
              : row?.status?.status === 'pending'
              ? 'text-orange-500'
              : 'text-red-600'
          }`}
        >
          {row?.status?.status}
        </span>
      ),
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // ep-ledger list
  const [epledgers, setEpLedgers] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(
    filterSector,
    filterChildCategory,
    filterProduct,
    filterTrType,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');
      const data = await new EpLedgerService().getAll(
        filterSector,
        filterChildCategory,
        filterProduct,
        filterTrType,
        start,
        end,
        page,
        limit
      );
      //setEpLedgers(data);
      setEpLedgers(data.mergedData);
      setTotalItems(data.total);
      setTotalRows(data.total); // Set total rows for pagination
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page);
    getAll(
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      start,
      end,
      page,
      rowsPerPage
    );
  };

  // Handle rows per page change
  const handleRowsPerPageChange = (newRowsPerPage, page) => {
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1); // Reset to first page when changing rows per page
    getAll(
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterTrType,
      start,
      end,
      1, // Always go to first page when changing rows per page
      newRowsPerPage
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      const secData = await new SectorService().getSecList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChildCateList();

      //console.log('products', proData);
      // console.log('sectors', secData);

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: sec?.id,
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

      setSectors(secs);
      setProducts(pros);
      setChildCategories(chis);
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
      epledgers?.map((epl) => ({
        ...epl,
        sector: sectorLabel(epl?.sector),

        sectorCode: toSectorCode(epl?.sector),
        product: `${epl?.product?.productName}`,
        status: {
          id: epl?.id,
          status: epl?.status,
        },
      })),
    [epledgers]
  );
  // Form state
  const [sectorId, setSectorId] = useState('');
  const [productId, setProductId] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [trType, setTrType] = useState('');
  const [date, setDate] = useState('');
  const [qty, setQty] = useState('');
  const [lockQty, setLockQty] = useState('');
  // const [sectorBalance, setSectorBalance] = useState('');
  const [closingBalance, setClosingBalance] = useState('');
  const [remarks, setRemarks] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  // Filtering state
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterTrType, setFilterTrType] = useState('');
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(dayjs());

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
      payload.append('sectorId', sector?.value);
      payload.append('productId', productId);
      payload.append('transactionId', transactionId);
      payload.append('trType', trType);
      payload.append('date', date);
      payload.append('qty', qty);
      payload.append('lockQty', lockQty);
      // payload.append('sectorBalance', sectorBalance);
      payload.append('closingBalance', closingBalance);
      payload.append('remarks', remarks);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new FarmEggProductionService().create(payload);

      const msg = 'Farm Egg Production added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setSectorId('');
      setProductId('');
      setTransactionId('');
      setTrType('');
      setDate('');
      setQty('');
      setLockQty('');
      // setSectorBalance('');
      setClosingBalance('');
      setRemarks('');
      setAppBy('');
      setStatus('');
    } catch (err) {
      console.log(err);
      setError(
        err?.message || err?.response?.data?.message || 'Something went wrong!'
      );
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }
  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId)
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterTrType('');
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 50,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  return (
    <div>
      <h4> Search EggProduction Ledger</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-6 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className='z-10'>
          <label className='form-label'>Sector</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={filterSector}
            onChange={setFilterSectorId}
          />
        </div>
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
        <div>
          <Select
            label='Transaction Type'
            value={filterTrType}
            onChange={(e) => setFilterTrType(e.target.value)}
            options={[
              {
                label: 'Farm Production',
                value: 'Sector Production',
              },
              { label: 'Stock Adjustment', value: 'StockAdjustment' },
              { label: 'Production Transfer', value: 'productionTransfer' },
              { label: 'Production Receive', value: 'SalesPointReceive' },
            ]}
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
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterTrType,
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
        <Renderer permissions={[permissions.epLedger.print]}>
          <Link
            to={new QSURL('/_print/old-egg-inventory/ep-ledger-print')
              .append('filterSector', filterSector?.value)
              .append('filterChildCategory', filterChildCategory?.value)
              .append('filterProduct', filterProduct?.value)
              .append('filterTrType', filterTrType)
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
          <ExportCSV data={epledgers} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Egg Production Ledger'
            columns={columns}
            // These two lines for fixed header and scroll size
            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationServer // Enable server-side pagination
            paginationTotalRows={totalRows} // Total rows from backend
            paginationDefaultPage={currentPage} // Current page
            paginationPerPage={rowsPerPage} // Rows per page
            paginationRowsPerPageOptions={[50, 100, 150, 200]} // Rows per page options
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
          />
        </Card>
      )}
    </div>
  );
};
export default EpLedgerIndex;
