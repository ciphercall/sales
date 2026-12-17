import { useState, useEffect } from "react";
import Card from "@/components/ui/Card";
import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
// Services
import { Link, useSearchParams } from "react-router-dom";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import dayjs from "dayjs";
import FeedTransferService from "@/services/FeedTransferService";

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

const PrintFeedTransfer = () => {
  // feedTransfer list
  const [feedtransfers, setFeedTransfers] = useState([]);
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
      const data = await new FeedTransferService().getAll(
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
      //setFeedTransfers(data);
      setFeedTransfers(data.mergedData);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch Feed Transfer data");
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

  const allDetails = feedtransfers.flatMap((transfer) =>
    Array.isArray(transfer?.details) ? transfer.details : [],
  );

  const productWiseTotals = Object.values(
    allDetails.reduce((result, detail) => {
      const productId =
        detail?.productId ??
        detail?.product?.id ??
        detail?.product?.shortName ??
        "unknown";

      const productName =
        detail?.product?.shortName ?? detail?.product?.name ?? "N/A";

      if (!result[productId]) {
        result[productId] = {
          productId,
          productName,
          bagQty: 0,
          qty: 0,
        };
      }

      result[productId].bagQty += Number(detail?.bagQty ?? 0);

      result[productId].qty += Number(detail?.qty ?? 0);

      return result;
    }, {}),
  );

  const pageTotalBag = allDetails.reduce(
    (total, detail) => total + Number(detail?.bagQty ?? 0),
    0,
  );

  const pageTotalQty = allDetails.reduce(
    (total, detail) => total + Number(detail?.qty ?? 0),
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
        <Link to="/feed-transfers">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>
      <h5 className="print-black text-center">Feed Transfer</h5>
      {/* Product-wise compact transfer summary */}

      {productWiseTotals.length > 0 && (
        <div className="mt-1">
          <div className="mb-1 flex flex-wrap items-center justify-center gap-1">
            {productWiseTotals.map((product) => (
              <div
                key={product.productId}
                className="print:text-black inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs leading-tight text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 print:border-slate-500 print:bg-white"
              >
                <span className="font-bold">{product.productName}</span>

                <span className="text-slate-400">|</span>

                <span>
                  Transfer:
                  <b className="ml-0.5">{product.bagQty.toLocaleString()}</b>
                  B/{product.qty.toLocaleString()}Kg
                </span>
              </div>
            ))}

            {/* Grand Total badge */}

            <div className="print:text-black inline-flex items-center gap-1 whitespace-nowrap rounded border border-primary-400 bg-primary-50 px-2 py-1 text-xs font-bold leading-tight text-primary-700 dark:border-primary-500 dark:bg-primary-900/30 dark:text-primary-200 print:border-slate-700 print:bg-slate-100">
              <span>Grand Total</span>

              <span>|</span>

              <span>
                {pageTotalBag.toLocaleString()}B/
                {pageTotalQty.toLocaleString()}Kg
              </span>
            </div>
          </div>
        </div>
      )}
      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white">
          {feedtransfers.map((etr, i) => (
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
                    {detail.bagQty || 0}Bag ({detail.qty || 0}Kg)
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

export default PrintFeedTransfer;
