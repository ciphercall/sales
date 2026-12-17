import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";

import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import Signature from "@/old/components/ui/Signature.jsx";
import EmpSalesGroupService from "@/services/EmpSalesGroupService.js";

const nf = (value) =>
  Number(value || 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  });

const safeDate = (value) => {
  const date = dayjs(value);
  return date.isValid() ? date.format("DD-MM-YYYY") : "-";
};

const formatSalesPerson = (person) => {
  const rawName = String(person?.employeeName || "").trim();

  if (!rawName) return "-";

  return rawName.replace(/\s*\(emp-[^)]+\)\s*$/i, "").trim();
};

const parseCsv = (value) => {
  const text = String(value || "").trim();

  if (!text || text === "all") {
    return [];
  }

  return text
    .split(",")
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item) => item !== "all");
};

export default function CullBirdDealerSaleReportPrint() {
  const [searchParams] = useSearchParams();
  const service = useMemo(() => new EmpSalesGroupService(), []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resp, setResp] = useState({
    filters: {},
    totals: {},
    data: [],
  });

  const queryKey = searchParams.toString();

  const startDate =
    searchParams.get("startDate") ||
    dayjs().startOf("month").format("YYYY-MM-DD");

  const endDate = searchParams.get("endDate") || dayjs().format("YYYY-MM-DD");

  const depotIds = parseCsv(searchParams.get("depotId"));
  const zoneId = searchParams.get("zoneId") || "";
  const dealerIds = parseCsv(searchParams.get("dealerId"));

  const dateRangeLabel = `${safeDate(startDate)} to ${safeDate(endDate)}`;

  useEffect(() => {
    let mounted = true;

    const loadReport = async () => {
      setLoading(true);
      setError("");

      try {
        const result = await service.getCullBirdDealerSaleSummary({
          depotId: depotIds,
          zoneId,
          dealerId: dealerIds,
          startDate,
          endDate,
        });

        if (!mounted) return;

        setResp({
          filters: result?.filters || {},
          totals: result?.totals || {},
          data: Array.isArray(result?.data) ? result.data : [],
        });
      } catch (err) {
        if (!mounted) return;

        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to load Cull Bird dealer sale print report",
        );

        setResp({
          filters: {},
          totals: {},
          data: [],
        });
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadReport();

    return () => {
      mounted = false;
    };
  }, [service, queryKey]);

  const totals = resp?.totals || {};
  const rows = resp?.data || [];

  return (
    <div className="print-black p-4">
      <style>
        {`
          @media print {
            @page {
              size: A4 landscape;
              margin: 8mm;
            }

            body {
              color: black !important;
              background: white !important;
            }

            .print-black {
              color: black !important;
            }

            table,
            th,
            td {
              color: black !important;
              border-color: black !important;
            }

            .print-hidden {
              display: none !important;
            }

            tr {
              page-break-inside: avoid;
            }
          }
        `}
      </style>

      <LetterHead />

      <div className="print-hidden flex gap-4">
        <Button
          onClick={() => window.print()}
          text="Print"
          icon="heroicons:printer"
          className="btn-sm bg-success-600 text-white"
        />

        <Link to="/old-all-sales-reports/cull-bird-dealer-sale-report">
          <Button
            text="Go Back"
            icon="heroicons:arrow-left"
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <h6 className="print-black mt-4 text-center">
        Cull Bird Dealer Sale Report
      </h6>

      <div className="print-black mt-2 text-center text-sm">
        <div>
          <b>Date Range:</b> {dateRangeLabel}
        </div>

        <div className="text-xs">
          <b>Printed At:</b> {dayjs().format("DD-MM-YYYY hh:mm A")}
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="print-black">Loading...</div>
        ) : error ? (
          <div className="print-black">{error}</div>
        ) : rows.length ? (
          <table className="w-full table-auto border-collapse border border-gray-300 text-[10px]">
            <thead>
              <tr>
                <th className="w-[35px] border border-gray-300 p-2 text-center">
                  SN
                </th>
                <th className="border border-gray-300 p-2 text-left">Dealer</th>

                <th className="border border-gray-300 p-2 text-center">
                  Balance
                </th>

                <th className="border border-gray-300 p-2 text-right">
                  S Qty (KG)
                </th>

                <th className="border border-gray-300 p-2 text-right">
                  S Qty (PCS)
                </th>

                <th className="border border-gray-300 p-2 text-right">
                  S Amount
                </th>

                <th className="border border-gray-300 p-2 text-right">
                  PR Total
                </th>

                <th className="border border-gray-300 p-2 text-right">
                  Due Limit
                </th>

                <th className="border border-gray-300 p-2 text-right">
                  Due Amount
                </th>

                <th className="border border-gray-300 p-2 text-left">
                  Company Wise Received
                </th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.dealerId || "dealer"}-${index}`}>
                  <td className="w-[35px] border border-gray-300 p-2 text-center">
                    {index + 1}
                  </td>
                  {/* <td className="border border-gray-300 p-2">
                    <div className="font-bold">{row.tradeName || "-"}</div>
                  </td> */}
                  <td className="border border-gray-300 p-2">
                    <div className="font-bold">{row.tradeName || "-"}</div>

                    {Array.isArray(row.salesPersons) &&
                    row.salesPersons.length > 0 ? (
                      <div className="mt-1">
                        <div className="text-[8px] font-semibold uppercase">
                          Sales Person
                        </div>

                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.salesPersons.map((person, index) => (
                            <span
                              key={`${person?.employeeId || "emp"}-${index}`}
                              className="rounded border border-gray-400 px-1.5 py-0.5 text-[8px] font-semibold"
                            >
                              {formatSalesPerson(person)}
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </td>

                  <td className="border border-gray-300 p-2 text-center">
                    <div className="font-medium">
                      C: {nf(row.currentBalance)}
                    </div>

                    <div className="font-medium">
                      L:{" "}
                      {row.ledgerRunningBalance === null ||
                      row.ledgerRunningBalance === undefined
                        ? "-"
                        : nf(row.ledgerRunningBalance)}
                    </div>
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {nf(row.totalSaleQty)}
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {nf(row.totalSalePcs)}
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {nf(row.totalSaleAmount)}
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {nf(row.companyWiseReceivedTotal)}
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {nf(row.dueLimit)}
                  </td>

                  <td className="border border-gray-300 p-2 text-right">
                    {nf(row.dueAmount)}
                  </td>

                  <td className="border border-gray-300 p-2">
                    {(row.companyWiseReceived || []).length ? (
                      <ul className="list-disc pl-4 text-[9px]">
                        {row.companyWiseReceived.map(
                          (company, companyIndex) => (
                            <li key={companyIndex}>
                              {company.companyName || "-"} :{" "}
                              {nf(company.amount)}
                            </li>
                          ),
                        )}
                      </ul>
                    ) : (
                      <span>-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>

            <tfoot>
              <tr className="font-bold">
                <td className="border border-gray-300 p-2 text-center">-</td>

                <td className="border border-gray-300 p-2 text-right">TOTAL</td>

                <td className="border border-gray-300 p-2 text-center">
                  <div className="font-medium">
                    C: {nf(totals.currentBalance)}
                  </div>

                  <div className="font-medium">
                    L:{" "}
                    {totals.ledgerRunningBalance === null ||
                    totals.ledgerRunningBalance === undefined
                      ? "-"
                      : nf(totals.ledgerRunningBalance)}
                  </div>
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(totals.totalSaleQty)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(totals.totalSalePcs)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(totals.totalSaleAmount)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(totals.companyWiseReceivedTotal)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(totals.dueLimitTotal)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(totals.dueAmount)}
                </td>

                <td className="border border-gray-300 p-2">-</td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <p className="print-black">No data available.</p>
        )}
      </div>

      <div className="print-black mt-6 grid grid-cols-3 gap-6">
        <Signature name="Prepared By" />
        <Signature name="Authorized By" />
        <Signature name="Approved By" />
      </div>
    </div>
  );
}
