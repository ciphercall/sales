
import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";

import Th from "@/old/components/ui/print-table/Th.jsx";
import Td from "@/old/components/ui/print-table/Td.jsx";
import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import EggReceiveService from "@/services/EggReceiveService.js";

const columns = [
  "ID",
  "Rec Id",
  "Date",
  "Transfer",
  "Tr From",
  "Rec Head",
  "Rec Store",
  "Chalan No",
  "Receive Details",
  "UnLoad By",
  "Status",
];

const formatQty = (value) =>
  Number(value ?? 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  });

const PrintEggReceive = () => {
  const [eggreceives, setEggReceives] = useState([]);
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function getAll(sp = null) {
    setLoading(true);

    try {
      let filterRecId,
        filterTransferFrom,
        filterReceiveStore,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page = 1,
        limit = 1000;

      if (sp) {
        filterRecId = sp.get("filterRecId");
        filterTransferFrom = sp.get("filterTransferFrom");
        filterReceiveStore = sp.get("filterReceiveStore");
        filterChildCategory = sp.get("filterChildCategory");
        filterProduct = sp.get("filterProduct");
        filterStatus = sp.get("filterStatus");
        start = sp.get("start");
        end = sp.get("end");
      }

      const data = await new EggReceiveService().getAll(
        filterRecId,
        filterTransferFrom,
        filterReceiveStore,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit
      );

      setEggReceives(
        Array.isArray(data?.mergedData)
          ? data.mergedData
          : []
      );

      setError(null);
    } catch (err) {
      console.error(err);
      setEggReceives([]);
      setError("Failed to fetch Egg Receive data");
    } finally {
      setLoading(false);
    }
  }

  function print() {
    window.print();
  }

  useEffect(() => {
    getAll(searchParams);
  }, []);

  // All Egg Receive Details
  const allDetails = eggreceives.flatMap((egr) =>
    Array.isArray(egr?.details) ? egr.details : []
  );

  // Product-wise Transfer and Receive Totals
  const productWiseTotals = Object.values(
    allDetails.reduce((result, detail) => {
      const productId =
        detail?.product?.id ??
        detail?.product?.productId ??
        detail?.productId ??
        detail?.product?.productName ??
        "unknown";

      const productName =
        detail?.product?.shortName ??
        detail?.product?.productName ??
        detail?.product?.name ??
        "N/A";

      if (!result[productId]) {
        result[productId] = {
          productId,
          productName,
          trQty: 0,
          rQty: 0,
        };
      }

      result[productId].trQty += Number(
        detail?.trQty ?? 0
      );

      result[productId].rQty += Number(
        detail?.rQty ?? 0
      );

      return result;
    }, {})
  );

  // Grand Total Transfer Quantity
  const pageTotalTrQty = allDetails.reduce(
    (total, detail) =>
      total + Number(detail?.trQty ?? 0),
    0
  );

  // Grand Total Receive Quantity
  const pageTotalRQty = allDetails.reduce(
    (total, detail) =>
      total + Number(detail?.rQty ?? 0),
    0
  );

  if (loading) {
    return (
      <div className="p-5 text-center">
        Loading Egg Receive data...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-5 text-center text-danger-500">
        {error}
      </div>
    );
  }

  return (
    <div>
      <LetterHead />

      <div className="flex print:hidden gap-4">
        <Button
          onClick={print}
          text="Print"
          icon="heroicons:printer"
          className="bg-success-600 btn-sm text-white"
        />

        <Link to="/old-egg-inventory/egg-receives">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="bg-primary-600 btn-sm text-white"
          />
        </Link>
      </div>

      <h2 className="text-xl font-bold text-center mb-2">
        Egg Receive
      </h2>

      {/* Product-wise Compact Summary */}
      {productWiseTotals.length > 0 && (
        <div className="mt-1">
          <div className="mb-1 flex flex-wrap items-center justify-center gap-1">

            {productWiseTotals.map((product) => (
              <div
                key={product.productId}
                className="print:text-black inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-300 bg-white px-2 py-1 text-xs leading-tight text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 print:border-slate-500 print:bg-white"
              >
                <span className="font-bold">
                  {product.productName}
                </span>

                <span className="text-slate-400">|</span>

                <span>
                  Tr:{" "}
                  <b className="ml-0.5">
                    {formatQty(product.trQty)}
                  </b>
                  Pcs
                </span>

                <span className="text-slate-400">|</span>

                <span>
                  Rec:{" "}
                  <b className="ml-0.5">
                    {formatQty(product.rQty)}
                  </b>
                  Pcs
                </span>
              </div>
            ))}

            {/* Grand Total */}
            <div className="print:text-black inline-flex items-center gap-1 whitespace-nowrap rounded border border-primary-400 bg-primary-50 px-2 py-1 text-xs font-bold leading-tight text-primary-700 dark:border-primary-500 dark:bg-primary-900/30 dark:text-primary-200 print:border-slate-700 print:bg-slate-100">

              <span>Grand Total</span>

              <span>|</span>

              <span>
                Tr: {formatQty(pageTotalTrQty)}Pcs
              </span>

              <span>|</span>

              <span>
                Rec: {formatQty(pageTotalRQty)}Pcs
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Existing Egg Receive Table */}
      <table className="mt-4 min-w-full border border-slate-600 table-fixed dark:border-slate-700 border-collapse">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>

        <tbody className="bg-white">
          {eggreceives.length > 0 ? (
            eggreceives.map((egr, i) => (
              <tr key={egr?.id ?? i}>
                <Td>{egr?.id ?? "N/A"}</Td>

                <Td>{egr?.recId ?? "N/A"}</Td>

                <Td>
                  {egr?.date
                    ? dayjs(egr.date).format("MMM D, YYYY")
                    : "N/A"}
                </Td>

                <Td>
                  {egr?.eggTransfers?.trId ?? "N/A"}
                </Td>

                <Td>
                  {egr?.transferFrom?.name ?? "N/A"}
                </Td>

                <Td>{egr?.recHead ?? "N/A"}</Td>

                <Td>
                  {egr?.recStore?.name ?? "N/A"}
                </Td>

                <Td>{egr?.chalanNo ?? "N/A"}</Td>

                {/* Receive Details */}
                <Td className="min-w-[250px] text-sm">
                  {Array.isArray(egr?.details) &&
                  egr.details.length > 0 ? (
                    egr.details.map((detail, index) => (
                      <div key={detail?.id ?? index}>
                        {index + 1}.{" "}
                        {detail?.product?.shortName ??
                          detail?.product?.productName ??
                          detail?.product?.name ??
                          "N/A"}
                        : Tr Qty:{" "}
                        {formatQty(detail?.trQty)} Pcs
                        {" "}R Qty:{" "}
                        {formatQty(detail?.rQty)} Pcs
                      </div>
                    ))
                  ) : (
                    <span>N/A</span>
                  )}
                </Td>

                <Td>{egr?.unLoadBy ?? "N/A"}</Td>

                <Td>{egr?.status ?? "N/A"}</Td>
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={columns.length}
                className="py-4 text-center border border-slate-600"
              >
                No Egg Receive data found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PrintEggReceive;
