import React from 'react';
import './ChicksOrderReport.css';

const text = value => value == null || value === '' ? 'N/A' : typeof value === 'boolean' ? value ? 'Yes' : 'No' : String(value);
const money = value => value == null || value === '' || typeof value === 'object' || !Number.isFinite(Number(value))
  ? 'N/A' : Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const label = key => key.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());

// Render variable-shaped costs and returns without exposing internal IDs.
function Value({ value }) {
  if (Array.isArray(value)) return value.length
    ? <div className="space-y-2">{value.map((entry, i) => <div key={i} className="border-l-2 border-teal-200 pl-3"><Value value={entry} /></div>)}</div>
    : 'None';
  if (value && typeof value === 'object') return <dl className="space-y-1">{Object.entries(value).filter(([key]) => !/(^id$|_ids?$|Ids?$)/.test(key)).map(([key, entry]) => <div key={key}><dt className="text-xs text-slate-500 dark:text-slate-400">{label(key)}</dt><dd><Value value={entry} /></dd></div>)}</dl>;
  return text(value);
}

function Group({ title, fields }) {
  return <section className="order-detail-group rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800 print:mb-3 print:rounded-none print:p-3">
    <h2 className="mb-4 border-b border-slate-200 pb-3 text-base font-semibold dark:border-slate-700">{title}</h2>
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 print:grid-cols-2">
      {fields.map(([name, value]) => <div key={name} className="min-w-0"><dt className="text-xs text-slate-500 dark:text-slate-400">{name}</dt><dd className="mt-1 break-words text-sm font-medium"><Value value={value} /></dd></div>)}
    </dl>
  </section>;
}

export default function ChicksOrderReport({ order: o }) {
  const products = Array.isArray(o.chicks_details) ? o.chicks_details : [];
  return <div className="chicks-order-report">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-800 dark:bg-teal-950">
      <div><h2 className="text-xl font-semibold">{text(o.chicksId)}</h2><p className="mt-1 text-sm">{text(o.company?.nameEn)} · {text(o.invoiceDate)}</p></div>
      <div className="flex gap-2"><span className="rounded-full border border-teal-600 px-3 py-1 text-sm font-semibold capitalize">{text(o.status)}</span><span className="rounded-full border border-amber-600 px-3 py-1 text-sm font-semibold">{text(o.paymentStatus)}</span></div>
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 print:grid-cols-4">
      {[['Subtotal', o.subTotal], ['Total Amount', o.totalAmount], ['Due Amount', o.dueAmount], ['Chicks Balance', o.chicksBalance]].map(([name, value]) => <div key={name} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800"><p className="text-xs text-slate-500 dark:text-slate-400">{name}</p><p className="mt-2 text-xl font-semibold tabular-nums print:text-sm">{money(value)}</p></div>)}
    </div>
    <div className="order-section-grid order-main-grid">
      <Group title="Order & Sales Point" fields={[
        ['Order No', o.chicksId], ['Company', o.company?.nameEn], 
        ['Sales Point', o.sector?.name], ['Sales Point Description', o.sector?.description],
        ['Sale Category', o.saleCategory?.name], 
        ['Sale Type', o.saleType], ['Invoice Date', o.invoiceDate], ['Due Date', o.dueDate],
      ]} />
      <Group title="Dealer & Delivery" fields={[
        ['Dealer', o.dealer?.tradeName], ['Dealer Code', o.dealer?.dealerCode], ['Contact Person', o.dealer?.contactPerson],
        ['Phone', o.dealer?.phone], ['Dealer Zone', o.dealer?.zoneName], ['Dealer Balance', money(o.dealerBalance)],
        ['Chicks Balance', money(o.chicksBalance)], ['Delivery Address', o.deliveryAddress], ['Multiple Deliveries', o.isMultiDelivery],
        ['Sales Zone', o.cZone?.zoneName], ['Routes', o.routes],
      ]} />
      <Group title="Booking & Sales Person" fields={[
        ['Booking No', o.booking?.cBookingId], ['Booking Dealer Code', o.booking?.dealerCode],
        ['Booking Dealer', o.booking?.tradeName], ['Booking Zone', o.booking?.zoneName], ['Booking Advance', money(o.booking?.advanceAmount)],
        ['Sales Person', o.employee?.employeeName], 
        ['Commission No', o.commission?.commissionNo],
      ]} />
      <Group title="Payment & Charges" fields={[
        ['Payment Type', o.paymentType], ['Payment Status', o.paymentStatus], ['Subtotal', money(o.subTotal)],
        ['Discount Type', o.discountType], ['Discount', o.discountType === 'percentage' && o.discount != null ? `${o.discount}%` : money(o.discount)],
        ['Final Discount', money(o.fDiscount)], ['VAT', money(o.vat)], ['Transport Cost', money(o.transportCost)],
        ['Other Costs', o.othersCost], ['Total Amount', money(o.totalAmount)], ['Due Amount', money(o.dueAmount)],
      ]} />
    </div>
    <section className="order-products space-y-3">
      <h2 className="text-lg font-semibold">Products <span className="text-sm font-normal text-slate-500">({products.length})</span></h2>
      {products.length ? products.map((d, i) => <Group key={d.id ?? i} title={`${i + 1}. ${text(d.invoiceName || d.product?.productName)}`} fields={[
        ['Order No', d.chicks?.chicksId], ['Product', d.product?.productName],
        ['Short Name', d.product?.shortName], ['Size / Weight', d.product?.sizeOrWeight], ['Invoice Name', d.invoiceName],
        ['Category', d.category?.name], 
        ['Subcategory', d.subCategory?.subCategoryName], 
        ['Child Category', d.childCategory?.childCategoryName], 
        ['Batch No', d.batchNo], ['Box Quantity', d.boxQty], ['Sale Quantity', d.saleQty], ['Delivered Quantity', d.dQty],
        ['Zone Price', money(d.zonePrice)], ['Sale Price', money(d.salePrice)], ['Product Note', d.note],
      ]} />) : <p>No product details available.</p>}
    </section>
    <div className="order-section-grid order-extra-grid">
      <Group title="Approval & Notes" fields={[
        ['Status', o.status], ['Created By', o.crBy], ['Approved By', o.appBy], ['Authorized By', o.authBy],
        ['Price Override By', o.pOverRideBy], ['Tally Posted', o.isTallyPosting],
        ['Note', o.note], ['Hatchery Note', o.hNote],
      ]} />
      <Group title="Returns" fields={[
        ['Return Details', Array.isArray(o.chicks_returns) && o.chicks_returns.length ? o.chicks_returns : 'No returns'],
      ]} />
    </div>
  </div>;
}
