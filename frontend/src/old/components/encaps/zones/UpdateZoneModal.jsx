import { useEffect, useState } from 'react';
import UpdateModal from '../../ui/UpdateModal';
import Textinput from '../../ui/Textinput';
import Fileinput from '../../ui/Fileinput';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import Select from '@/old/components/ui/Select.jsx';
import Select2 from 'react-select';

// Alerts
import Alert from '../../ui/Alert';
import { toast } from 'react-toastify';
import Textarea from '@/old/components/ui/Textarea.jsx';
import ZoneService from '@/services/ZoneService.js';
import LocationService from '@/services/LocationService.js';
import SalesEmployeeFlatService from "@/services/SalesEmployeeFlatService.js";
import { getErrorMessage } from "@/lib/errorEnvelope";

const UpdateZoneModal = ({ details, onSuccess, onOpen }) => {
  const [open, setOpen] = useState(false);
  // sup
  const [district, setDistrict] = useState(null);
  const [selectedDistricts, setSelectedDistricts] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [employee, setEmployee] = useState(null);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Form state
  const [zoneName, setZoneName] = useState('');
  const [zonalInCharge, setZonalInCharge] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (details) {
      setZoneName(details.zoneName || '');
      setDistrict(
        districts?.find((dis) => dis?.value === details?.district?.id) || null
      );
      setEmployee(
        employees?.find((emp) => emp?.value === details?.employee?.employeeId) || null
      );
      setZonalInCharge(details.zonalInCharge || '');
      setNote(details.note || '');
    }
  }, [details, districts]);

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

      if (selectedDistricts.length === 0) {
        throw new Error('Please select a district!');
      }

       if (selectedEmployees.length === 0) {
        throw new Error('Please select an employee!');
      }

      const payload = new FormData();
      payload.append('_method', 'PATCH');
      payload.append('zoneName', zoneName);

      selectedDistricts.forEach((dis) => {
        payload.append('districtIds[]', dis?.value);
      });

       selectedEmployees.forEach((emp) => {
        payload.append('employeeIds[]', emp?.value);
      });

      payload.append('zonalInCharge', zonalInCharge);
      payload.append('note', note);

      const svc = new ZoneService();
      const data = await svc.update(details?.id, payload);

      setOpen(false);
      const msg = 'Zone updated successfully';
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

  async function getSupplements() {
    try {
      const disData = await new LocationService().getDistricts();
      const empData = await new SalesEmployeeFlatService().getAll();


      const dis = disData?.map((dis) => ({
        label: dis?.name,
        value: dis?.id,
      }));

      const emp = empData?.map((emp) => ({
        label: emp?.employeeName,
        value: emp?.employeeId,
      }));

      setDistricts(dis);
      setEmployees(emp);
    } catch (err) {
      console.log(err);
    }
  }

  // populate selected districts from details
  // function popSelectedDistricts(data) {
  //   const tempDistricts = data?.districts?.map((dis) => ({
  //     value: dis?.id,
  //     label: dis?.name,
  //   }));

  //   setSelectedDistricts(tempDistricts);
  // }

  
function popSelectedDistricts(data) {
  const tempDistricts = (data?.districts || []).map((dis) => ({
    value: dis?.id,
    label: dis?.name,
  }));

  setSelectedDistricts(tempDistricts);
}


  
function popSelectedEmployees(data) {
  const tempEmployees = (data?.employees || []).map((emp) => ({
    value: emp?.employeeId,
    label: emp?.employeeName,
  }));

  setSelectedEmployees(tempEmployees);
}


  useEffect(() => {
    if (open) {
      onOpen();
      getSupplements();
    }
  }, [open]);

  // useEffect(() => {
  //   popSelectedDistricts(details);
  // }, [details]);

  
useEffect(() => {
  if (details) {
    popSelectedDistricts(details);
    popSelectedEmployees(details);
  }
}, [details]);


  return (
    <UpdateModal
      className='max-w-xl'
      open={open}
      setOpen={setOpen}
      onConfirm={onConfirm}
      loading={loading}
      title='Update Zone'
      label='Update'
    >
      <form className='text-base text-slate-600 dark:text-slate-300'>
        <Textinput
          label='Zone'
          placeholder='Enter Zone Name'
          type='text'
          value={zoneName}
          onChange={(e) => setZoneName(e.target.value)}
          required
        />
        <div className='my-2'>
          <label className='form-label'>Districts</label>
          <Select2
            className='react-select'
            classNamePrefix='select'
            options={districts}
            value={selectedDistricts}
            onChange={setSelectedDistricts}
            isMulti
          />
        </div>
         <div className='my-2'>
                <label className='form-label'>Employees</label>
                <Select2
                  className='react-select'
                  classNamePrefix='select'
                  options={employees}
                  value={selectedEmployees}
                  onChange={setSelectedEmployees}
                  isMulti
                />
          </div>
        <Textinput
          label='zonal InCharge'
          placeholder='zonal InCharge'
          type='text'
          value={zonalInCharge}
          onChange={(e) => setZonalInCharge(e.target.value)}
        />
        <Textarea
          label='Note'
          placeholder='Note Details here'
          type='text'
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>
    </UpdateModal>
  );
};

export default UpdateZoneModal;
