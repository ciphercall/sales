import { useEffect, useState } from 'react';
import Select from '@/old/components/ui/Select.jsx';
import Textinput from '@/old/components/ui/Textinput.jsx';
import Fileinput from '@/old/components/ui/Fileinput.jsx';
import Textarea from '@/old/components/ui/Textarea.jsx';
import Button from '@/old/components/ui/Button.jsx';
import Loading from '@/old/components/Loading.jsx';
import Alert from '@/old/components/ui/Alert.jsx';
import DealerService from '@/services/DealerService.js';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import Icon from '@/old/components/ui/Icon.jsx';
import Card from '@/old/components/ui/Card.jsx';
import Checkbox from '@/old/components/ui/Checkbox.jsx';
import ProductService from '@/services/ProductService.js';
import FarmEggProductionService from '@/services/FarmEggProductionService.js';
//import FlockService from '@/services/FlockService.js';
import Select2 from 'react-select';
import SectorService from '@/services/SectorService.js';
import { sectorLabel } from '@/services/SectorService.js';
import FlockService from '@/services/FlockService.js';
import { getErrorMessage } from "@/lib/errorEnvelope";

const FarmEggProductionUpdate = () => {
  const navigate = useNavigate();
  const params = useParams();
  const { id } = params;

  const [details, setDetails] = useState(null);

  // Supplementary form states
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState(null);
  const [sector, setSector] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [flocks, setFlocks] = useState([]);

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

  useEffect(() => {
    if (details) {
      setProduct(
        products?.find((pro) => pro?.value === details?.product?.id) || null
      );
      setSector(
        sectors?.find((sec) => sec?.value === details?.sector?.id) || null
      );
      setFlockId(details.flock?.id || '');
      setFlockTotal(details.flockTotal || '');
      setDate(details.date || '');
      setQty(details.qty || '');
      setNote(details.note || '');
      setCrBy(details.crBy || '');
      setAppBy(details.appBy || '');
      setStatus(details.status || '');
    }
  }, [details, products, sectors]);

  // UX state
  const [success, setSuccess] = useState('');
  const [readLoading, setReadLoading] = useState(false);
  const [uLoading, setULoading] = useState(false);
  const [error, setError] = useState('');
  const [valMsgs, setValMsgs] = useState({});
  const [loading, setLoading] = useState(false);

  async function handleUpdate(e) {
    e.preventDefault();

    setULoading(true);
    try {
      setSuccess('');
      setError('');

      const payload = new FormData();
      payload.append('_method', 'PATCH');
      payload.append('productId', product?.value);
      payload.append('sectorId', sector?.value);
      payload.append('flockId', flockId);
      payload.append('flockTotal', flockTotal);
      payload.append('date', date);
      payload.append('qty', qty);
      payload.append('note', note);
      payload.append('crBy', crBy);
      payload.append('appBy', appBy);
      payload.append('status', status);

      const svc = new FarmEggProductionService();
      const data = await svc.update(details?.id, payload);
      const msg = 'Egg production updated successfully';
      setSuccess(msg);
      toast.success(msg);
      navigate('/old-egg-inventory/farm-productions');
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your changes. Check the highlighted fields and try again."));
      console.log(err);
      setValMsgs(err?.response?.data?.errors);
    }
    setULoading(false);
  }

  async function getOne(id) {
    setReadLoading(true);
    try {
      const data = await new FarmEggProductionService().getOne(id);
      setDetails(data);
    } catch (err) {
      console.log(err);
    }
    setReadLoading(false);
  }
  // Helper data
  async function getSupplements() {
    try {
      const proData = await new ProductService().getProList();
      const secData = await new SectorService().getFarmList();
      const FlockData = await new FlockService().getAll();

      const flocs = FlockData?.map((flo) => ({
        label: flo?.flockName,
        value: flo?.id,
      }));

      const pros = proData?.map((pro) => ({
        label: pro?.productName,
        value: pro?.id,
      }));
      const secs = secData?.map((sec) => ({
        // label: `${sec?.name} (${
        //   !!Number(sec?.isSalesPoint) ? 'SalesPoint' : 'Not SalesPoint'
        // })`,
        label: sectorLabel(sec),
        value: sec?.id,
      }));
      setProducts(pros);
      setSectors(secs);
      setFlocks(flocs);
    } catch (err) {
      console.log(err);
    }
  }

  useEffect(() => {
    getOne(id);
    getSupplements();
  }, []);

  if (readLoading) return <Loading />;

  return (
    <>
      <div className='flex justify-end my-2 gap-4'>
        <Link to='/old-egg-inventory/farm-productions'>
          <Button
            text='Back'
            icon='heroicons:arrow-left'
            className='btn-sm bg-primary-500'
          />
        </Link>
      </div>
      <div>
        <Card title='Update Farm Egg Production'>
          <div>
            <div className='conten-box'>
              <form onSubmit={handleUpdate}>
                <div>
                  <div className='grid md:grid-cols-4 grid-cols-1 gap-5 pt-10'>
                    <div className=''>
                      <label className='form-label'>Product</label>
                      <Select2
                        className='react-select'
                        classNamePrefix='select'
                        options={products}
                        value={product}
                        onChange={setProduct}
                      />
                    </div>
                    <div>
                      <label className='form-label'>Sector</label>
                      <Select2
                        className='react-select'
                        classNamePrefix='select'
                        options={sectors}
                        value={sector}
                        onChange={setSector}
                      />
                    </div>
                    {/* <Textinput
                      label='Flock'
                      placeholder='Flock'
                      type='text'
                      value={flockId}
                      onChange={(e) => setFlockId(e.target.value)}
                    /> */}
                    <Select
                      label='Flock'
                      placeholder='Select Flock'
                      options={flocks}
                      value={flockId}
                      onChange={(e) => setFlockId(e.target.value)}
                    />
                    <Textinput
                      label='Date'
                      placeholder='Date'
                      type='date'
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                      disabled
                    />
                    <Textinput
                      label='Qty'
                      placeholder='qty'
                      type='text'
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                    />
                    <Textinput
                      label='Flock Total'
                      placeholder='Flock Total'
                      type='text'
                      value={flockTotal}
                      onChange={(e) => setFlockTotal(e.target.value)}
                    />
                    <Textarea
                      label='Note'
                      placeholder='Note Details here'
                      type='text'
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </div>
                </div>
                <div className='flex justify-end my-2'>
                  <Button
                    text={'update'}
                    isLoading={uLoading}
                    disabled={uLoading}
                    className='btn-dark'
                    type='submit'
                  />
                </div>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
};

export default FarmEggProductionUpdate;
