import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import TransactionImageService from "@/services/TransactionImageService.js";
import LetterHead from "@/components/encaps/print/LetterHead";

const service = new TransactionImageService();

export default function TransactionImagePrint() {
  const [searchParams] = useSearchParams();

  const [rows, setRows] = useState([]);

  const [loading, setLoading] = useState(true);

  const filters = useMemo(
    () => ({
      transaction_id: searchParams.get("transaction_id") || "",

      camera_no: searchParams.get("camera_no") || "",

      weighing_id: searchParams.get("weighing_id") || "",

      sector_id: searchParams.get("sector_id") || "",

      mode: searchParams.get("mode") || "",

      ingest_status: searchParams.get("ingest_status") || "",

      start_date: searchParams.get("start_date") || "",

      end_date: searchParams.get("end_date") || "",
    }),
    [searchParams],
  );

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);

        const response = await service.getAllForPrint(filters);

        setRows(response);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [filters]);

  return (
    <>
      <style>
        {`
            @page {
              size: A4 landscape;
              margin: 8mm;
            }
  
            @media print {
              .no-print {
                display: none !important;
              }
  
              body {
                background: white !important;
                color: black !important;
              }
  
              thead {
                display: table-header-group;
              }
  
              tr {
                page-break-inside: avoid;
              }
            }
          `}
      </style>

      <div className="text-black bg-white p-4">
        {/* buttons */}
        <div className="no-print mb-4 flex justify-between">
          <button
            onClick={() => window.close()}
            className="rounded bg-slate-600 px-4 py-2 text-white"
          >
            Close
          </button>

          <button
            onClick={() => window.print()}
            className="rounded bg-blue-600 px-4 py-2 text-white"
          >
            Print
          </button>
        </div>

        {/* Letter Head */}
        <LetterHead />
        {/* Header */}
        <div className="mb-4 text-center">
          {/* <h1 className="text-xl font-bold">Demo Trading Ltd.</h1> */}

          <h2 className="text-lg font-semibold">Transaction Image</h2>

          <p className="text-xs">
            Generated: {new Date().toLocaleString("en-GB")}
          </p>
        </div>

        {/* Filter Summary */}
        {/* <div className="mb-3 grid grid-cols-4 gap-2 border p-2 text-[10px]">
          <div>
            Transaction: <strong>{filters.transaction_id || "All"}</strong>
          </div>

          <div>
            Camera: <strong>{filters.camera_no || "All"}</strong>
          </div>

          <div>
            Mode: <strong>{filters.mode || "All"}</strong>
          </div>

          <div>
            Status: <strong>{filters.ingest_status || "All"}</strong>
          </div>

          <div>
            Weighing ID: <strong>{filters.weighing_id || "All"}</strong>
          </div>

          <div>
            Sector ID: <strong>{filters.sector_id || "All"}</strong>
          </div>

          <div>
            From: <strong>{filters.start_date || "All"}</strong>
          </div>

          <div>
            To: <strong>{filters.end_date || "All"}</strong>
          </div>
        </div> */}

        {/* Table */}
        <table className="w-full border-collapse text-[9px]">
          <thead>
            <tr className="bg-gray-200">
              <th className="border-black border p-1">SL</th>

              <th className="border-black border p-1">Image</th>

              <th className="border-black border p-1">Transaction</th>

              <th className="border-black border p-1">Camera</th>

              <th className="border-black border p-1">Captured</th>

              <th className="border-black border p-1">Weighing</th>

              <th className="border-black border p-1">Sector</th>

              <th className="border-black border p-1">Mode</th>

              <th className="border-black border p-1">Status</th>

              <th className="border-black border p-1">Storage</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={10}
                  className="border-black border py-5 text-center"
                >
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="border-black border py-5 text-center"
                >
                  No records found
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={row.id}>
                  <td className="border-black border p-1 text-center">
                    {index + 1}
                  </td>

                  <td className="border-black border p-1 text-center">
                    {row.image_url ? (
                      <img
                        src={row.image_url}
                        alt=""
                        className="mx-auto h-12 w-16 object-cover"
                      />
                    ) : (
                      "-"
                    )}
                  </td>

                  <td className="border-black border p-1">
                    {row.transaction_id || "-"}
                  </td>

                  <td className="border-black border p-1">
                    {row.camera_no || "-"}
                  </td>

                  <td className="border-black border p-1">
                    {row.captured_at || "-"}
                  </td>

                  <td className="border-black border p-1">
                    {row.weighing_id || "-"}
                  </td>

                  <td className="border-black border p-1">
                    {row.sector_id || "-"}
                  </td>

                  <td className="border-black border p-1">{row.mode || "-"}</td>

                  <td className="border-black border p-1">
                    {row.ingest_status || "-"}
                  </td>

                  <td className="border-black border p-1">
                    {row.storage_backend || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="mt-3 flex justify-between text-[10px]">
          <span>
            Total Records: <strong>{rows.length}</strong>
          </span>

          <span>Printed: {new Date().toLocaleString("en-GB")}</span>
        </div>
      </div>
    </>
  );
}
