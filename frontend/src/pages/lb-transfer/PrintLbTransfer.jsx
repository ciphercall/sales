import { useState, useMemo, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import LbTransferService from "@/services/LbTransferService";

const columns = [
  "ID",
  "Tr Id",
  "Tr Date",
  // 'Tr Head',
  // 'Tr Type',
  "Transfer H & T",
  "Transfer From",
  "Transfer To",
  "Transfer Details",
  "Transport & Driver",
  // 'Transport Type',
  // 'Driver Name',
  // 'Mobile',
  // 'Vehicle No',
  "Load By",
  "Note",
  "Status",
];

const PrintLbTransfer = () => {
  // lbTransfer list
  const [lbtransfers, setLbTransfers] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterTrId,
        filterTransferHead,
        filterFromStore,
        filterToStore,
        filterChildCategory,
        filterProduct,
        filterTrType,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterTrId = sp.get("filterTrId");
        filterTransferHead = sp.get("filterTransferHead");
        filterFromStore = sp.get("filterFromStore");
        filterToStore = sp.get("filterToStore");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterTrType = sp.get("filterTrType");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LbTransferService().getAll(
        filterTrId,
        filterTransferHead,
        filterFromStore,
        filterToStore,
        filterChildCategory,
        filterProduct,
        filterTrType,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setLbTransfers(data);
      setLbTransfers(data.mergedData);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch Bird Transfer data");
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

  ///
  const statementTitle = useMemo(() => {
    const birdType = String(
      searchParams.get("birdType") || "all",
    ).toLowerCase();

    if (birdType === "live") {
      return "Live Bird Transfer";
    }

    if (birdType === "cull") {
      return "Cull Bird Transfer";
    }

    return "Live & Cull Bird Transfer";
  }, [searchParams]);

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
        <Link to="/lb-transfers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      {/* <h5 className="print-black text-center">Bird Transfer</h5> */}
      <h2
        className="mb-2 text-center text-xl font-bold"
        style={{ fontWeight: "bold" }}
      >
        {/* Live Bird Transfer */}
        {statementTitle}
      </h2>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {lbtransfers.map((etr, i) => (
            <tr key={i}>
              <Td>{etr.id}</Td>
              <Td>{etr.trId}</Td>
              <Td>{dayjs(etr.date).format("MMM D, YYYY")}</Td>
              {/* <Td>{etr.transferHead}</Td>
              <Td>{etr.trType}</Td> */}
              <Td>
                <strong>Transfer Head:</strong>
                {etr.transferHead} <br />
                <strong>Transfer Type:</strong>
                {etr.trType}
              </Td>
              <Td>{etr.fromStore?.name}</Td>
              <Td>{etr.tStore?.name}</Td>
              <Td className="min-w-[210px] text-sm">
                {etr.details?.map((detail, index) => (
                  <div key={index}>
                    {index + 1}. {detail.product?.shortName || "N/A"}:{" "}
                    {detail.qty || "N/A"}Kg ({detail.pcsQty || "N/A"}Pcs)
                  </div>
                ))}
              </Td>
              <Td>
                <strong>Transport Type:</strong>
                {etr.transportType || "N/A"} <br />
                <strong>Vehicle No:</strong>
                {etr.vehicleNo || "N/A"}
                <br />
                <strong>D Name:</strong>
                {etr.driverName || "N/A"}
                <br />
                <strong>D Phone:</strong>
                {etr.mobile || "N/A"}
              </Td>
              {/* <Td>{etr.transportType}</Td>
              <Td>{etr.driverName}</Td>
              <Td>{etr.mobile}</Td>
              <Td>{etr.vehicleNo}</Td> */}
              <Td>{`${etr?.labInfo?.labourName}-${etr?.labInfo?.name}`}</Td>
              <Td>{etr.note}</Td>
              <Td>{etr.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintLbTransfer;
