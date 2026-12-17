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
//import FlockService from '@/services/FlockService.js';

// specific components
import DeleteFarmEggProductionDialog from '@/old/components/encaps/farm-productions/DeleteFarmEggProductionDialog.jsx';
import UpdateFarmEggProductionStatus from '@/old/components/encaps/farm-productions/UpdateFarmEggProductionStatus.jsx';
import FarmEggProductionDetails from '@/old/components/encaps/farm-productions/FarmEggProductionDetails.jsx';

import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';
import FarmEggProductionService from '@/services/FarmEggProductionService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel, toSectorCode } from '@/services/SectorService.js';
import FlockService from '@/services/FlockService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';
// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import { FiRotateCw } from 'react-icons/fi';

const FarmEggProductionIndex = () => {
  const [selectedIds, setSelectedIds] = useState([]);
  const [toggleCleared, setToggleCleared] = useState(false); // State to manage clearing selected rows
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(30);
  const [totalRows, setTotalRows] = useState(0);
  // Handle selected rows
  const handleSelectedRowsChange = (state) => {
    const ids = state.selectedRows.map((row) => row.id);
    setSelectedIds(ids);
  };

  const handleStatusChange = (e) => {
    setStatus(e.target.value); // Set status from event target value
  };

  const handleMultiStatusUpdate = async () => {
    if (!status || selectedIds.length === 0) {
      toast.error('Please select at least one record and a status.');
      return;
    }
    try {
      setLoading(true);
      const payload = {
        status,
        ids: selectedIds,
      };
      // Use the service class method instead of directly using axios
      const farmEggProductionService = new FarmEggProductionService();
      const response = await farmEggProductionService.updateMultiStatus(
        payload
      );
      toast.success('Statuses updated successfully');
      setSelectedIds([]); // Clear selected rows in UI
      setToggleCleared(!toggleCleared); // Additional toggle to force DataTable to clear selected rows
      setStatus(''); // Reset status input
      await getAll(); // Refresh table data after the update
      setLoading(false);
    } catch (error) {
      toast.error('Error updating statuses: ' + error.message);
      setLoading(false);
    }
  };
  // Columns for showing data
  const COLUMNS = [
    {
      name: 'ID',
      selector: (row) => row?.id,
      sortable: true,
      width: '3rem',
    },
    {
      name: 'Production Id',
      selector: (row) => row?.productionId,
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
      name: 'Sector',
      selector: (row) => row?.sector,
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
      name: 'Flock',
      selector: (row) => row?.flock,
      sortable: true,
      width: '9rem',
    },
    {
      name: 'Flock Total',
      selector: (row) => row?.flockTotal,
      sortable: true,
      wrap: true,
      width: '6rem',
    },

    {
      name: 'Qty',
      selector: (row) => row?.qty,
      sortable: true,
      wrap: true,
      width: '6rem',
    },
    {
      name: 'Note',
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
    },
    // {
    //   name: 'Cr By',
    //   selector: (row) => row?.crBy,
    //   sortable: true,
    //   wrap: true,
    // },
    // {
    //   name: 'App By',
    //   selector: (row) => row?.appBy,
    //   sortable: true,
    //   wrap: true,
    // },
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
    {
      name: 'Status',
      selector: (row) => row?.status,
      cell: (row) => {
        //  FarmEggProduction details
        const [details, setDetails] = useState(null);

        // Get details
        async function getOne(id) {
          try {
            const data = await new FarmEggProductionService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <Renderer
            permissions={[permissions.farmEggProduction.approved]}
            status={row?.status?.status}
          >
            <UpdateFarmEggProductionStatus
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
      name: 'Action',
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new FarmEggProductionService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }
        return (
          <div className='flex space-x-3 rtl:space-x-reverse'>
            <Renderer permissions={[permissions.farmEggProduction.read]}>
              <EffectModal
                title='Farm Egg Production Details'
                label='Details'
                className='max-w-4xl'
                labelClass='btn-success'
                // Or any of the sizes: 'sm', 'md', 'lg', 'xl', '2xl', 'full'
                onOpen={() => getOne(id)}
              >
                <FarmEggProductionDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.farmEggProduction.update]}>
              <Link to={`/old-egg-inventory/update-egg-production/${row?.action}`}>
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
            <Renderer permissions={[permissions.farmEggProduction.delete]}>
              <DeleteFarmEggProductionDialog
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

  // farm-e-production list
  const [farmeggproductions, setFarmEggProductions] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [flocks, setFlocks] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [sector, setSector] = useState(null);
  //filtering
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');

  async function getAll(
    filterEggProduction,
    filterChildCategory,
    filterProduct,
    filterSector,
    filterFlock,
    filterFlockTotal,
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
      const data = await new FarmEggProductionService().getAll(
        filterEggProduction,
        filterChildCategory,
        filterProduct,
        filterSector,
        filterFlock,
        filterFlockTotal,
        filterStatus,
        start,
        end,
        page,
        limit
      );

      setFarmEggProductions(data.mergedData);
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
      filterEggProduction,
      filterChildCategory?.value,
      filterProduct?.value,
      filterSector?.value,
      filterFlock?.value,
      filterFlockTotal,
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
      filterEggProduction,
      filterChildCategory?.value,
      filterProduct?.value,
      filterSector?.value,
      filterFlock?.value,
      filterFlockTotal,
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
      const proData = await new ProductService().getChildCateProApproveList();
      const secData = await new SectorService().getFarmList();
      const FlockData = await new FlockService().getAll();
      const chiData = await new ChildCategoryService().getChildCateList();

      const flocs = FlockData?.map((flo) => ({
        label: flo?.flockName,
        value: flo?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
        childCateId: pro?.childCategoryId,
        childCateName: pro?.childCategoryName,
      }));

      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const chis = chiData?.map((chi) => ({
        //label: chi?.childCategoryName,
        label: `${chi?.childCategoryName}-(${chi?.subCategoryName})`,
        value: chi?.id,
      }));

      setProducts(pros);
      setSectors(secs);
      setFlocks(flocs);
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
      farmeggproductions?.map((fep) => ({
        ...fep,
        product: `${fep?.product?.productName}`,
        sector: sectorLabel(fep?.sector),

        sectorCode: toSectorCode(fep?.sector),
        flock: fep?.flock?.flockName,
        action: fep?.id,
        status: {
          id: fep?.id,
          status: fep?.status,
        },
      })),
    [farmeggproductions]
  );
  // Form state
  const [productId, setProductId] = useState('');
  const [sectorId, setSectorId] = useState('');
  const [flockId, setFlockId] = useState('');
  const [flockTotal, setFlockTotal] = useState('');
  const [date, setDate] = useState('');
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  //Filtering state
  const [filterEggProduction, setFilterEggProduction] = useState('');
  const [filterChildCategory, setFilterChildCategoryId] = useState(null);
  const [filterProduct, setFilterProductId] = useState(null);
  const [filterSector, setFilterSectorId] = useState(null);
  const [filterFlock, setFilterFlockId] = useState(null);
  const [filterFlockTotal, setFilterFlockTotal] = useState('');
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
      payload.append('flockId', flockId);
      payload.append('flockTotal', flockTotal);
      payload.append('date', date);
      payload.append('qty', qty);
      payload.append('note', note);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new FarmEggProductionService().create(payload);

      const msg = 'Farm Egg Production added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setProductId('');
      setSectorId('');
      setFlockId('');
      setFlockTotal('');
      setDate('');
      setQty('');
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

  const statusOptions = [
    { label: 'Approved', value: 'approved' },
    { label: 'Pending', value: 'pending' },
    { label: 'Declined', value: 'declined' },
  ];

  // Calculate total qty
  const calculateTotalQty = () => {
    return farmeggproductions.reduce(
      (total, item) => total + (parseFloat(item.qty) || 0),
      0
    );
  };
  //
  const groupedProductions = farmeggproductions.reduce((acc, item) => {
    const key = `${item?.sector?.name || 'Unknown Sector'}__${
      item?.product?.productName || 'Unknown Product'
    }`;

    if (!acc[key]) {
      acc[key] = {
        productName: item?.product?.productName || 'Unknown Product',
        sectorName: sectorLabel(item?.sector, 'Unknown Sector'),
        qty: parseFloat(item.qty) || 0,
      };
    } else {
      acc[key].qty += parseFloat(item.qty) || 0;
    }

    return acc;
  }, {});

  const groupedArray = Object.values(groupedProductions);

  const handleResetFilters = () => {
    // Clear all filter states
    setFilterEggProduction('');
    setFilterChildCategoryId(null);
    setFilterProductId(null);
    setFilterSectorId(null);
    setFilterFlockId(null);
    setFilterFlockTotal('');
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
      <h4>Search Farm Egg Production</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-5 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Production Id'
          type='text'
          placeholder={'Production Id'}
          value={filterEggProduction}
          onChange={(e) => setFilterEggProduction(e.target.value)}
        />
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
          <label className='form-label'>Flock</label>
          <ReactSelect
            className='react-select'
            classNamePrefix='select'
            options={flocks}
            value={filterFlock}
            onChange={setFilterFlockId}
          />
        </div>

        <Textinput
          label='Flock Total'
          type='text'
          placeholder={'Flock Total'}
          value={filterFlockTotal}
          onChange={(e) => setFilterFlockTotal(e.target.value)}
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
        <div></div>
        <div className='flex flex-wrap gap-2 items-end mt-2'>
          <Button
            className='btn-sm flex items-center justify-center gap-2 text-white bg-gradient-to-br from-purple-600 to-blue-500 hover:bg-gradient-to-bl focus:ring-4 focus:outline-none focus:ring-blue-300 dark:focus:ring-blue-800 font-medium rounded-lg text-sm px-5 py-2 transition-all duration-150'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => {
              getAll(
                filterEggProduction,
                filterChildCategory?.value,
                filterProduct?.value,
                filterSector?.value,
                filterFlock?.value,
                filterFlockTotal,
                filterStatus,
                start,
                end
              );
              setHasSearched(true);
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
        <Renderer permissions={[permissions.farmEggProduction.print]}>
          <Link
            to={new QSURL('/_print/old-egg-inventory/farm-production-print')
              .append('filterEggProduction', filterEggProduction)
              .append('filterChildCategory', filterChildCategory?.value)
              .append('filterProduct', filterProduct?.value)
              .append('filterSector', filterSector?.value)
              .append('filterFlock', filterFlock?.value)
              // .append('filterFlock', filterFlock?.value)
              .append('filterFlockTotal', filterFlockTotal)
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
        <Renderer permissions={[permissions.farmEggProduction.create]}>
          <Link to='/old-egg-inventory/farm-production-create'>
            <Button
              text={'Add Farm Egg Production'}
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
          <ExportCSV data={farmeggproductions} />
          <Renderer permissions={[permissions.farmEggProduction.status]}>
            {selectedIds.length > 0 && (
              <div className='flex items-center mb-4 float-right'>
                <div className='mr-4'>
                  <h6 className='font-semibold'>Multi Select Status</h6>
                  <Select
                    value={status}
                    onChange={handleStatusChange}
                    options={statusOptions}
                    placeholder='Select Option'
                    className='ring-blue-500 border border-blue-600 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500'
                  />
                </div>
                <Button
                  text={loading ? 'Updating...' : 'Update Status'}
                  onClick={handleMultiStatusUpdate}
                  className='bg-green-600 text-white px-2 py-1 rounded mt-67'
                  disabled={loading}
                />
              </div>
            )}
          </Renderer>

          {hasSearched && (
            <div>
              <div>
                <h5 style={{ fontSize: '16px' }}>Total Production</h5>
              </div>

              <div>
                {Object.values(
                  groupedArray.reduce((acc, item) => {
                    const { sectorName, productName, qty } = item;

                    if (!acc[sectorName]) {
                      acc[sectorName] = {
                        sectorName,
                        products: [],
                        totalQty: 0,
                      };
                    }

                    acc[sectorName].products.push({ productName, qty });
                    acc[sectorName].totalQty += qty;

                    return acc;
                  }, {})
                ).map((group, index) => (
                  <div
                    key={index}
                    style={{
                      border: '1px solid green',
                      padding: '5px',
                      borderRadius: '8px',
                      marginBottom: '5px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: '5px',
                      }}
                    >
                      <div style={{ fontWeight: 'bold', fontSize: '14px' }}>
                        {group.sectorName}
                      </div>
                      <div
                        style={{
                          fontWeight: 'bold',
                          backgroundColor: '#eaffea',
                          padding: '2px 4px',
                          borderRadius: '6px',
                          border: '1px solid green',
                          color: '#006400',
                          fontSize: '12px',
                        }}
                      >
                        Total: {group.totalQty}
                      </div>
                    </div>

                    <div
                      style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}
                    >
                      {group.products.map((p, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            padding: '5px 10px',
                            borderRadius: '4px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                          }}
                        >
                          <span>{p.productName}</span>
                          <span style={{ margin: '0 4px' }}>-</span>
                          <span>{p.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Overall Total at Bottom */}
              <div
                style={{
                  marginTop: '5px',
                  paddingTop: '5px',
                  display: 'flex',
                  justifyContent: 'flex-end',
                }}
              >
                <div
                  style={{
                    fontWeight: 'bold',
                    padding: '2px 4px',
                    border: '1px solid green',
                    borderRadius: '6px',
                    backgroundColor: '#f6fff6',
                    color: '#006400',
                    fontSize: '12px',
                  }}
                >
                  Total Quantity: {calculateTotalQty()}
                </div>
              </div>
            </div>
          )}
          <DataTable
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Farm Egg Production'
            columns={columns}
            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            customStyles={customStyles}
            pagination
            paginationServer // Enable server-side pagination
            paginationTotalRows={totalRows} // Total rows from backend
            paginationDefaultPage={currentPage} // Current page
            paginationPerPage={rowsPerPage} // Rows per page
            paginationRowsPerPageOptions={[10, 30, 50, 100]} // Rows per page options
            onChangePage={handlePageChange} // Handle page change
            onChangeRowsPerPage={handleRowsPerPageChange} // Handle rows per page change
            selectableRows
            onSelectedRowsChange={handleSelectedRowsChange}
            clearSelectedRows={toggleCleared}
          />
        </Card>
      )}
    </div>
  );
};
export default FarmEggProductionIndex;
