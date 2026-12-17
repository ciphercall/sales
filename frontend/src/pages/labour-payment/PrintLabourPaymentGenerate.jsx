import React from "react";
import { useLocation } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import { Link } from "react-router-dom";

const PrintLabourPaymentGenerate = () => {
  const location = useLocation();
  const { generateData, fromDate, toDate, paymentDate, labourName, note } =
    location.state || {};

  if (!generateData) {
    return <div>No data found to print</div>;
  }

  const summaryRow = {
    totalQty: generateData?.totals?.totalQty,
    totalAmount: generateData?.totals?.totalAmount,
  };

  // Flatten all records with associated date
  const allRecords = generateData.data.flatMap((item) =>
    item.details[0].records.map((record) => ({
      ...record,
      date: item.date,
    })),
  );

  return (
    <>
      <LetterHead />
      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/lab-payment-create">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <div className="print-container p-4">
        <div className="mb-6">
          <h5 className="mb-4 text-center text-2xl font-bold">
            Labour Payment Summary
          </h5>

          <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm">
            <p>
              <strong>Labour Name:</strong> {labourName}
            </p>
            <p>
              <strong>From:</strong> {fromDate} <strong>To:</strong> {toDate}
            </p>
            <p>
              <strong>Payment Date:</strong> {paymentDate}
            </p>
          </div>
          {/* {note && (
            <p className='text-center mt-3 text-sm'>
              <strong>Note:</strong> {note}
            </p>
          )} */}
        </div>

        <table className="w-full table-auto border-collapse border text-sm">
          <thead>
            <tr className="">
              <th className="border px-2 py-1">Date</th>
              <th className="border px-2 py-1">Depot Name</th>
              <th className="border px-2 py-1">Qty</th>
              <th className="border px-2 py-1">Amount</th>
              <th className="border px-2 py-1">Transaction No</th>
              <th className="border px-2 py-1">Status</th>
            </tr>
          </thead>
          <tbody>
            {allRecords.map((record, idx) => (
              <tr key={idx}>
                <td className="border px-2 py-1 text-center">{record.date}</td>
                <td className="border px-2 py-1 text-center">
                  {record.depotName}
                </td>
                <td className="border px-2 py-1 text-center">{record.qty}</td>
                <td className="border px-2 py-1 text-center">
                  {record.bAmount}
                </td>
                <td className="border px-2 py-1 text-center">
                  {record.transactionId}
                </td>
                <td className="border px-2 py-1 text-center">
                  {record.status}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td
                className="border px-2 py-1 text-right font-semibold"
                colSpan={2}
              >
                Total
              </td>
              <td className="border px-2 py-1 text-center font-semibold">
                {summaryRow.totalQty} Kg
              </td>
              <td className="border px-2 py-1 text-center font-semibold">
                {summaryRow.totalAmount}
              </td>
              <td className="border px-2 py-1" colSpan={2}></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
};

export default PrintLabourPaymentGenerate;
