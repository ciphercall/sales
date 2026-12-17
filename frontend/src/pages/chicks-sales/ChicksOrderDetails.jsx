import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ChicksSaleService from '@/services/ChicksSaleService';
import GlobalViewPrint from '@/components/printing/GlobalViewPrint';
import AuthorizationService from '@/services/AuthorizationService';
import permissions from '@/constant/permissions';
import ChicksOrderReport from './ChicksOrderReport';

export default function ChicksOrderDetails() {
  const { id } = useParams();
  const [printTarget, setPrintTarget] = useState(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setOrder(null);
    setError('');
    new ChicksSaleService().getOne(id)
      .then(data => {
        if (!current) return;
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          setError('Chicks order not found.');
        } else setOrder(data);
      })
      .catch(err => {
        if (current) setError(err?.response?.status === 404
          ? 'Chicks order not found.' : 'Could not load this order. Please try again.');
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [id, attempt]);

  return (
    <main className="chicks-order-page space-y-3 text-slate-800 dark:text-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700 dark:text-teal-300">Chicks sales / Order details</p>
          <h1 className="mt-1 text-2xl font-semibold">{order?.chicksId || 'Chicks Order Details'}</h1>
        </div>
        <div className="flex items-center gap-3">
          <div ref={setPrintTarget} />
          <Link to="/chicks-orders" className="btn btn-sm border border-slate-300 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-white">Back to Orders</Link>
        </div>
      </div>
      {loading && <p role="status" className="rounded-xl bg-white p-6 dark:bg-slate-800">Loading order...</p>}
      {!loading && error && <div role="alert" className="rounded-xl bg-white p-5 dark:bg-slate-800">
        <p>{error}</p>
        <button type="button" className="btn btn-sm mt-3 bg-primary-600 text-white" onClick={() => setAttempt(value => value + 1)}>Retry</button>
      </div>}
      {!loading && order && (
        <GlobalViewPrint
          title="Chicks Order Details"
          documentTitle={`Chicks Order - ${order.chicksId || order.id}`}
          printTarget={printTarget}
          canPrint={new AuthorizationService().canShow(permissions.chicksSale.print)}
          printStyles=".global-view-print { padding: 6mm !important; } .global-view-print header { min-height: 60px !important; margin-bottom: 6px !important; padding-bottom: 6px !important; } .global-view-print header h1 { font-size: 17px !important; } .global-view-print-signatures { margin-top: 8mm !important; } .chicks-order-report section { break-inside: avoid; }"
        >
          <ChicksOrderReport order={order} />
        </GlobalViewPrint>
      )}
    </main>
  );
}
