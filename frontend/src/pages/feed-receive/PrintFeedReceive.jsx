import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";

import Th from "@/components/ui/print-table/Th";
import Td from "@/components/ui/print-table/Td";
import Button from "@/components/ui/Button";
import LetterHead from "@/components/encaps/print/LetterHead";
import FeedReceiveService from "@/services/FeedReceiveService";

const columns = [
  "ID",
  "Rec Id",
  "Transfer",
  "Tr From",
  "Rec Head",
  "Rec Store",
  "Chalan No",
  "Receive Details",
  "Date",
  "UnLoad By",
  "Status",
];

const PrintFeedReceive = () => {
  const [feedreceives, setFeedReceives] = useState([]);

  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(null);

  async function getAll(sp = null) {
    setLoading(true);

    try {
      let filterRecId;
      let filterReceiveStore;
      let filterTransferFrom;
      let filterChildCategory;
      let filterProduct;
      let filterStatus;
      let start;
      let end;

      const page = 1;
      const limit = 1000;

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

      const data = await new FeedReceiveService().getAll(
        filterRecId,
        filterReceiveStore,
        filterTransferFrom,
        filterChildCategory,
        filterProduct,
        filterStatus,
        start,
        end,
        page,
        limit,
      );

      setFeedReceives(Array.isArray(data?.mergedData) ? data.mergedData : []);

      setError(null);
    } catch (err) {
      console.error(err);

      setFeedReceives([]);

      setError("Failed to fetch Feed Receive data");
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

  /*
   * সব Receive-এর details একসঙ্গে নেওয়া হচ্ছে।
   */
  const allDetails = feedreceives.flatMap((fdr) =>
    Array.isArray(fdr?.details) ? fdr.details : [],
  );

  /*
   * Product-wise total তৈরি করা হচ্ছে।
   */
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
          trBagQty: 0,
          trQty: 0,
          rBagQty: 0,
          rQty: 0,
        };
      }

      result[productId].trBagQty += Number(detail?.bagQty ?? 0);

      result[productId].trQty += Number(detail?.trQty ?? 0);

      result[productId].rBagQty += Number(detail?.rBagQty ?? 0);

      result[productId].rQty += Number(detail?.rQty ?? 0);

      return result;
    }, {}),
  );

  /*
   * পুরো page-এর Grand Total
   */
  const pageTotalTrBag = allDetails.reduce(
    (total, detail) => total + Number(detail?.bagQty ?? 0),
    0,
  );

  const pageTotalTrQty = allDetails.reduce(
    (total, detail) => total + Number(detail?.trQty ?? 0),
    0,
  );

  const pageTotalRBag = allDetails.reduce(
    (total, detail) => total + Number(detail?.rBagQty ?? 0),
    0,
  );

  const pageTotalRQty = allDetails.reduce(
    (total, detail) => total + Number(detail?.rQty ?? 0),
    0,
  );

  if (loading) {
    return <div className="p-5 text-center">Loading Feed Receive data...</div>;
  }

  if (error) {
    return <div className="p-5 text-center text-danger-500">{error}</div>;
  }

  return (
    <div>
      <LetterHead />

      {/* Print এবং Back button */}

      <div className="flex gap-4 print:hidden">
        <Button
          onClick={print}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Link to="/feed-receives">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h5 className="print-black text-center">Feed Receive</h5>

      {/* Product-wise compact summary */}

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
                  Tr:{" "}
                  <b className="ml-0.5">{product.trBagQty.toLocaleString()}</b>
                  B/{product.trQty.toLocaleString()}Kg
                </span>

                <span className="text-slate-400">|</span>

                <span>
                  Rec:{" "}
                  <b className="ml-0.5">{product.rBagQty.toLocaleString()}</b>
                  B/{product.rQty.toLocaleString()}Kg
                </span>
              </div>
            ))}

            {/* Grand Total badge */}

            <div className="print:text-black inline-flex items-center gap-1 whitespace-nowrap rounded border border-primary-400 bg-primary-50 px-2 py-1 text-xs font-bold leading-tight text-primary-700 dark:border-primary-500 dark:bg-primary-900/30 dark:text-primary-200 print:border-slate-700 print:bg-slate-100">
              <span>Grand Total</span>

              <span>|</span>

              <span>
                Tr: {pageTotalTrBag.toLocaleString()}B/
                {pageTotalTrQty.toLocaleString()}Kg
              </span>

              <span>|</span>

              <span>
                Rec: {pageTotalRBag.toLocaleString()}B/
                {pageTotalRQty.toLocaleString()}Kg
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Existing Feed Receive table */}

      <table className="mt-4 min-w-full table-fixed border-collapse border border-slate-600 dark:border-slate-700">
        <thead>
          <tr>
            {columns.map((column, i) => (
              <Th key={i}>{column}</Th>
            ))}
          </tr>
        </thead>

        <tbody className="bg-white">
          {feedreceives.length > 0 ? (
            feedreceives.map((fdr, i) => (
              <tr key={fdr?.id ?? i}>
                <Td>{fdr?.id ?? "N/A"}</Td>

                <Td>{fdr?.recId ?? "N/A"}</Td>

                <Td>{fdr?.feedTransfers?.trId ?? "N/A"}</Td>

                <Td>{fdr?.transferFrom?.name ?? "N/A"}</Td>

                <Td>{fdr?.recHead ?? "N/A"}</Td>

                <Td>{fdr?.recStore?.name ?? "N/A"}</Td>

                <Td>{fdr?.chalanNo ?? "N/A"}</Td>

                {/* Receive Details */}

                <Td className="min-w-[250px] text-sm">
                  {Array.isArray(fdr?.details) && fdr.details.length > 0 ? (
                    fdr.details.map((detail, index) => (
                      <div key={detail?.id ?? index}>
                        {index + 1}.{" "}
                        {detail?.product?.shortName ??
                          detail?.product?.name ??
                          "N/A"}
                        : Tr Qty: {detail?.bagQty ?? 0} Bag (
                        {detail?.trQty ?? 0} Kg) R Qty: {detail?.rBagQty ?? 0}{" "}
                        Bag ({detail?.rQty ?? 0} Kg)
                      </div>
                    ))
                  ) : (
                    <span>N/A</span>
                  )}
                </Td>

                <Td>
                  {fdr?.date ? dayjs(fdr.date).format("MMM D, YYYY") : "N/A"}
                </Td>

                <Td>
                  {fdr?.labInfo?.labourName || fdr?.labInfo?.name
                    ? `${fdr?.labInfo?.labourName ?? ""}${
                        fdr?.labInfo?.labourName && fdr?.labInfo?.name
                          ? " - "
                          : ""
                      }${fdr?.labInfo?.name ?? ""}`
                    : "N/A"}
                </Td>

                <Td>{fdr?.status ?? "N/A"}</Td>
              </tr>
            ))
          ) : (
            <tr>
              <Td colSpan={11} className="py-4 text-center">
                No Feed Receive data found.
              </Td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PrintFeedReceive;
