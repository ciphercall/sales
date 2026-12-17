import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";

import Button from "@/old/components/ui/Button.jsx";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import Signature from "@/old/components/ui/Signature.jsx";
import EmpSalesGroupService from "@/services/EmpSalesGroupService.js";

const nf = (n) =>
  Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 });

const safeDate = (d) => {
  const x = dayjs(d);
  return x.isValid() ? x.format("DD-MM-YYYY") : "-";
};

const formatSalesPerson = (person) => {
  const rawName = String(person?.employeeName || "").trim();

  if (!rawName) return "-";

  return rawName.replace(/\s*\(emp-[^)]+\)\s*$/i, "").trim();
};

const parseCsv = (v) => {
  const s = String(v || "").trim();
  if (!s || s === "all") return [];
  return s
    .split(",")
    .map((x) => String(x).trim())
    .filter(Boolean)
    .filter((x) => x !== "all");
};

export default function ChicksDealerSaleReportPrint() {
  const [sp] = useSearchParams();
  const service = useMemo(() => new EmpSalesGroupService(), []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resp, setResp] = useState({ filters: {}, totals: {}, data: [] });

  const startDate =
    sp.get("startDate") || dayjs().startOf("month").format("YYYY-MM-DD");
  const endDate = sp.get("endDate") || dayjs().format("YYYY-MM-DD");

  const depotIds = parseCsv(sp.get("depotId"));
  const zoneId = sp.get("zoneId") || "";
  const dealerIds = parseCsv(sp.get("dealerId"));

  const dateRangeLabel = `${safeDate(startDate)} to ${safeDate(endDate)}`;

  useEffect(() => {
    let mounted = true;

    (async () => {
      setLoading(true);
      setError("");

      try {
        const payload = {
          depotId: depotIds,
          zoneId,
          dealerId: dealerIds,
          startDate,
          endDate,
        };

        const result = await service.getChicksDealerSaleSummary(payload);

        if (!mounted) return;

        setResp({
          filters: result?.filters || {},
          totals: result?.totals || {},
          data: Array.isArray(result?.data) ? result.data : [],
        });
      } catch (e) {
        if (!mounted) return;
        setError(
          e?.response?.data?.message ||
            e?.message ||
            "Failed to load print report",
        );
        setResp({ filters: {}, totals: {}, data: [] });
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [service, startDate, endDate, sp.toString()]);

  const totals = resp?.totals || {};
  const rows = resp?.data || [];

  return (
    <div className="print-black p-4">
      <style>
        {`
          @media print {
            @page { size: A4 landscape; margin: 8mm; }
            body { color: black !important; background: white !important; }
            .print-black { color: black !important; }
            table, th, td { color: black !important; border-color: black !important; }
            .print-hidden { display: none !important; }
          }
        `}
      </style>

      <LetterHead />

      <div className="print-hidden flex gap-4">
        <Button
          onClick={() => window.print()}
          text={"Print"}
          icon={"heroicons:printer"}
          className="btn-sm bg-success-600 text-white"
        />
        <Link to="/old-all-sales-reports/chicks-dealer-sale-report">
          <Button
            text={"Go Back"}
            icon={"heroicons:arrow-left"}
            className="btn-sm bg-primary-600 text-white"
          />
        </Link>
      </div>

      <br />
      <h6 className="print-black text-center">Chicks Dealer Sale Report</h6>

      <div className="print-black mt-2 text-center text-sm">
        <div>
          <b>Date Range:</b> {dateRangeLabel}
        </div>
        <div className="text-center text-xs">
          <b>Printed At:</b> {dayjs().format("DD-MM-YYYY hh:mm A")}
        </div>
      </div>

      <br />

      {loading ? (
        <div className="print-black">Loading...</div>
      ) : error ? (
        <div className="print-black">{error}</div>
      ) : rows.length ? (
        <table className="w-full table-auto border-collapse border border-gray-300 text-[11px]">
          <thead>
            <tr>
              <th className="w-[35px] border border-gray-300 p-2 text-center">
                SN
              </th>
              <th className="border border-gray-300 p-2 text-left">Dealer</th>
              <th className="border border-gray-300 p-2 text-center">
                Balance
              </th>
              <th className="border border-gray-300 p-2 text-right">S Qty</th>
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
            {rows.map((r, idx) => (
              <tr key={`${r.dealerId || "dealer"}-${idx}`}>
                <td className="w-[35px] border border-gray-300 p-2 text-center">
                  {idx + 1}
                </td>
                {/* <td className="border border-gray-300 p-2">
                  <div className="font-bold">{r.tradeName || "-"}</div>
                </td> */}
                <td className="border border-gray-300 p-2 align-top">
                  <div className="font-bold">{r.tradeName || "-"}</div>

                  {Array.isArray(r.salesPersons) &&
                  r.salesPersons.length > 0 ? (
                    <div className="mt-1 text-[9px] leading-4">
                      <span className="font-semibold">Sales: </span>

                      <span>
                        {r.salesPersons
                          .map(formatSalesPerson)
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                  ) : null}
                </td>

                <td className="border border-gray-300 p-2 text-center">
                  <div className="font-medium">C: {nf(r.currentBalance)}</div>
                  <div className="font-medium">
                    L:{" "}
                    {r.ledgerRunningBalance === null
                      ? "-"
                      : nf(r.ledgerRunningBalance)}
                  </div>
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(r.totalSaleQty)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(r.totalSaleAmount)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(r.companyWiseReceivedTotal)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(r.dueLimit)}
                </td>

                <td className="border border-gray-300 p-2 text-right">
                  {nf(r.dueAmount)}
                </td>

                <td className="border border-gray-300 p-2">
                  {(r.companyWiseReceived || []).length ? (
                    <ul className="list-disc pl-4 text-[10px]">
                      {r.companyWiseReceived.map((c, i) => (
                        <li key={i}>
                          {c.companyName} : {nf(c.amount)}
                        </li>
                      ))}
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

      <div className="print-black mt-6 grid grid-cols-3 gap-6">
        <div>
          <Signature name="Prepared By" />
        </div>
        <div>
          <Signature name="Authorized By" />
        </div>
        <div>
          <Signature name="Approved By" />
        </div>
      </div>
    </div>
  );
}
