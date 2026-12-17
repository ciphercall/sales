import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import LbReceiveService from "@/services/LbReceiveService";

const columns = [
  "ID",
  "Rec Id",
  "Transfer",
  "Tr From",
  "Rec Head",
  "Rec Store",
  "Chalan No",
  "Date",
  "UnLoad By",
  "Status",
];

const PrintLbReceive = () => {
  // birdReceive list
  const [feedreceives, setFeedReceives] = useState([]);
  // This gets the params from URL
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const birdType = String(searchParams.get("birdType") || "all").toLowerCase();

  const statementTitle =
    birdType === "live"
      ? "Live Bird Receive"
      : birdType === "cull"
        ? "Cull Bird Receive"
        : "Live & Cull Bird Receive";

  //console.log('This ');

  async function getAll(sp = null) {
    try {
      // Declare variables like this
      let filterRecId,
        filterReceiveStore,
        filterTransferFrom,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1, // Default to page 1 (1-based)
        limit = 1000;
      // if sp exists then take the values conditionally
      if (sp) {
        filterRecId = sp.get("filterRecId");
        filterReceiveStore = sp.get("filterReceiveStore");
        filterTransferFrom = sp.get("filterTransferFrom");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }
      const data = await new LbReceiveService().getAll(
        filterRecId,
        filterReceiveStore,
        filterTransferFrom,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page, // Pass 1-based page to API
        limit,
      );
      //setFeedReceives(data);
      //setFeedReceives(data.mergedData);

      const receiveData = data?.mergedData || [];

      const filteredReceiveData = receiveData.filter((receive) => {
        const transferId = String(
          receive?.lbTransfers?.trId || "",
        ).toUpperCase();

        if (birdType === "live") {
          return transferId.startsWith("LBT");
        }

        if (birdType === "cull") {
          return transferId.startsWith("CBT");
        }

        return transferId.startsWith("LBT") || transferId.startsWith("CBT");
      });

      setFeedReceives(filteredReceiveData);

      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch Bird Receive data");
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
        <Link to="/lb-receives">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      {/* <h5 className="print-black text-center">Bird Receive</h5> */}
      <h5 className="print-black text-center"> {statementTitle}</h5>
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {feedreceives.map((fdr, i) => (
            <tr key={i}>
              <Td>{fdr.id}</Td>
              <Td>{fdr.recId}</Td>
              <Td>{`${fdr?.lbTransfers?.trId}`}</Td>
              <Td>{fdr.transferFrom?.name}</Td>
              <Td>{fdr.recHead}</Td>
              <Td>{fdr.recStore?.name}</Td>
              <Td>{fdr.chalanNo}</Td>
              <Td>{dayjs(fdr.date).format("MMM D, YYYY")}</Td>
              <Td>{`${fdr?.labInfo?.labourName}-${fdr?.labInfo?.name}`}</Td>
              <Td>{fdr.status}</Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PrintLbReceive;
