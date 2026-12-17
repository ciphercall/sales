import { useState, useEffect } from "react";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import LabourDetailService from "@/services/LabourDetailService";

const columns = [
  "ID",
  "Labour",
  "Depot",
  "Unit",
  "Tr Date",
  "Tr No",
  "Tr Type",
  "Work Type",
  "Qty",
  "B Amount",
  "Note",
  "Pay Status",
  "Status",
];

const PrintLabourDetail = () => {
  // LabourDetail list

  const [labourDetails, setLabourDetails] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  //console.log('This ');

  // async function getAll(sp = null) {
  //   try {
  //     // Declare variables like this
  //     let filterLabour,
  //       filterDepot,
  //       filterTransaction,
  //       filterWorkType,
  //       filterTransactionType,
  //       filterStatus,
  //       start,
  //       end;
  //     // if sp exists then take the values conditionally
  //     if (sp) {
  //       filterLabour = sp.get("filterLabour");
  //       filterDepot = sp.get("filterDepot");
  //       filterTransaction = sp.get("filterTransaction");
  //       filterWorkType = sp.get("filterWorkType");
  //       filterTransactionType = sp.get("filterTransactionType");
  //       filterStatus = sp.get("filterStatus");
  //       start = sp.get("start");
  //       end = sp.get("end");
  //     }
  //     const filters = [
  //       filterLabour,
  //       filterDepot,
  //       filterTransaction,
  //       filterWorkType,
  //       filterTransactionType,
  //       filterStatus,
  //       start,
  //       end,
  //     ];
  //     const service = new LabourDetailService();
  //     // Preserve the original print request without pagination parameters.
  //     const data = await service.getAll(...filters, null);
  //     if (!Array.isArray(data?.mergedData)) {
  //       throw new Error("Invalid Labour Detail response");
  //     }
  //     setLabourDetails(data.mergedData);
  //     setError(null);
  //   } catch (err) {
  //     console.error(err);
  //     setError("Failed to fetch Labour Detail data");
  //   } finally {
  //     setLoading(false);
  //   }
  // }

  async function getAll(sp = null) {
    try {
      let filterLabour,
        filterDepot,
        filterTransaction,
        filterWorkType,
        filterTransactionType,
        filterStatus,
        start,
        end;

      if (sp) {
        filterLabour = sp.get("filterLabour");
        filterDepot = sp.get("filterDepot");
        filterTransaction = sp.get("filterTransaction");
        filterWorkType = sp.get("filterWorkType");
        filterTransactionType = sp.get("filterTransactionType");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }

      const filters = [
        filterLabour,
        filterDepot,
        filterTransaction,
        filterWorkType,
        filterTransactionType,
        filterStatus,
        start,
        end,
      ];

      const service = new LabourDetailService();

      /*
       * ============================================================
       * PRINT PAGE = FETCH ALL PAGINATED DATA
       * ============================================================
       */

      const PRINT_LIMIT = 200;

      // First page
      const firstResponse = await service.getAll(...filters, 1, PRINT_LIMIT);

      const firstPageData = Array.isArray(firstResponse?.mergedData)
        ? firstResponse.mergedData
        : [];

      const total = Number(firstResponse?.total || firstPageData.length);

      const totalPages = Math.ceil(total / PRINT_LIMIT);

      let allData = [...firstPageData];

      /*
       * More pages থাকলে সব page fetch করবে
       */
      if (totalPages > 1) {
        const requests = [];

        for (let page = 2; page <= totalPages; page++) {
          requests.push(service.getAll(...filters, page, PRINT_LIMIT));
        }

        const responses = await Promise.all(requests);

        responses.forEach((response) => {
          if (Array.isArray(response?.mergedData)) {
            allData = [...allData, ...response.mergedData];
          }
        });
      }

      setLabourDetails(allData);

      setError(null);
    } catch (err) {
      console.error("Print Labour Detail Error:", err);

      setLabourDetails([]);

      setError("Failed to fetch Labour Detail data");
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

  if (loading) return <p role="status">Loading Labour Details...</p>;
  if (error) return <p role="alert">{error}</p>;

  const totalQty = labourDetails.reduce(
    (sum, lbd) => sum + (parseFloat(lbd.qty) || 0),
    0,
  );
  const totalBAmount = labourDetails.reduce(
    (sum, lbd) => sum + (parseFloat(lbd.bAmount) || 0),
    0,
  );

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
        <Link to="/lab-details">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Labour Details</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {labourDetails.map((lbd, i) => (
            <tr key={i}>
              <Td>{lbd.id}</Td>
              <Td>{`${lbd?.labInfo?.labourName}`}</Td>
              <Td>{lbd.depot?.name}</Td>
              <Td>{lbd.unit?.name}</Td>
              <Td>{dayjs(lbd.tDate).format("MMM D, YYYY")}</Td>
              <Td>{lbd.transactionId}</Td>
              <Td>{lbd.transactionType}</Td>
              <Td>{lbd.workType}</Td>
              <Td>{lbd.qty}</Td>
              <Td>{lbd.bAmount}</Td>
              <Td>{lbd.note || "-"}</Td>
              <Td>{lbd.payStatus}</Td>
              <Td>{lbd.status}</Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={8} className="text-right font-bold">
              Total:
            </td>
            <Td className="font-bold">{totalQty}</Td>
            <Td className="font-bold">{totalBAmount.toFixed(2)}</Td>
            <td colSpan={2} className="border border-slate-600 px-2 py-1"></td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

export default PrintLabourDetail;
