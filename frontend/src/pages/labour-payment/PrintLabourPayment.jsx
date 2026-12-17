import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import LabourPaymentService from "@/services/LabourPaymentService";

const columns = [
  "ID",
  "Labour",
  "Bill S Date",
  "Bill E Date",
  "Payment Date",
  "Total Qty",
  "Total Amount",
  "Price Info",
  "Note",
  "Bill Status",
  "Status",
];

const PrintLabourPayment = () => {
  // LabourPayment list

  const [labourPayments, setLabourPayments] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterLabour, filterStatus, start, end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterLabour = sp.get("filterLabour");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LabourPaymentService().getAll(
        filterLabour,
        filterStatus,
        start,
        end,
      );
      setLabourPayments(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch Labour Payment data");
    } finally {
      setLoading(false);
    }
  }

  function print() {
    window.print();
  }

  // Runs once, to get data
  useEffect(() => {
    getAll(searchParams);
  }, []);

  return (
    <div>
      <LetterHead />

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={() => print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/lab-payments">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h2 className="mb-4 text-center text-xl font-bold">Labour Payment</h2>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {labourPayments.map((lbp, i) => (
            <tr key={i}>
              <Td>{lbp.id}</Td>
              <Td>{`${lbp?.labInfo?.labourName}`}</Td>
              <Td>{dayjs(lbp.billStartDate).format("MMM D, YYYY")}</Td>
              <Td>{dayjs(lbp.billEndDate).format("MMM D, YYYY")}</Td>
              <Td>{dayjs(lbp.paymentDate).format("MMM D, YYYY")}</Td>
              <Td>{lbp.totalQty}</Td>
              <Td>{lbp.totalAmount}</Td>
              <Td>{lbp.priceInfo}</Td>
              <Td>{lbp.note}</Td>
              <Td>{lbp.billStatus}</Td>
              <Td>{lbp.status}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-bold">
            <td
              colSpan={5}
              className="border border-slate-600 px-2 py-1 text-right text-sm"
            >
              Total
            </td>
            <td className="border border-slate-600 px-2 py-1 text-center text-sm">
              {labourPayments.reduce(
                (sum, item) => sum + (Number(item.totalQty) || 0),
                0,
              )}
            </td>
            <td className="border border-slate-600 px-2 py-1 text-center text-sm">
              {labourPayments
                .reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0)
                .toFixed(2)}
            </td>
            <td colSpan={4} className="border border-slate-600 px-2 py-1"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default PrintLabourPayment;
