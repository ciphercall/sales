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
import { Link, useNavigate } from 'react-router-dom';
// New data table
import DataTable from 'react-data-table-component';
import { useSelector } from 'react-redux';
// For custom dark theme
import initTheme from '@/old/components/ui/data-table-component/CustomTheme.js';
//  for CSV
import ExportCSV from '@/old/components/ui/data-table-component/ExportCSV.jsx';
// for custom styles
import customStyles from '@/old/components/ui/data-table-component/CustomStyles.js';

import FeedDraftData from '@/old/components/encaps/feed-drafts/feed-draft/FeedDraftData.jsx';
import FeedDraftDetailsTable from '@/old/components/encaps/feed-drafts/feed-draft/FeedDraftDetailsTable.jsx';

// Services
import DealerService from '@/services/DealerService.js';
import SectorService from '@/services/SectorService.js';
import { sectorLabel, toSectorCode } from '@/services/SectorService.js';
import CategoryService from '@/services/CategoryService.js';
import EmployeeService from '@/services/EmployeeService.js';

// specific components
import DeleteFeedDraftDialog from '@/old/components/encaps/feed-drafts/DeleteFeedDraftDialog.jsx';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import dayjs from 'dayjs';
import QSURL from '@/services/QSURL.js';

import { DataTable as PrimeDataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { FaEdit, FaEye } from 'react-icons/fa';
import { InputText } from 'primereact/inputtext';
import { Dropdown } from 'primereact/dropdown';
import useWidth from '@/old/hooks/useWidth.js';
import SubCategoryService from '@/services/SubCategoryService.js';
import ChildCategoryService from '@/services/ChildCategoryService.js';
import LabourInfoService from '@/services/LabourInfoService.js';
import FeedCommissionService from '@/services/FeedCommissionService.js';

// Redux
import { handleSidebarCollapsed } from '@/store/layout.js';
import { useDispatch } from 'react-redux';
import FeedDraftService from '@/services/FeedDraftService.js';
import FeedBookingService from '@/services/FeedBookingService.js';
const FeedDraftIndex = () => {
  // feed draft list
  const [feeddrafts, setFeedDrafts] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);
  const [expandedRows, setExpandedRows] = useState(null);
  const navigate = useNavigate();
  const { width } = useWidth();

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

  //  Call init theme like this
  initTheme();

  // Supplementary form states
  const [salesbookings, setSalesBookings] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [labInfos, setLabInfos] = useState([]);
  //salesperson
  const [employees, setEmployees] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [childCategories, setChildCategories] = useState([]);
  const [childCategoryId, setChildCategoryId] = useState('');
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState('');

  const [isDarkMode, setIsDarkMode] = useState(false);
  const dispatch = useDispatch();

  const [details, setDetails] = useState(null); // State to store sales order details

  // Async function to fetch sales return details
  async function getOne(id) {
    try {
      const data = await new FeedDraftService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
  }

  async function getAll() {
    setGetLoading(true);
    try {
      const data = await new FeedDraftService().getAll();
      setFeedDrafts(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  // Helper data

  async function getSupplements() {
    try {
      const bookingData = await new FeedBookingService().getFeedBookList();
      const cateData = await new CategoryService().getCateList();
      const dealData = await new DealerService().getFeedDealList();
      const secData = await new SectorService().getSecList();
      const empData = await new EmployeeService().getSalesEmpList();

      const proData = await new ProductService().getChildCateProApproveList();
      // const chiData = await new ChildCategoryService().getChildCateList();
      const chiData = await new ChildCategoryService().getFeedChildCateList();
      const cmData = await new FeedCommissionService().getCommissionList();
      const labData = await new LabourInfoService().getLabInfoList();

      const books = bookingData?.map((bok) => ({
        label: `(${bok?.bookingId}) (${bok?.dealer?.dealerCode}) ${bok?.dealer?.tradeName}-${bok?.dealer?.zoneName} `,
        value: bok?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      const deals = dealData?.map((del) => ({
        label: del?.dealerCode,
        value: del?.id,
      }));

      const secs = secData?.map((sec) => ({
        //label: `${sec?.name} (${!!Number(sec?.isFarm) ? 'Farm' : 'Not Farm'})`,
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));

      const emps = empData?.map((emp) => ({
        label: `${emp?.employeeName}`,
        value: emp?.employeeId,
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

      const comis = cmData?.map((cmi) => ({
        label: `(${cmi?.commissionNo}) (${cmi?.dealer?.dealerCode}) ${cmi?.dealer?.tradeName} `,
        //label: cmi?.commissionNo,
        value: cmi?.id,
      }));
      const lbs = labData?.map((lab) => ({
        // label: lab?.labourName,
        label: ` ${lab?.labourName}-${lab?.name}`,
        value: lab?.id,
      }));

      setSalesBookings(books);
      setSalesCategories(cates);
      setDealers(deals);
      setSectors(secs);
      setEmployees(emps);
      setProducts(pros);
      setChildCategories(chis);
      setCommissions(comis);
      setLabInfos(lbs);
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
      feeddrafts?.map((draft) => ({
        ...draft,

        //booking: draft?.booking?.bookingId,
        booking: {
          name: `(${draft?.booking?.bookingId}) (${draft?.booking?.dealerCode}) ${draft?.booking?.tradeName}  ${draft?.booking?.zoneName}`,
        },
        saleCategory: draft?.saleCategory?.name,
        dealer: {
          name: `${draft?.dealer?.tradeName} (${draft?.dealer?.dealerCode})`,
        },
        sector: sectorLabel(draft?.sector),

        sectorCode: toSectorCode(draft?.sector),
        employeeName: draft?.employeeName || 'N/A',
        commission: draft?.commission?.commissionNo || 'N/A',
        labInfo: {
          name: `${draft?.labInfo?.labourName}-${draft?.labInfo?.name}`,
        },
        action: draft?.id,
        status: {
          id: draft?.id,
          status: draft?.status,
        },
        outTransportInfo: `${draft?.outTransportInfo?.driverName}, ${draft?.outTransportInfo?.driverPhone}, ${draft?.outTransportInfo?.driverPlace}`,
        othersCost: `${draft?.othersCost?.othersName || ''} ${
          draft?.othersCost?.othersMoney || ''
        }`,
      })),
    [feeddrafts]
  );
  // Form state
  const [bookingId, setBookingId] = useState('');
  const [saleCategoryId, setSaleCategoryId] = useState('');
  const [dealerId, setDealerId] = useState('');
  const [salesPointId, setSalesPointId] = useState('');
  const [saleType, setSaleType] = useState('');
  const [salesPerson, setSalesPerson] = useState('');
  const [commissionId, setCommissionId] = useState('');
  const [transportType, setTransportType] = useState('');
  const [loadBy, setLoadBy] = useState('');
  const [transportBy, setTransportBy] = useState('');
  const [outTransportInfo, setOutTransportInfo] = useState('');
  const [subTotal, setSubTotal] = useState('');
  const [dueAmount, setDueAmount] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [discount, setDiscount] = useState('');
  const [discountType, setDiscountType] = useState('');
  const [fDiscount, setFDiscount] = useState('');
  const [vat, setVat] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [pOverRideBy, setPOverRideBy] = useState('');
  const [transportCost, setTransportCost] = useState('');
  const [othersCost, setOthersCost] = useState('');
  const [depotCost, setDepotCost] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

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
      payload.append('bookingId', bookingId);
      payload.append('saleCategoryId', saleCategoryId);
      payload.append('dealerId', dealerId);
      payload.append('salesPointId', salesPointId);
      payload.append('saleType', saleType);
      payload.append('salesPerson', salesPerson);
      payload.append('commissionId', commissionId);
      payload.append('transportType', transportType);
      payload.append('loadBy', loadBy);
      payload.append('transportBy', transportBy);
      payload.append('outTransportInfo', outTransportInfo);
      payload.append('subTotal', subTotal);
      payload.append('dueAmount', dueAmount);
      payload.append('totalAmount', totalAmount);
      payload.append('discount', discount);
      payload.append('discountType', discountType);
      payload.append('fDiscount', fDiscount);
      payload.append('vat', vat);
      payload.append('invoiceDate', invoiceDate);
      payload.append('dueDate', dueDate);
      payload.append('note', note);
      payload.append('pOverRideBy', pOverRideBy);
      payload.append('transportCost', transportCost);
      payload.append('othersCost', othersCost);
      payload.append('depotCost', depotCost);
      payload.append('billingAddress', billingAddress);
      payload.append('deliveryAddress', deliveryAddress);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const data = await new FeedDraftService().create(payload);

      const msg = 'Feed Draft added successfully!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setBookingId('');
      saleCategoryId('');
      setDealerId('');
      setSalesPointId('');
      setSaleType('');
      setSalesPerson('');
      setCommissionId('');
      setTransportType('');
      setLoadBy('');
      setTransportBy('');
      setOutTransportInfo('');
      setSubTotal('');
      setDueAmount('');
      setTotalAmount('');
      setDiscount('');
      setDiscountType('');
      setFDiscount('');
      setVat('');
      setInvoiceDate('');
      setDueDate('');
      setNote('');
      setPOverRideBy('');
      setTransportCost('');
      setOthersCost('');
      setDepotCost('');
      setBillingAddress('');
      setDeliveryAddress('');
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

  const rowExpansionTemplate = (data) => {
    return <FeedDraftDetailsTable rowData={data} />;
  };
  return (
    <div>
      <h4>Feed Draft</h4>
      <div className='flex justify-end'>
        <Link to='/old-feed-sales/feed-orders'>
          <Button
            text='Back Order List'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500 '
          />
        </Link>
      </div>

      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={feeddrafts} />

          <div className='mt-4'>
            <div className='mt-4'>
              <PrimeDataTable
                value={data}
                showGridlines
                stripedRows
                tableStyle={{ minWidth: '50rem' }}
                paginator
                rows={25}
                className={`custom-table text-sm`}
                rowsPerPageOptions={[25, 50, 75, 100]}
                scrollable // Enable scrollable for non-frozen columns
                dataKey='id'
              >
                {/* Frozen Columns */}
                <Column
                  header='FDD'
                  footer='FDD'
                  body={rowExpansionTemplate}
                  frozen={width > 768}
                />
                <Column
                  field='id'
                  header='ID'
                  sortable
                  className='min-w-16 border border-gray-300'
                  frozen={width > 768}
                  footer='ID'
                  footerClassName='border-0 text-center'
                />
                {/* <Column
                  field='feedId'
                  header='F ID'
                  sortable
                  className='min-w-28 border border-gray-300'
                  frozen={width > 768}
                  footer='S Id'
                  footerClassName='border-0 text-center'
                /> */}
                {/* <Column
                  field='booking.name'
                  header='Booking'
                  sortable
                  className='min-w-40 border border-gray-300'
                  footer='Booking'
                  footerClassName='border-0 text-center'
                /> */}
                <Column
                  //field='saleId'
                  header='FID & SPoint'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>S ID: {rowData?.feedId}</span>
                      <br />
                      <span className='text-blue-700 dark:text-blue-400  '>
                        S Point: {rowData?.sector || 'N/A'}
                      </span>
                    </div>
                  )}
                  frozen={width > 768} // Mark the column as frozen
                  footer='FID & SPoint'
                  footerClassName='border-0 text-center'
                />
                <Column
                  header='S&D Date'
                  className='min-w-40 border border-gray-300 font-semibold'
                  body={(rowData) => (
                    <div>
                      <span className='text-green-700 dark:text-green-400  '>
                        IN D: {dayjs(rowData?.invoiceDate).format('DD-MM-YYYY')}
                      </span>
                      <br />
                      <span className='text-purple-700 dark:text-purple-400'>
                        DU D: {dayjs(rowData?.dueDate).format('DD-MM-YYYY')}
                      </span>
                    </div>
                  )}
                  footer='S&D Date'
                  footerClassName='border-0 text-center'
                />
                {/* <Column
                  field='saleCategory'
                  header='Category'
                  sortable
                  className='min-w-20 border border-gray-300'
                  footer='Category'
                  footerClassName='border-0 text-center'
                /> */}
                <Column
                  field='dealer.name'
                  header='Dealer'
                  sortable
                  className='min-w-40 mx-auto text-center border border-gray-300'
                  footer='Dealer'
                  footerClassName='border-0 text-center'
                />
                <Column
                  field='dueAmount'
                  header='Due Amount'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Due Amount'
                  footerClassName='border-0 text-center'
                />
                <Column
                  field='totalAmount'
                  header='Total Amount'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Total Amount'
                  footerClassName='border-0 text-center'
                />
                {/* <Column
                  field='sector'
                  header='Sales Point'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Sales Point'
                  footerClassName='border-0 text-center'
                /> */}

                <Column
                  field='employeeName'
                  header='Sales Person'
                  sortable
                  className='min-w-40 border border-gray-300'
                  footer='Sales Person'
                  footerClassName='border-0 text-center'
                />
                <Column
                  field='commission'
                  header='Commission'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Commission'
                  footerClassName='border-0 text-center'
                />

                {/* <Column
                  field='discountType'
                  header='Dis Type'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Dis Type'
                  footerClassName='border-0 text-center'
                />
               */}
                <Column
                  header='Dis & Vat'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>Dis(%): {rowData?.discount || 'N/A'}</span>
                      <br />
                      <span>FDis: {rowData?.fDiscount || 'N/A'}</span>
                      <br />
                      <span>Vat(%): {rowData?.vat || 'N/A'}</span>
                    </div>
                  )}
                  footer='Dis & Vat'
                  footerClassName='border-0 text-center'
                />
                <Column
                  header='Type'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>Sale: {rowData?.saleType || 'N/A'}</span>
                      <br />
                      <span>Transport: {rowData?.transportType || 'N/A'}</span>
                    </div>
                  )}
                  footer='Type'
                  footerClassName='border-0 text-center'
                />
                <Column
                  header='Cost'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>Transport: {rowData?.transportCost || 'N/A'}</span>
                      <br />
                      <span>Others: {rowData?.othersCost || 'N/A'}</span>
                      <br />
                      <span>Depot: {rowData?.depotCost || 'N/A'}</span>
                    </div>
                  )}
                  footer='Cost'
                  footerClassName='border-0 text-center'
                />
                <Column
                  field='outTransportInfo'
                  //header='Out Transport Info'
                  header='Driver Info'
                  sortable
                  className=' min-w-40 border border-gray-300'
                  footer='Driver Info'
                  footerClassName='border-0 text-center'
                />

                <Column
                  header='Address'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>Billing: {rowData?.billingAddress || 'N/A'}</span>
                      <br />
                      <span>Delivery: {rowData?.deliveryAddress || 'N/A'}</span>
                    </div>
                  )}
                  footer='Address'
                  footerClassName='border-0 text-center'
                />
                <Column
                  header='By'
                  sortable
                  className='min-w-40 border border-gray-300'
                  body={(rowData) => (
                    <div>
                      <span>Load: {rowData?.labInfo?.name || 'N/A'}</span>
                      <br />
                      <span>
                        Transport: {rowData?.transportBy || 'N/A'}
                      </span>{' '}
                    </div>
                  )}
                  footer='By'
                  footerClassName='border-0 text-center'
                />
                <Column
                  field='note'
                  header='Note'
                  sortable
                  className='min-w-40 border border-gray-300'
                  footer='Note'
                  footerClassName='border-0 text-center'
                />
                <Column
                  field='pOverRideBy'
                  // header='pOverRideBy'
                  header='Check Person'
                  sortable
                  className='min-w-40 border border-gray-300'
                  footer='Check Person'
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
                  // field="salesDraft"
                  header='Action'
                  className='min-w-40'
                  footer='Action'
                  footerClassName='border-0 text-center'
                  body={(row) => (
                    <div className='flex space-x-2 justify-center rtl:space-x-reverse'>
                      <Renderer permissions={[permissions.feedDraft.delete]}>
                        <DeleteFeedDraftDialog
                          id={row?.action}
                          onSuccess={getAll}
                          name={''}
                        />
                      </Renderer>
                    </div>
                  )}
                />
              </PrimeDataTable>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
export default FeedDraftIndex;
