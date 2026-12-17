import { useEffect, useState } from 'react';
import UpdateModal from '../../ui/UpdateModal';
import Textinput from '../../ui/Textinput';
import Fileinput from '../../ui/Fileinput';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import Select from '@/old/components/ui/Select.jsx';

// Alerts
import Alert from '../../ui/Alert';
import { toast } from 'react-toastify';
import Textarea from '@/old/components/ui/Textarea.jsx';
import DealerService from '@/services/DealerService.js';
import SalesBookingService from '@/services/SalesBookingService.js';
import CategoryService from '@/services/CategoryService.js';
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateSalesBookingModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);

  // Supplementary form states
  const [dealers, setDealers] = useState([]);
  const [salescategories, setSalesCategories] = useState([]);

  // Form state
  const [dealerId, setDealerId] = useState('');
  const [saleCategoryId, setSaleCategoryId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [invoiceDate, setInvoiceDate] = useState('');
  const [crBy, setCrBy] = useState('');
  const [appBy, setAppBy] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (details) {
      setDealerId(details.dealer?.id || '');
      setSaleCategoryId(details.saleCategory?.id || '');
      setBookingDate(details.bookingDate || '');
      setInvoiceDate(details.invoiceDate || '');
      setCrBy(details.crBy || '');
      setAppBy(details.appBy || '');
      setStatus(details.status || '');
    }
  }, [details]);

  // UX state
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});

  async function onConfirm() {
    setLoading(true);
    try {
      setSuccess('');
      setError('');

      const payload = new FormData();
      payload.append('_method', 'PATCH');
      payload.append('dealerId', dealerId);
      payload.append('saleCategoryId', saleCategoryId);
      payload.append('bookingDate', bookingDate);
      payload.append('invoiceDate', invoiceDate);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const svc = new SalesBookingService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = 'Sales Booking updated successfully';
      setSuccess(msg);
      await onSuccess();
      toast.success(msg);
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const dealData = await new DealerService().getDealList();
      const cateData = await new CategoryService().getCateList();

      const deals = dealData?.map((del) => ({
        label: del?.dealerCode,
        value: del?.id,
      }));

      const cates = cateData?.map((cat) => ({
        label: cat?.name,
        value: cat?.id,
      }));

      setDealers(deals);
      setSalesCategories(cates);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  return (
    <UpdateModal
      className='max-w-xl'
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title='Update Sales Bookings'
      label='Update'
    >
      <form className='text-base text-slate-600 dark:text-slate-300'>
        <Select
          label='Dealer'
          placeholder='Select Dealer'
          options={dealers}
          value={dealerId}
          onChange={(e) => setDealerId(e.target.value)}
          required
        />
        <Select
          label='Sale Category'
          placeholder='Select categories'
          options={salescategories}
          value={saleCategoryId}
          onChange={(e) => setSaleCategoryId(e.target.value)}
        />
        <Textinput
          label='Booking Date'
          placeholder='Booking Date'
          type='date'
          value={bookingDate}
          onChange={(e) => setBookingDate(e.target.value)}
          required
        />
        <Textinput
          label='Invoice Date'
          placeholder='Invoice Date'
          type='date'
          value={invoiceDate}
          onChange={(e) => setInvoiceDate(e.target.value)}
          required
        />
      </form>
    </UpdateModal>
  );
};

export default UpdateSalesBookingModal;
