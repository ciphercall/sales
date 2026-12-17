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
import EggReceiveData from '@/old/components/encaps/egg-receives/egg-receive/EggReceiveData.jsx';

// Services
import ProductService from '@/services/ProductService.js';
import EggTransferService from '@/services/EggTransferService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';

// specific components
import DeleteEggReceiveDialog from '@/old/components/encaps/egg-receives/DeleteEggReceiveDialog.jsx';
import UpdateEggReceiveStatus from '@/old/components/encaps/egg-receives/UpdateEggReceiveStatus.jsx';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import EggReceiveService from '@/services/EggReceiveService.js';
import SectorService from '@/services/SectorService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import { FiRotateCw } from 'react-icons/fi';
import { sectorLabel } from "@/services/SectorService.js";

const EggReceiveIndex = () => {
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
      name: 'Status',
      selector: (row) => row?.status,
      cell: (row) => {
        //  ep ledger details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new EggReceiveService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.eggReceive.approved]}
            status={row?.status?.status}
          >
            <UpdateEggReceiveStatus
              onOpen={() => getOne(row?.status?.id)}
              label={row?.status?.status}
              details={details}
              onSuccess={getAll}
            />
          </Renderer>
        );
      },
    },
    {
      name: 'Rec Id',
      selector: (row) => row?.recId,
      sortable: true,
      wrap: true,
      width: '6rem',
    },
    {
      name: 'Rec Date',
      selector: (row) => row?.date,
      sortable: true,
      format: (row) => dayjs(row?.date)?.format('MMMM D, YYYY'),
      wrap: true,
    },
    {
      name: 'Transfer',
      selector: (row) => row?.eggTransfers?.name,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Transfer From',
      selector: (row) => row?.transferFrom,
      sortable: true,
      wrap: true,
      width: '9rem',
    },
    {
      name: 'Rec Head',
      selector: (row) => row?.recHead,
      sortable: true,
      width: '7rem',
      wrap: true,
    },

    {
      name: 'Rec Store',
      selector: (row) => row?.recStore,
      sortable: true,
      wrap: true,
      width: '6rem',
    },
    {
      name: 'ChNo & UnLBy',
      cell: (row) => (
        <div>
          <span className=''>ChalanNo: {row?.chalanNo}</span>
          <br />
          <span className=''>UnloadBy: {row?.unLoadBy}</span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: '9rem',
    },

    // {
    //   name: 'Chalan No',
    //   selector: (row) => row?.chalanNo,
    //   sortable: true,
    //   wrap: true,
    //   width: '6rem',
    // },

    // {
    //   name: 'UnLoad By',
    //   selector: (row) => row?.unLoadBy,
    //   sortable: true,
    //   wrap: true,
    //   width: '7rem',
    // },
    {
      name: 'Remarks',
      selector: (row) => row?.remarks,
      sortable: true,
      wrap: true,
      width: '7rem',
    },
    {
      name: 'Auth By',
      cell: (row) => (
        <div>
          <span className='text-purple-700 dark:text-purple-400'>
            C: {row?.crBy}
          </span>
          <br />
          <span className='text-green-700 dark:text-green-400'>
            A: {row?.appBy}
          </span>
        </div>
      ),
      sortable: true,
      wrap: true,
      width: '9rem',
    },

    // {
    //   name: 'Status',
    //   selector: (row) => row?.status,
    //   cell: (row) => {
    //     //  ep ledger details
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //         const data = await new EggReceiveService().getOne(id);
    //         setDetails(data);
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }
    //     return (
    //       <Renderer
    //         permissions={[permissions.eggReceive.approved]}
    //         status={row?.status?.status}
    //       >
    //         <UpdateEggReceiveStatus
    //           onOpen={() => getOne(row?.status?.id)}
    //           label={row?.status?.status}
    //           details={details}
    //           onSuccess={getAll}
    //         />
    //       </Renderer>
    //     );
    //   },
    // },
    {
      name: 'Action',
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new EggReceiveService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className='flex space-x-3 rtl:space-x-reverse'>
            <Renderer permissions={[permissions.eggReceive.read]}>
              <Link to={`/old-egg-inventory/egg-receive-details/${row?.action}`}>
                <Tooltip
                  content='View'
                  className='max-w-5xl'
                  placement='top'
                  arrow
                  animation='shift-away'
                  theme='success'
                >
                  <button type='button' className={`action-btn bg-success-600`}>
                    <Icon icon='heroicons:eye' />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.eggReceive.update]}>
              <Link to={`/old-egg-inventory/update-egg-receive/${row?.action}`}>
                <Tooltip
                  content='Update'
                  placement='top'
                  arrow
                  animation='shift-away'
                  theme='warning'
                >
                  <button type='button' className={`action-btn bg-warning-600`}>
                    <Icon icon='heroicons:pencil-square' />
                  </button>
                </Tooltip>
              </Link>
            </Renderer>
            <Renderer permissions={[permissions.eggReceive.delete]}>
              <DeleteEggReceiveDialog
                id={row?.action}
                onSuccess={getAll}
                name={''}
              />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // egg-receive list
  const [eggreceives, setEggReceives] = useState([]);

  const [getLoading, setGetLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [transfers, setTransfers] = useState([]);
  //transferFrom & recStore states
  const [sectors, setSectors] = useState([]);
  const [toStores, setToStores] = useState([]);
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(
    filterRecId,
    filterTransferFrom,
    filterReceiveStore,
    filterChildCategory,
    filterProduct,
    filterStatus,
    start,
    end,
    page = currentPage,
    limit = rowsPerPage
  ) {
    setGetLoading(true);
    try {
      start = start ? dayjs(start).format('YYYY-MM-DD') : '';
      end = dayjs(end).format('YYYY-MM-DD');
      const data = await new EggReceiveService().getAll(
        filterRecId,
        filterTransferFrom,
        filterReceiveStore,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit
      );
      //setEggReceives(data);
      setEggReceives(data.mergedData);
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
      filterRecId,
      filterTransferFrom?.value,
      filterReceiveStore?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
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
      filterRecId,
      filterTransferFrom?.value,
      filterReceiveStore?.value,
      filterChildCategory?.value,
      filterProduct?.value,
      filterStatus,
      start,
      end,
      1, // Always go to first page when changing rows per page
      newRowsPerPage
    );
  };

  // Helper data
  async function getSupplements() {
    try {
      const transData = await new EggTransferService().getAll();
      console.log('check transData', transData);
      const secData = await new SectorService().getSecList();
      const secFData = await new SectorService().getSecList();
      const proData = await new ProductService().getChildCateProApproveList();
      const chiData = await new ChildCategoryService().getChildCateList();

      // const trans = transData?.map((etr) => ({
      const trans = transData?.mergedData?.map((etr) => ({
        label: `(${etr?.trId}) ${etr?.fromStore}`,
        value: etr?.id,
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

      setTransfers(trans);
      setToStores(secs);
      setSectors(secsF);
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
      eggreceives?.map((egr) => ({
        ...egr,
        eggTransfers: {
          name: `(${egr?.eggTransfers?.trId || ''}) ${
            egr?.eggTransfers?.fromStore?.name || ''
          } ${egr?.eggTransfers?.fromStore?.salesPointName || ''}`,
        },
        // transferFrom: `${egr?.transferFrom?.name || ''} ${
        //   egr?.transferFrom?.salesPointName || ''
        // }`,
        // recStore: `${egr?.recStore?.name || ''} ${
        //   egr?.recStore?.salesPointName || ''
        // }`,
        // transferFrom: `${egr?.transferFrom?.name} (${egr?.transferFrom?.description}) `,
        // recStore: `${egr?.recStore?.name} (${egr?.recStore?.description}) `,
        transferFrom: `${egr?.transferFrom?.name} `,
        recStore: `${egr?.recStore?.name} `,
        action: egr?.id,
        status: {
          id: egr?.id,
          status: egr?.status,
        },
        details: egr?.details || [],
      })),
    [eggreceives]
  );

  // Form state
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

  //Filtering state
  const [filterRecId, setFilterRecId] = useState('');
  const [filterTransferFrom, setFilterTransferFrom] = useState(null);
  const [filterReceiveStore, setFilterReceiveStore] = useState(null);
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('');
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
      payload.append('transferId', transferId);
      payload.append('transferFrom', transferFrom);
      payload.append('recHead', recHead);
      payload.append('recStore', recStore);
      payload.append('chalanNo', chalanNo);
      payload.append('date', date);
      payload.append('unLoadBy', unLoadBy);
      payload.append('remarks', remarks);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new EggReceiveService().create(payload);

      const msg = 'Egg Receive added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setTransferId('');
      setTransferFrom('');
      setRecHead('');
      setRecStore('');
      setChalanNo('');
      setDate('');
      setUnLoadBy('');
      setRemarks('');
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

  //Filter Childcategory to Product
  const filteredProducts = useMemo(() => {
    const filtered = products.filter(
      (pro) =>
        pro.childCateId === (filterChildCategory?.value || childCategoryId)
    );
    //console.log('Filtered Products:', filtered);
    return filtered;
  }, [products, filterChildCategory, childCategoryId]);

  useEffect(() => {
    if (filterChildCategory) {
      setFilterProductId(null);
    }
  }, [filterChildCategory]);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterRecId('');
    setFilterTransferFrom(null);
    setFilterReceiveStore(null);
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterStatus('');
    setStart(null);
    setEnd(dayjs());

    // Reset pagination and fetch all data
    setPagination({
      first: 0,
      rows: 30,
      page: 0,
      totalRecords: 0,
    });

    // Reload all data unfiltered
    // getAll('', '', '', '', '', '', '', '', dayjs(), 1, 50);
  };
  return (
    <div>
      <h4>Search Egg Receive</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-4 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Receive Id'
          type='text'
          placeholder={'Receive Id'}
          value={filterRecId}
          onChange={(e) => setFilterRecId(e.target.value)}
        />
        <div className='z-10'>
          <label className='form-label'>Transfer From</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={sectors}
            value={filterTransferFrom}
            onChange={setFilterTransferFrom}
          />
        </div>
        <div className='z-10'>
          <label className='form-label'>Receive Store</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={toStores}
            value={filterReceiveStore}
            onChange={setFilterReceiveStore}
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
        {/* <div></div> */}
        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() =>
              getAll(
                filterRecId,
                filterTransferFrom?.value,
                filterReceiveStore?.value,
                filterChildCategory?.value,
                filterProduct?.value,
                filterStatus,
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
        <Renderer permissions={[permissions.eggReceive.print]}>
          <Link
            to={new QSURL('/_print/old-egg-inventory/egg-receive-print')
              .append('filterRecId', filterRecId)
              .append('filterTransferFrom', filterTransferFrom?.value)
              .append('filterReceiveStore', filterReceiveStore?.value)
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
        <Renderer permissions={[permissions.eggReceive.create]}>
          <Link to='/old-egg-inventory/egg-receive-create'>
            <Button
              text={'Add Egg Receive'}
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
          <ExportCSV data={eggreceives} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Egg Receive'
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
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
            expandableRows
            expandableRowsComponent={EggReceiveData}
          />
        </Card>
      )}
    </div>
  );
};
export default EggReceiveIndex;
