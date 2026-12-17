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
// import DataTable from "react-data-table-component";
import { useSelector } from 'react-redux';
// For custom dark theme
import initTheme from '@/old/components/ui/data-table-component/CustomTheme.js';
//  for CSV
import ExportCSV from '@/old/components/ui/data-table-component/ExportCSV.jsx';
// for custom styles
import customStyles from '@/old/components/ui/data-table-component/CustomStyles.js';
import { FiRotateCw } from 'react-icons/fi';

//
import DailyPriceHistoryData from '@/old/components/encaps/daily-prices/daily-price/DailyPriceHistoryData.jsx';
import DailyPriceHistoryTable from '@/old/components/encaps/daily-prices/daily-price/DailyPriceHistoryTable.jsx';
// Services
import ProductService from '@/services/ProductService.js';
import CategoryService from '@/services/CategoryService.js';

// specific components
import DailyPriceDetails from '@/old/components/encaps/daily-prices/DailyPriceDetails.jsx';
import UpdateDailyPriceModal from '@/old/components/encaps/daily-prices/UpdateDailyPriceModal.jsx';
import DeleteDailyPriceDialog from '@/old/components/encaps/daily-prices/DeleteDailyPriceDialog.jsx';
import UpdateDailyPriceStatus from '@/old/components/encaps/daily-prices/UpdateDailyPriceStatus.jsx';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import DailyPriceService from '@/services/DailyPriceService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';

//react prime table
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
// import { FaEdit, FaEye } from "react-icons/fa";
// import DeleteSalesOrderDialog from "@/old/components/encaps/sales-orders/DeleteSalesOrderDialog.jsx";
import { InputText } from 'primereact/inputtext';
import useWidth from '@/old/hooks/useWidth.js';

// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
const DailyPriceIndex = () => {
  const [pagination, setPagination] = useState({
    first: 0, // Offset of first record
    rows: 50, // Number of rows per page
    page: 0, // Page number (0-based)
    totalRecords: 0, // Total number of records
  });
  console.log('pagination', pagination);

  const [expandedRows, setExpandedRows] = useState(null);

  const { width } = useWidth();

  // dailyPrice list

  const [dailyprices, setDailyPrices] = useState([]);
  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();
  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(
    filterCategory,
    filterChildCategory,
    filterProduct,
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
      const response = await new DailyPriceService().getAll(
        filterCategory,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit
      );
      //setDailyPrices(data);
      setDailyPrices(response.mergedData);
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
      filterCategory?.value,
      filterChildCategory?.value,
      filterProduct?.value,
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
      const cateData = await new CategoryService().getCateList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getChildActiveList();

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const pros = proData?.map((pro) => ({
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
    getAll(
      filterCategory?.value,
      filterChildCategory?.value,
      filterProduct?.value,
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

  const data = useMemo(
    () =>
      dailyprices?.map((dpr) => ({
        ...dpr,
        product: `${dpr?.product?.productName} (${dpr?.product?.basePrice})`,
        category: dpr?.category?.name,
        action: dpr?.id,
        status: {
          id: dpr?.id,
          status: dpr?.status,
        },
      })),
    [dailyprices]
  );
  // Form state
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

  // Filtering state
  const [filterCategory, setFilterCategoryId] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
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

      const msg = 'Daily price added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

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

  // Template for expanded row content

  // const rowExpansionTemplate = (rowData) => {
  //   return <DailyPriceHistoryData data={rowData} />;
  // };

  const rowExpansionTemplate = (data) => {
    return <DailyPriceHistoryTable rowData={data} />;
  };

  // console.log("data", dailyprices);

  // Action buttons cell renderer
  const actionTemplate = (row) => {
    const [details, setDetails] = useState(null);

    const { id } = row;

    async function getOne(id) {
      try {
        const data = await new DailyPriceService().getOne(id);
        setDetails(data);
      } catch (err) {
        console.log(err);
      }
    }

    return (
      <div className='flex space-x-2 rtl:space-x-reverse justify-center'>
        <Renderer permissions={[permissions.dailyPrice.read]}>
          <EffectModal
            title='Daily Price Details'
            label='Details'
            labelClass='btn-success'
            onOpen={() => getOne(id)}
          >
            <DailyPriceDetails details={details} />
          </EffectModal>
        </Renderer>
        <Renderer permissions={[permissions.dailyPrice.update]}>
          <UpdateDailyPriceModal
            onOpen={() => getOne(id)}
            details={details}
            onSuccess={getAll}
          />
        </Renderer>
        <Renderer permissions={[permissions.dailyPrice.delete]}>
          <DeleteDailyPriceDialog
            id={row?.action}
            onSuccess={getAll}
            name={''}
          />
        </Renderer>
      </div>
    );
  };

  //try date edit inline
  const onCellEditComplete = async (e) => {
    const { rowData, newValue, field, originalEvent: event } = e;

    const payload = new FormData();
    payload.append('_method', 'PATCH');
    payload.append('id', rowData.id);

    if (newValue !== rowData[field]) {
      try {
        if (field === 'date') {
          const formattedDate = dayjs(newValue).format('YYYY-MM-DD');
          payload.append(field, formattedDate);
          console.log('Updating date:', formattedDate);

          payload.append('currentPrice', rowData.currentPrice);
        } else if (field === 'currentPrice') {
          if (!newValue) {
            toast.error('Current price cannot be empty!');
            return;
          }
          payload.append(field, newValue);
          console.log('Updating currentPrice:', newValue);
        }

        console.log('Payload before update:', [...payload]);

        await new DailyPriceService().update(rowData.id, payload);

        const updatedData = [...dailyprices];
        const index = updatedData.findIndex((price) => price.id === rowData.id);
        if (index !== -1) {
          updatedData[index][field] = newValue;
          setDailyPrices(updatedData);
        }

        await getAll();
        toast.success('Data updated successfully!');
      } catch (error) {
        console.error('Error updating data:', error);
        toast.error('Failed to update data!');
        event.preventDefault();
      }

      // Log debugging
      console.log('Row Data:', rowData);
      console.log('New Value:', newValue);
      console.log('Field:', field);
    }
  };

  const textEditor = (options) => {
    return (
      <InputText
        className='!w-20 py-1 pl-2'
        type='text'
        value={options.value}
        onChange={(e) => options.editorCallback(e.target.value)}
      />
    );
  };

  const dateEditor = (options) => {
    return (
      <InputText
        type='date'
        className='!w-36 py-1 pl-2'
        value={dayjs(options.value).format('YYYY-MM-DD')} // Ensure input format is correct
        onChange={(e) => options.editorCallback(e.target.value)}
      />
    );
  };

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterCategoryId(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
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
  };
  return (
    <div>
      <h4>Search Daily Price</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-6 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <div className='z-10'>
          <label className='form-label'>Category</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={categories}
            value={filterCategory}
            onChange={setFilterCategoryId}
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
                filterCategory?.value,
                filterChildCategory?.value,
                filterProduct?.value,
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
        <Renderer permissions={[permissions.dailyPrice.print]}>
          <Link
            to={new QSURL('/_print/old-price-management/daily-price-print')
              .append('filterCategory', filterCategory?.value)
              .append('filterChildCategory', filterChildCategory?.value)
              .append('filterProduct', filterProduct?.value)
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
        <Renderer permissions={[permissions.dailyPrice.create]}>
          <Link to='/old-price-management/daily-price-create'>
            <Button
              text={'Add Daily Price'}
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
          <ExportCSV data={dailyprices} />
          <DataTable
            value={data}
            showGridlines
            stripedRows
            size='small'
            // resizableColumns
            tableStyle={{ minWidth: '50rem' }}
            paginator
            //rows={25}
            rows={pagination.rows}
            first={pagination.first}
            totalRecords={pagination.totalRecords}
            onPage={onPageChange} // Add pagination handler
            lazy // Enable lazy loading
            className={`custom-table text-sm`}
            // className={`custom-table text-sm border border-gray-300`}
            rowsPerPageOptions={[25, 50, 75, 100]}
            scrollable // Enable scrollable for non-frozen columns
            //frozenWidth="250px" // Set width for the frozen section
            // expandedRows={expandedRows}
            // onRowToggle={(e) => setExpandedRows(e.data)}
            // rowExpansionTemplate={rowExpansionTemplate}
            dataKey='id'
            editMode='cell'
            onCellEditComplete={onCellEditComplete}
          >
            <Column
              header='DPH'
              footer='DPH'
              body={rowExpansionTemplate}
              frozen={width > 768}
              footerClassName='border-0 text-center'
            />
            {/* Frozen Columns start */}
            <Column
              field='id'
              header='ID'
              sortable
              className='min-w-16 border border-gray-300' // Added border classes
              frozen={width > 768} // Mark the column as frozen
              footer='ID'
              footerClassName='border-0 text-center'
            />
            <Column
              field='category'
              header='Category'
              sortable
              className='min-w-28 border border-gray-300'
              frozen={width > 768} // Mark the column as frozen
              footer='Category'
              footerClassName='border-0 text-center'
            />
            <Column
              field='product'
              header='Product'
              sortable
              className='min-w-48 border border-gray-300'
              footer='Product'
              footerClassName='border-0 text-center'
            />

            {/* Scrollable Columns */}
            <Column
              field='date'
              header='Date'
              sortable
              className='min-w-40 border border-gray-300'
              body={(rowData) => dayjs(rowData?.date).format('MMMM D, YYYY')}
              editor={(options) => dateEditor(options)}
              onCellEditComplete={onCellEditComplete}
              footer='Date'
              footerClassName='border-0 text-center'
            />
            <Column
              field='availableQty'
              header='Qty'
              sortable
              className='min-w-20 border border-gray-300'
              footer='Qty'
              footerClassName='border-0 text-center'
            />
            <Column
              field='oldPrice'
              header='Old Price'
              sortable
              className='min-w-40 mx-auto text-center border border-gray-300'
              footer='Old Price'
              footerClassName='border-0 text-center'
            />
            <Column
              field='currentPrice'
              header='Current Price'
              sortable
              className='min-w-40 border border-gray-300'
              editor={(options) => textEditor(options)}
              onCellEditComplete={onCellEditComplete}
              footer='Current Price'
              footerClassName='border-0 text-center'
            />

            <Column
              field='note'
              header='Note'
              className='min-w-40 border border-gray-300'
              // editor={(options) => dropdownEditor(options)}
              // onCellEditComplete={onCellEditComplete}
              footer='Note'
              footerClassName='border-0 text-center'
            />
            <Column
              // field="pOverRideBy"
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
              footer='Auth By'
              footerClassName='border-0 text-center'
            />
            <Column
              header='Status'
              className='min-w-35 border border-gray-300'
              body={(rowData) => {
                const [details, setDetails] = useState(null);

                // Get details
                async function getOne(id) {
                  try {
                    const data = await new DailyPriceService().getOne(id);
                    setDetails(data);
                  } catch (err) {
                    console.log(err);
                  }
                }

                return (
                  <Renderer
                    permissions={[permissions.dailyPrice.approved]}
                    status={rowData?.status?.status}
                  >
                    <UpdateDailyPriceStatus
                      onOpen={() => getOne(rowData?.status?.id)}
                      label={rowData?.status?.status}
                      details={details}
                      onSuccess={getAll}
                    />
                  </Renderer>
                );
              }}
              footer='Status'
              footerClassName='border-0 text-center'
            />
            <Column
              // field="salesOrder"
              header='Action'
              className='min-w-40'
              body={actionTemplate}
              footer='Action'
              footerClassName='border-0 text-center'
            />
          </DataTable>
        </Card>
      )}
    </div>
  );
};
export default DailyPriceIndex;
