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
//import DataTable from 'react-data-table-component';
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
import UpdateStockAdjustmentStatus from '@/old/components/encaps/stock-adjustments/UpdateStockAdjustmentStatus.jsx';
import DeleteStockAdjustmentDialog from '@/old/components/encaps/stock-adjustments/DeleteStockAdjustmentDialog.jsx';

import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel, toSectorCode } from '@/services/SectorService.js';

//react prime table
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { FaEdit, FaEye } from 'react-icons/fa';
import { InputText } from 'primereact/inputtext';
import useWidth from '@/old/hooks/useWidth.js';
import StockAdjustmentService from '@/services/StockAdjustmentService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';

// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import { FiRotateCw } from 'react-icons/fi';

const StockAdjustmentIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 50, // Number of rows per page
    page: 0, // Page number (0-based)
    totalRecords: 0, // Total number of records
  });
  console.log('pagination', pagination);

  const [expandedRows, setExpandedRows] = useState(null);
  const { width } = useWidth();

  // stockAdjustment list
  const [stockadjustments, setStockAdjustments] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(
    filterAdjId,
    filterSector,
    filterChildCategory,
    filterProduct,
    filterAdjCategory,
    filterStatus,
    start,
    end,
    page = 1, // Default to page 1 (1-based)
    limit = 50
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');
      const response = await new StockAdjustmentService().getAll(
        filterAdjId,
        filterSector,
        filterChildCategory,
        filterProduct,
        filterAdjCategory,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      // setStockAdjustments(data);
      setStockAdjustments(response.mergedData);
      setPagination((prev) => ({
        ...prev,
        totalRecords: response.total,
        first: (page - 1) * limit, // Calculate first record (0-based)
        rows: limit,
        page: page - 1, // Store 0-based page for UI
      }));
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  const onPageChange = (event) => {
    // Calculate page number for backend (1-based)
    const backendPage = Math.floor(event.first / event.rows) + 1;

    setPagination({
      ...event,
      first: event.first,
      rows: event.rows,
      page: backendPage - 1, // Store 0-based page for UI
    });

    // Fetch data for the new page (using 1-based page number)
    getAll(
      filterAdjId,
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterAdjCategory,
      filterStatus,
      start,
      end,
      backendPage, // Pass 1-based page to API
      event.rows
    );
  };
  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getChildCateProApproveList();
      const secData = await new SectorService().getSecList();
      const chiData = await new ChildCategoryService().getChildCateList();

      const pros = proData?.map((pro) => ({
        //label: pro?.productName,
        label: pro?.shortName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));
      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${!!Number(sec?.isFarm) ? "Farm" : "Not Farm"})`,

        label: `${sectorLabel(sec)} (${!!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'})`,
        value: sec?.id,
      }));

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setProducts(pros);
      setSectors(secs);
      setChildCategories(chis);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(
      filterAdjId,
      filterSector?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterAdjCategory,
      filterStatus,
      start,
      end,
      1, // Start with page 1 (1-based)
      50
    );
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

  const data = useMemo(() => {
    console.log('hitt');

    const seenAdjIds = new Set(); // To track seen adjIds
    return stockadjustments?.map((esa) => ({
      ...esa,
      //product: `${esa?.product?.productName}`,
      product: `${esa?.product?.shortName}`,
      sector: sectorLabel(esa?.sector),

      sectorCode: toSectorCode(esa?.sector),
      action: esa?.id,
      status: {
        adjId: esa?.adjId,
        status: esa?.status,
      },
      // Ensure that only the first occurrence of adjId gets the status displayed
      showActions: !seenAdjIds.has(esa?.adjId) && seenAdjIds.add(esa?.adjId),
    }));
  }, [stockadjustments]);

  // Form state
  const [productId, setProductId] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [date, setDate] = useState('');
  const [initialQty, setInitialQty] = useState('');
  const [adjQty, setAdjQty] = useState('');
  const [finalQty, setFinalQty] = useState('');
  const [adjType, setAdjType] = useState('');
  const [adjCategory, setAdjCategory] = useState('');
  const [note, setNote] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  //Filtering state
  const [filterAdjId, setFilterAdjId] = useState('');
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterAdjCategory, setFilterAdjCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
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
      payload.append('sectorId', sector?.value);
      payload.append('date', date);
      payload.append('initialQty', initialQty);
      payload.append('adjQty', adjQty);
      payload.append('finalQty', finalQty);
      payload.append('adjType', adjType);
      payload.append('adjCategory', adjCategory);
      payload.append('note', note);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new StockAdjustmentService().create(payload);

      const msg = 'Stock Adjustment added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductId('');
      setSectorId('');
      setDate('');
      setInitialQty('');
      setAdjQty('');
      setFinalQty('');
      setAdjType('');
      setAdjCategory('');
      setNote('');
      setCrBy('');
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

  //prime react table
  const switchTheme = (theme) => {
    // Remove any existing theme
    const existingThemeLink = document.getElementById('theme-link');
    if (existingThemeLink) {
      existingThemeLink.remove();
    }

    // Create new link element for the theme
    const link = document.createElement('link');
    link.id = 'theme-link';
    link.rel = 'stylesheet';
    link.href = theme;
    document.head.appendChild(link); // Append new theme link to the document head
  };

  useEffect(() => {
    if (darkMode) {
      switchTheme(
        'https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-dark-indigo/theme.css'
      );
    } else {
      switchTheme(
        'https://cdn.jsdelivr.net/npm/primereact/resources/themes/lara-light-indigo/theme.css'
      );
    }
  }, [darkMode]);

  const actionTemplate = (row) => {
    if (!row.showActions) return null;

    const [details, setDetails] = useState(null);
    const { id } = row;

    async function getOne(id) {
      try {
        const data = await new StockAdjustmentService().getOne(id);
        setDetails(data);
      } catch (err) {
        console.log(err);
      }
    }

    return (
      <div className='flex justify-center items-center space-x-2'>
        <Renderer permissions={[permissions.stockAdjustment.read]}>
          <Link to={`/old-egg-inventory/stock-adj-details/${row?.adjId}`}>
            {/* <Link to={`/old-egg-inventory/stock-adj-details/${row?.adjId}`}> */}
            <Tooltip
              content='View'
              className='max-w-5xl'
              placement='top'
              arrow
              animation='shift-away'
              theme='success'
            >
              <button
                type='button'
                className='action-btn bg-success-600 text-white p-1 rounded'
              >
                <FaEye color='white' size={15} />
              </button>
            </Tooltip>
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.stockAdjustment.update]}>
          <Link to={`/old-egg-inventory/update-stock-adj/${row?.action}`}>
            <Tooltip
              content='Update'
              placement='top'
              arrow
              animation='shift-away'
              theme='warning'
            >
              <button
                type='button'
                className='action-btn bg-warning-600 text-white p-1 rounded'
              >
                <FaEdit size={14} color='white' />
              </button>
            </Tooltip>
          </Link>
        </Renderer>
        <Renderer permissions={[permissions.stockAdjustment.delete]}>
          <DeleteStockAdjustmentDialog
            id={row?.action}
            onSuccess={getAll}
            name={''}
          />
        </Renderer>
      </div>
    );
  };

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterAdjId('');
    setFilterSectorId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterAdjCategory('');
    setFilterStatus('');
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
      <h4>Search Egg Stock Adjustments</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Adjustment Id'
          type='text'
          placeholder={'Adjustment Id'}
          value={filterAdjId}
          onChange={(e) => setFilterAdjId(e.target.value)}
        />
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
        <Select
          label='Adj Category'
          value={filterAdjCategory}
          onChange={(e) => setFilterAdjCategory(e.target.value)}
          options={[
            {
              label: ' Due to Broken,Liquid Occured',
              value: ' Due to Broken,Liquid Occured',
            },
            { label: ' Due to Wastage', value: ' Due to Wastage' },
            { label: ' Wrong Sale', value: ' Wrong Sale' },
            {
              label: ' Received in Wrong Grading',
              value: ' Received in Wrong Grading',
            },
            { label: ' Wrong Transfer', value: ' Wrong Transfer' },
            { label: ' Wrong Production', value: ' Wrong Production' },
          ]}
        />

        <Select
          label={'Status'}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          options={[
            { label: 'Approved', value: 'approved' },
            { label: 'Declined', value: 'declined' },
            { label: 'Pending', value: 'pending' },
          ]}
          className='my-2'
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
        {/* <div></div> */}
        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              // Reset to first page when searching
              setPagination((prev) => ({
                ...prev,
                first: 0,
                page: 0,
              }));
              getAll(
                filterAdjId,
                filterSector?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterAdjCategory,
                filterStatus,
                start,
                end,
                1, // Reset to page 1 (1-based)
                pagination.rows
              );
            }}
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
        <Renderer permissions={[permissions.stockAdjustment.print]}>
          <Link
            to={new QSURL('/_print/old-egg-inventory/stock-adj-print')
              .append('filterAdjId', filterAdjId)
              .append('filterSector', filterSector?.value)
              .append('filterChildCategory', filterChildCategory?.value)
              .append('filterProduct', filterProduct?.value)
              .append('filterAdjCategory', filterAdjCategory)
              .append('filterStatus', filterStatus)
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
        <Renderer permissions={[permissions.stockAdjustment.create]}>
          <Link to='/old-egg-inventory/stock-adj'>
            <Button
              text={'Add Stock Adjustment'}
              icon={'heroicons:plus'}
              className='bg-primary-500 btn-sm'
            />
          </Link>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={stockadjustments} />
          <DataTable
            value={data}
            //showGridlines
            showGridlines={false}
            stripedRows
            size='small'
            tableStyle={{ minWidth: '50rem' }}
            paginator
            //rows={25}
            rows={pagination.rows}
            first={pagination.first}
            totalRecords={pagination.totalRecords}
            onPage={onPageChange} // Add pagination handler
            lazy // Enable lazy loading
            className={`custom-table text-sm`}
            //className='table-auto border-collapse'
            rowsPerPageOptions={[25, 50, 75, 100]}
            scrollable // Enable scrollable for non-frozen columns
            dataKey='id'
            editMode='cell'
          >
            {/* Frozen Columns start */}
            <Column
              field='id'
              header='ID'
              sortable
              className='min-w-16 border border-gray-300' // Added border classes
              frozen={width > 768} // Mark the column as frozen
            />
            <Column
              field='adjId'
              header='Adj ID'
              sortable
              className='min-w-28 border border-gray-300'
              frozen={width > 768} // Mark the column as frozen
              footerClassName='border-0 text-center'
            />
            <Column
              field='sector'
              header='Sector'
              sortable
              className='min-w-28 border border-gray-300'
              frozen={width > 768} // Mark the column as frozen
            />
            <Column
              field='product'
              header='Product'
              sortable
              className='min-w-48 border border-gray-300'
            />
            {/* Scrollable Columns */}
            <Column
              field='date'
              header='Date'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) => dayjs(rowData?.date).format('MMMM D, YYYY')}
            />
            <Column
              field='initialQty'
              header='Initial Qty'
              sortable
              className='min-w-20 border border-gray-300'
            />
            <Column
              field='adjQty'
              header='Adj Qty'
              sortable
              className='min-w-40 border border-gray-300'
            />
            <Column
              field='finalQty'
              header='Final Qty'
              sortable
              className='min-w-20 border border-gray-300'
            />
            <Column
              field='adjType'
              header='Adj Type'
              sortable
              className='min-w-20 border border-gray-300'
            />
            <Column
              field='adjCategory'
              header='Adjustment Category'
              sortable
              className='min-w-40 border border-gray-300'
            />
            <Column
              field='note'
              header='Note'
              className='min-w-40 border border-gray-300 '
            />
            <Column
              header='Auth By'
              className='min-w-40 border border-gray-300'
              body={(rowData) => (
                <div>
                  <span className='text-purple-700 dark:text-purple-400'>
                    C: {rowData?.crBy}
                  </span>
                  <br />
                  <span className='text-green-700 dark:text-green-400'>
                    A: {rowData?.appBy}
                  </span>
                </div>
              )}
            />
            {/* 1 */}
            {/* <Column
              header='Status'
              //className='min-w-35 border-0'
              //className='border-r border-gray-300 px-4 py-2'
              className='min-w-35 border border-gray-300'
              body={(rowData) => {
                const [details, setDetails] = useState(null);

                // Get details
                async function getOne(adjId) {
                  try {
                    const data =
                      await new StockAdjustmentService().updateStatus(adjId);
                    setDetails(data);
                  } catch (err) {
                    console.log(err);
                  }
                }

                // Show status only if it is the first occurrence of adjId
                return rowData?.showActions ? (
                  <Renderer
                    permissions={[permissions.stockAdjustment.approved]}
                    status={rowData?.status?.status}
                  >
                    <UpdateStockAdjustmentStatus
                      onOpen={() => getOne(rowData?.status?.adjId)}
                      label={rowData?.status?.status}
                      details={details}
                      onSuccess={getAll}
                    />
                  </Renderer>
                ) : (
                  <span></span>

                  // <span>{rowData?.status?.status}</span> // Display the status without the action for the second row
                );
              }}
            /> */}
            <Column
              header='Status'
              className='min-w-35 border border-gray-300'
              body={(rowData) => {
                const [details, setDetails] = useState(null);

                console.log('details', details);

                async function getOne(adjId) {
                  try {
                    const data = stockadjustments?.filter(
                      (item) => item.adjId === adjId
                    );
                    console.log('called');

                    setDetails(data[0]);
                  } catch (err) {
                    console.log(err);
                  }
                }

                async function handleStatusUpdate(adjId) {
                  try {
                    const updatedData =
                      await new StockAdjustmentService().getOne(adjId);

                    setDetails(updatedData[0]);

                    console.log('updated data', updatedData);

                    // Update state with the latest status from the database
                    const updatedRows = stockadjustments.map((item) => {
                      if (item.adjId === adjId) {
                        return { ...item, status: updatedData.status };
                      }
                      return item;
                    });

                    console.log('updated rows', updatedRows);

                    setStockAdjustments(updatedRows);
                    console.log('stock adjustment', stockadjustments);
                    toast.success('Status updated successfully');
                  } catch (err) {
                    console.error(err);
                    toast.error('Failed to fetch latest status');
                  }
                }

                return rowData?.showActions ? (
                  <Renderer
                    permissions={[permissions.stockAdjustment.approved]}
                  >
                    <UpdateStockAdjustmentStatus
                      onOpen={() => getOne(rowData?.adjId)}
                      label={details?.status || rowData?.status?.status}
                      details={details}
                      onSuccess={() => handleStatusUpdate(rowData?.adjId)}
                    />
                  </Renderer>
                ) : (
                  // <span>{rowData?.status?.status}</span>
                  <span></span>
                );
              }}
            />

            <Column
              header='Action'
              //className='min-w-40 border-0'
              //className='border-r border-gray-300 px-4 py-2'
              className='min-w-40 border border-gray-300'
              body={actionTemplate}
            />
          </DataTable>
        </Card>
      )}
    </div>
  );
};
export default StockAdjustmentIndex;
