import "./ChicksPosReceipt.css";
import React, { forwardRef } from "react";
import dayjs from "dayjs";
import Barcode from "react-barcode";
import { convertAmountIntoWords } from "@/helpers/convertAmountIntoWords";

const money = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const date = (value) => (value ? dayjs(value).format("DD MMM YYYY") : "—");

const ChicksPosReceipt = forwardRef(function ChicksPosReceipt(
  { challan, order, company, logo, totals },
  ref,
) {
  return (
    <div ref={ref} className="pos-receipt-container chicks-pos-receipt">
      <header className="chicks-pos-header">
        <img src={company?.image || logo} alt="Company logo" />
        <h2>{company?.nameEn || "Demo Trading Ltd."}</h2>
        <p>{company?.addressEn || "Gazipur, Dhaka, Bangladesh"}</p>
        <p>Mobile: {company?.mobile || "01749-294031, 01749-293703"}</p>
        {order?.description && <p>Depot: {order.description}</p>}
      </header>
      <h3 className="chicks-pos-title">
        {challan ? "Delivery Challan" : "Sales Invoice"}
      </h3>
      <dl className="chicks-pos-meta">
        <div>
          <dt>Order No.</dt>
          <dd>{order?.chicksId || "—"}</dd>
        </div>
        <div>
          <dt>Invoice Date</dt>
          <dd>{date(order?.invoiceDate)}</dd>
        </div>
        <div>
          <dt>Due Date</dt>
          <dd>{date(order?.dueDate)}</dd>
        </div>
        <div>
          <dt>Sales Person</dt>
          <dd>{order?.employee?.name || "—"}</dd>
        </div>
      </dl>
      <section className="chicks-pos-customer">
        <h4>Dealer</h4>
        <p className="chicks-pos-dealer">{order?.dealer?.name || "—"}</p>
        <p>Phone: {order?.dealer?.phone || "—"}</p>
        <h4>Delivery Address</h4>
        <p>{order?.deliveryAddress || "—"}</p>
      </section>
      <table className="chicks-pos-items">
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            {!challan && (
              <>
                <th>Rate</th>
                <th>Amount</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {order?.chicks_details?.map((item, index) => (
            <tr key={item.id || index}>
              <td>
                {item.product?.shortName ||
                  item.product?.productName ||
                  item.invoiceName ||
                  "—"}
                {item.batchNo && <small>Batch: {item.batchNo}</small>}
              </td>
              <td>
                {Number(item.saleQty || 0)} Pcs
                <small>{Number(item.boxQty || 0)} Box</small>
              </td>
              {!challan && (
                <>
                  <td>{money(item.salePrice)}</td>
                  <td>
                    {money(
                      Number(item.saleQty || 0) * Number(item.salePrice || 0),
                    )}
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="chicks-pos-quantity">
        <span>Total Quantity</span>
        <strong>
          {totals.totalQuantity || 0} Pcs ({totals.totalBoxQuantity || 0} Box)
        </strong>
      </div>
      {!challan && (
        <>
          <dl className="chicks-pos-totals">
            {[
              ["Subtotal", totals.subTotal],
              ["Transport", totals.transportCost],
              ["Others Cost", totals.othersCost],
              [`VAT (${order?.vat || 0}%)`, totals.totalTax],
              ["Discount", totals.totalDiscount],
              ["Advance", totals.advanceAmount],
              ["Due", totals.dueAmount],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{money(value)}</dd>
              </div>
            ))}
            <div className="chicks-pos-grand-total">
              <dt>Total</dt>
              <dd>{money(totals.totalAmount)}</dd>
            </div>
          </dl>
          <p className="chicks-pos-words">
            <strong>In words: </strong>
            {convertAmountIntoWords(totals.totalAmount)}
          </p>
        </>
      )}
      {challan && (
        <div className="chicks-pos-signatures">
          <span>Sender Signature</span>
          <span>Receiver Signature</span>
        </div>
      )}
      <footer className="chicks-pos-footer">
        <p lang="bn">দীর্ঘদিন সংরক্ষণের জন্য ফটোকপি করে রাখুন।</p>
        <p>Thank you for your purchase!</p>
        {order?.chicksId && (
          <Barcode
            value={String(order.chicksId)}
            width={1.3}
            height={42}
            fontSize={11}
            margin={4}
          />
        )}
      </footer>
    </div>
  );
});
export default ChicksPosReceipt;
