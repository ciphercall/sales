import { useState, useEffect } from 'react';
import Card from '@/old/components/ui/Card.jsx';
import Th from '@/old/components/ui/print-table/Th.jsx';
import Td from '@/old/components/ui/print-table/Td.jsx';

// Services
import { Link, useSearchParams } from 'react-router-dom';
import Button from '@/old/components/ui/Button.jsx';
import LetterHead from '@/old/components/encaps/print/LetterHead.jsx';
import ZoneService from '@/services/ZoneService.js';

const columns = ['ID', 'District', 'Sales Person', 'Zone Name', 'Zone Type', 'Zonal InCharge', 'Note'];

const PrintZone = () => {
  // zone list
  const [zones, setZones] = useState([]);

  // This gets the params from URL
  const [searchParams] = useSearchParams();

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterZoneName, filterZonalInCharge;
      // if sp exists then take the values conditionally
      if (sp) {
        filterZoneName = sp.get('filterZoneName');
        filterZonalInCharge = sp.get('filterZonalInCharge');
      }
      const data = await new ZoneService().getAll(
        filterZoneName,
        filterZonalInCharge
      );
      setZones(data);
    } catch (err) {
      console.log(err);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    // Call with params from URL
    getAll(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />

      <div className='flex print:hidden gap-4'>
        <Button
          onClick={() => print()}
          text={'Print'}
          icon={'heroicons:printer'}
          className='bg-success-600 btn-sm text-white'
        />
        <Link to='/old-dealer-info/zones'>
          <Button
            text={'Go Back'}
            icon={'heroicons:arrow-left'}
            className='bg-primary-600 btn-sm text-white'
          />
        </Link>
      </div>

      <table className='mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse'>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className='bg-white'>
          {zones.map((zn, i) => (
            <tr key={i}>
              <Td>{zn.id}</Td>
              <Td>{zn?.districts?.map((dis) => dis?.name)?.join(', ')}</Td>
              <Td>{zn?.employees?.map((emp) => emp?.employeeName)?.join(', ')}</Td>
              <Td>{zn.zoneName}</Td>
              <Td>{zn?.zType?.name}</Td>
              <Td>{zn.zonalInCharge}</Td>
              <Td>{zn.note}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintZone;
