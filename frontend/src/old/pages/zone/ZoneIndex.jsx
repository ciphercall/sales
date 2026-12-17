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
import Button from '@/old/components/ui/Button.jsx';
import Loading from '@/old/components/Loading.jsx';
import Alert from '@/old/components/ui/Alert.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import { toast } from 'react-toastify';
import EffectModal from '@/old/components/ui/EffectModal.jsx';
import { Link } from 'react-router-dom';
import SalesEmployeeFlatService from "@/services/SalesEmployeeFlatService.js";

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
import ZoneService from '@/services/ZoneService.js';
import LocationService from '@/services/LocationService.js';
import Select2 from 'react-select';
import PaymentTypeService from "@/services/PaymentTypeService";

//specific
import DeleteZoneDialog from '@/old/components/encaps/zones/DeleteZoneDialog.jsx';
import ZoneDetails from '@/old/components/encaps/zones/ZoneDetails.jsx';
import UpdateZoneModal from '@/old/components/encaps/zones/UpdateZoneModal.jsx';
import Renderer from '@/old/components/ui/authorization/Renderer.jsx';
import permissions from '@/old/constant/permissions.js';
import QSURL from '@/services/QSURL.js';

const ZoneIndex = () => {
  // Columns for showing data
  const COLUMNS = [
    {
      name: 'ID',
      selector: (row) => row?.id,
      sortable: true,
      width: '4.5rem',
    },
    {
      name: 'District',
      selector: (row) => row?.districts,
      sortable: true,
      wrap: true,
    },
     {
      name: 'Sales Person',
      selector: (row) => row?.employees,
      sortable: true,
      wrap: true,
    },
    {
      name: 'Zone Name',
      selector: (row) => row?.zoneName,
      sortable: true,
    },
    {
      name: 'Zone Type',
      selector: (row) => row?.zoneType,
      sortable: true,
    },
    {
      name: 'Zonal InCharge',
      selector: (row) => row?.zonalInCharge,
      sortable: true,
    },
    {
      name: 'Note',
      selector: (row) => row?.note,
      sortable: true,
      wrap: true,
    },

    // {
    //   name: 'Status',
    //   selector: row => row?.status,
    //   cell: row => {
    //     //  zone details
    //     const [details, setDetails] = useState(null);

    //     // Get details
    //     async function getOne(id) {
    //       try {
    //         const data = await new ZoneService().getOne(id);
    //         setDetails(data);
    //       } catch (err) {
    //         console.log(err);
    //       }
    //     }

    //     return (
    //       <Renderer
    //         permissions={[permissions.zone.approved]}
    //         status={row?.status?.status}
    //       >
    //         <ZoneStatusUpdate
    //           onOpen={() => getOne(row?.status?.id)}
    //           label={row?.status?.status}
    //           details={details}
    //           onSuccess={getAll}
    //         />
    //       </Renderer>
    //     );
    //   }
    // },
    {
      name: 'Action',
      selector: (row) => row?.action, // Action is id
      cell: (row) => {
        const [details, setDetails] = useState(null);

        const { id } = row;

        async function getOne(id) {
          try {
            const data = await new ZoneService().getOne(id);
            setDetails(data);
          } catch (err) {
            console.log(err);
          }
        }

        // EffectModal is for showing details
        return (
          <div className='flex space-x-3 rtl:space-x-reverse'>
            <Renderer permissions={[permissions.zone.read]}>
              <EffectModal
                title='Zone Details'
                label='Details'
                labelClass='btn-success'
                onOpen={() => getOne(id)}
              >
                <ZoneDetails details={details} />
              </EffectModal>
            </Renderer>
            <Renderer permissions={[permissions.zone.update]}>
              <UpdateZoneModal
                onOpen={() => getOne(id)}
                details={details}
                onSuccess={getAll}
              />
            </Renderer>
            <Renderer permissions={[permissions.zone.delete]}>
              <DeleteZoneDialog id={row?.action} onSuccess={getAll} name={''} />
            </Renderer>
          </div>
        );
      },
    },
  ]?.map((item) => ({ ...item, center: true }));

  const columns = useMemo(() => COLUMNS, []);

  // zone list
  const [zones, setZones] = useState([]);

  const [getLoading, setGetLoading] = useState(false);

  const { darkMode } = useSelector((state) => state.layout);

  //  Call init theme like this
  initTheme();

  // Form state
  const [zoneName, setZoneName] = useState('');
  const [zoneType, setZoneType] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [zonalInCharge, setZonalInCharge] = useState('');
  const [note, setNote] = useState('');

  // sup
  const [zTypes, setZTypes] = useState([]);
  const [zType, setZType] = useState(null);

  const [district, setDistrict] = useState(null);
  const [selectedDistricts, setSelectedDistricts] = useState([]);
  const [districts, setDistricts] = useState([]);

  const [employee, setEmployee] = useState(null);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const [employees, setEmployees] = useState([]);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);

  // UX state, for alerts and others
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [valMsgs, setValMsgs] = useState({});
  const [districtMap, setDistrictMap] = useState(null);

  // Filtering state
  const [filterZoneName, setFilterZoneName] = useState('');
  const [filterZonalInCharge, setFilterZonalInCharge] = useState('');

  async function getAll(filterZoneName, filterZonalInCharge) {
    setGetLoading(true);
    try {
      const data = await new ZoneService().getAll(
        filterZoneName,
        filterZonalInCharge
      );
      setZones(data);
    } catch (err) {
      console.log(err);
    }
    setGetLoading(false);
  }

  async function getSupplements() {
    try {
      const disData = await new LocationService().getDistricts();
      const empData = await new SalesEmployeeFlatService().getAll();
      const payData = await new PaymentTypeService().getAll();

      const dis = disData?.map((dis) => ({
        label: dis?.name,
        value: dis?.id,
      }));

      const emp = empData?.map((emp) => ({
        label: emp?.employeeName,
        value: emp?.employeeId,
      }));

       const zTypeOptions = payData?.map((zType) => ({
        label: zType?.name,
        value: zType?.id,
      }));
      

      setEmployees(emp);
      setDistricts(dis);
      setZTypes(zTypeOptions);
    } catch (err) {
      console.log(err);
    }
  }

  // Runs once, to get data
  useEffect(() => {
    getAll();
    getSupplements();
  }, []);

  // Expensive calculation, runs only when employees state changes
  const data = useMemo(
    () =>
      zones?.map((zn) => ({
        ...zn,
        action: zn?.id,
        zoneType: zn?.zType?.name,
        districts: zn?.districts?.map((dis) => dis?.name)?.join(', '),
        employees: zn?.employees?.map((emp) => emp?.employeeName)?.join(', '),

        // status: {
        //   id: zn?.id,
        //   status: zn?.status
        // }
      })),
    [zones]
  );

  async function handleCreate(e) {
    e.preventDefault();

    setLoading(true);
    try {
      setSuccess('');
      setError('');
      setValMsgs({});

      if (selectedDistricts.length === 0) {
        throw new Error('Please select a district!');
      }

      if (selectedEmployees.length === 0) {
        throw new Error('Please select an employee!');
      }

      if (!zType) {
        throw new Error("Please select a Zone Type!");
      }

      const payload = new FormData();
      payload.append('zoneName', zoneName);

      payload.append("zoneType", zType.value);

      selectedDistricts.forEach((dis) => {
        payload.append('districtIds[]', dis?.value);
      });

      selectedEmployees.forEach((emp) => {
        payload.append('employeeIds[]', emp?.value);
      });

      payload.append('zonalInCharge', zonalInCharge);
      payload.append('note', note);

      console.log(
  "Selected Employees:",
  selectedEmployees
);

console.log(
  "Submitted Employee IDs:",
  payload.getAll("employeeIds[]")
);

      const data = await new ZoneService().create(payload);

      const msg = 'Zone Added!';
      setSuccess(msg);
      await getAll();
      setShowCreateModal(false);
      toast.success(msg);

      setZoneName('');
      setZoneType('');
      setDistrictId('');
      setEmployeeId('');
      setSelectedDistricts([]);
      setSelectedEmployees([]);
      setZonalInCharge('');
      setNote('');
    } catch (err) {
       console.error('Zone creation failed:', err);
       
        setError(
      err?.response?.data?.message ||
      err?.message ||
      'Something went wrong'
    );

    setValMsgs(err?.response?.data?.errors || {});

  } finally {
    setLoading(false);
  }
}
  return (
    <div>
      <h4>Search Zone</h4>
      <div className='running-filter-border grid grid-cols-1 md:grid-cols-2 gap-2 rounded-xl p-4  shadow-neutral-400 my-4 border-[1px] border-primary-500'>
        <Textinput
          label='Zone Name'
          type='text'
          placeholder={'Zone Name'}
          value={filterZoneName}
          onChange={(e) => setFilterZoneName(e.target.value)}
        />
        <Textinput
          label='Zonal InCharge'
          type='text'
          placeholder={'Zonal InCharge'}
          value={filterZonalInCharge}
          onChange={(e) => setFilterZonalInCharge(e.target.value)}
        />

        <div className='flex items-end'>
          <Button
            className='btn btn-primary btn-sm'
            isLoading={getLoading}
            disabled={getLoading}
            onClick={() => getAll(filterZoneName, filterZonalInCharge)}
          >
            Search
          </Button>
        </div>
      </div>

      <div className='flex justify-end my-2 gap-4'>
        <Renderer permissions={[permissions.zone.print]}>
          <Link
            to={new QSURL('/_print/old-dealer-info/zone-print')
              .append('filterZoneName', filterZoneName)
              .append('filterZonalInCharge', filterZonalInCharge)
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

        <Renderer permissions={[permissions.zone.create]}>
          <Modal
            title='Add Zone'
            label='Add Zone'
            className='max-w-xl'
            themeClass='bg-primary-500'
            activeModal={showCreateModal}
            setActiveModal={() => setShowCreateModal(true)}
            onClose={() => setShowCreateModal(false)}
          >
            <form
              className='text-base text-slate-600 dark:text-slate-300'
              onSubmit={handleCreate}
            >
             <div className="grid grid-cols-1 gap-x-4 gap-y-2 md:grid-cols-2">
                  <div>
                      <Textinput
                      label="Zone"
                      placeholder="Enter Zone Name"
                      type="text"
                      value={zoneName}
                      onChange={(e) => setZoneName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                  <label className="form-label">
                    Zone Type <span className="text-red-500">*</span>
                  </label>
                  <Select2
                    className="react-select"
                    classNamePrefix="select"
                    options={zTypes}
                    value={zType}
                    onChange={setZType}
                    placeholder="Select Zone Type"
                    isClearable
                  />
                </div>
              </div>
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
              {success ? (
                <Alert label={success} className='alert-success my-2' />
              ) : null}
              {error ? (
                <Alert label={error} className='alert-danger my-2' />
              ) : null}

              <div className='flex justify-end'>
                <Button
                  className='my-2 btn-primary'
                  type='submit'
                  isLoading={loading}
                >
                  Create
                </Button>
              </div>
            </form>
          </Modal>
        </Renderer>
      </div>
      {getLoading ? (
        <Loading />
      ) : (
        <Card>
          <ExportCSV data={zones} />

          <DataTable
            // Must use the name solarzied
            theme={darkMode ? 'solarized' : 'default'}
            title='Manage Zone'
            columns={columns}
            // These two lines for fixed header and scroll size

            fixedHeader
            fixedHeaderScrollHeight='800px'
            data={data}
            // custom styles, imported above
            customStyles={customStyles}
            pagination
            paginationRowsPerPageOptions={[25, 50, 75, 100]}
            paginationPerPage={25}
          />
        </Card>
      )}
    </div>
  );
};

export default ZoneIndex;
