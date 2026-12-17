import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import LabourInfoService from "@/services/LabourInfoService";

const columns = [
  "ID",
  "Name",
  "concern Person",
  "Depot",
  "Con Date",
  "Exp Date",
  "Contact No",
  "Location",
  "Unit",
  "F Price",
  "C Price",
  "O Price",
  "Payment Cycle",
  "Payment Type",
  "Payment Info",
  "Note",
  "Status",
];

const PrintLabourInfo = () => {
  // LabourInfo list

  const [labourInfos, setLabourInfos] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterConcernPerson,
        filterDepot,
        filterPaymentCycle,
        filterStatus,
        start,
        end;
      // if sp exists then take the values conditionally
      if (sp) {
        filterConcernPerson = sp.get("filterConcernPerson");
        filterDepot = sp.get("filterDepot");
        filterPaymentCycle = sp.get("filterPaymentCycle");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LabourInfoService().getAll(
        filterConcernPerson,
        filterDepot,
        filterPaymentCycle,
        filterStatus,
        start,
        end,
      );
      setLabourInfos(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch Labour Info data");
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
        <Link to="/lab-infos">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Labour Info</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {labourInfos.map((lbi, i) => (
            <tr key={i}>
              <Td>{lbi.id}</Td>
              <Td>{lbi.labourName}</Td>
              <Td>{lbi.concernPerson}</Td>
              <Td>{lbi.depot?.name}</Td>
              <Td>{dayjs(lbi.contactDate).format("MMM D, YYYY")}</Td>
              <Td>{dayjs(lbi.expDate).format("MMM D, YYYY")}</Td>
              <Td>{lbi.contactNo}</Td>
              <Td>{lbi.location}</Td>
              <Td>{lbi.unit?.name}</Td>
              <Td>{lbi.fPrice}</Td>
              <Td>{lbi.cPrice}</Td>
              <Td>{lbi.oPrice}</Td>
              <Td>{lbi.paymentCycle}</Td>
              <Td>{lbi.paymentType}</Td>
              <Td>{lbi.paymentInfo}</Td>
              <Td>{lbi.note}</Td>
              <Td>{lbi.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintLabourInfo;
