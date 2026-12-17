import React, { useEffect, useMemo, useState } from "react";

import { useSearchParams } from "react-router-dom";

import { FiArrowLeft, FiPrinter } from "react-icons/fi";

import SalesTargetPlanService from "@/services/SalesTargetPlanService.js";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";

const numberValue = (value) => {
  const number = Number(value);

  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value, maximumFractionDigits = 2) =>
  numberValue(value).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits,
  });

const formatMonth = (month, year) => {
  if (!month || !year) return "-";

  return new Date(Number(year), Number(month) - 1, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const formatDate = (value) => {
  if (!value) return "-";

  const parts = String(value).split("-");

  if (parts.length !== 3) return value;

  return `${parts[2]}-${parts[1]}-${parts[0]}`;
};

export default function SalesTargetAchievementPrintPage() {
  const [searchParams] = useSearchParams();

  const service = useMemo(() => new SalesTargetPlanService(), []);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const filters = useMemo(
    () => ({
      targetPlanId: searchParams.get("targetPlanId") || "",

      zoneId: searchParams.get("zoneId") || "",

      employeeId: searchParams.get("employeeId") || "",
    }),
    [searchParams],
  );

  useEffect(() => {
    const loadReport = async () => {
      if (!filters.targetPlanId) {
        setError("Target Plan ID is required.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await service.getAchievementReport(filters);

        setReport(response?.data || null);
      } catch (err) {
        setReport(null);

        setError(
          err?.response?.data?.message ||
            err?.response?.data?.error ||
            "Failed to load target achievement report.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadReport();
  }, [service, filters]);

  if (loading) {
    return (
      <div className="p-10 text-center font-semibold">
        Loading print report...
      </div>
    );
  }

  if (error) {
    return <div className="p-10 text-center text-red-600">{error}</div>;
  }

  if (!report) {
    return <div className="p-10 text-center">No report data found.</div>;
  }

  const plan = report?.plan || {};

  const zones = Array.isArray(report?.zones) ? report.zones : [];

  const grandTotal = report?.grandTotal || {};

  let serial = 0;

  return (
    <div className="print-page">
      <style>{`
          @page {
            size: A4 landscape;
            margin: 7mm;
          }
  
          * {
            box-sizing: border-box;
          }
  
          body {
            margin: 0;
            color: #111827;
            background: #ffffff;
            font-family: Arial, sans-serif;
          }
  
          .print-page {
            width: 100%;
            padding: 16px;
          }
  
          .print-actions {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            gap: 8px;
            margin-bottom: 12px;
          }
  
          .action-button {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 7px;
            min-width: 100px;
            padding: 8px 16px;
            border: 0;
            border-radius: 6px;
            color: white;
            cursor: pointer;
            font-size: 13px;
            font-weight: 600;
          }
  
          .back-button {
            background: #475569;
          }
  
          .back-button:hover {
            background: #334155;
          }
  
          .print-button {
            background: #4f46e5;
          }
  
          .print-button:hover {
            background: #4338ca;
          }
  
          .report-heading {
            margin: 10px 0 12px;
            text-align: center;
          }
  
          .report-heading h1 {
            margin: 0;
            font-size: 18px;
          }
  
          .report-heading h2 {
            margin: 4px 0 0;
            font-size: 15px;
          }
  
          .report-heading p {
            margin: 4px 0 0;
            font-size: 10px;
          }
  
          .plan-info {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            margin-bottom: 10px;
            border: 1px solid #94a3b8;
            font-size: 9px;
          }
  
          .plan-info div {
            padding: 5px 7px;
            border-right: 1px solid #94a3b8;
          }
  
          .plan-info div:last-child {
            border-right: 0;
          }
  
          .report-table {
            width: 100%;
            border-collapse: collapse;
            table-layout: auto;
            font-size: 8px;
          }
  
          .report-table th,
          .report-table td {
            padding: 4px;
            border: 1px solid #64748b;
            vertical-align: top;
          }
  
          .report-table th {
            background: #e2e8f0;
            text-align: center;
            font-weight: 700;
          }
  
          .text-center {
            text-align: center;
          }
  
          .text-right {
            text-align: right;
          }
  
          .vertical-middle {
            vertical-align: middle !important;
          }
  
          .employee-name {
            font-weight: 600;
          }
  
          .zone-total td {
            background: #eef2ff;
            font-weight: 700;
          }
  
          .grand-total td {
            color: #ffffff;
            background: #1e293b;
            font-weight: 700;
          }
  
          .return-value {
            color: #dc2626;
          }
  
          .signature-area {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 45px;
            margin-top: 50px;
            padding: 0 20px;
          }
  
          .signature {
            padding-top: 5px;
            border-top: 1px solid #111827;
            text-align: center;
            font-size: 9px;
            font-weight: 600;
          }
  
          .no-data {
            padding: 25px !important;
            text-align: center;
          }
  
          @media print {
            .no-print {
              display: none !important;
            }
  
            .print-page {
              padding: 0;
            }
  
            thead {
              display: table-header-group;
            }
  
            tfoot {
              display: table-footer-group;
            }
  
            tr {
              break-inside: avoid;
            }
          }
        `}</style>

      {/* Letterhead */}
      <LetterHead />

      {/* Back এবং Print */}
      <div className="print-actions no-print">
        <button
          type="button"
          className="action-button back-button"
          onClick={() => {
            window.location.href = "/old-employee-target-plan/sales-target-plan-report";
          }}
        >
          <FiArrowLeft />
          Back
        </button>

        <button
          type="button"
          className="action-button print-button"
          onClick={() => window.print()}
        >
          <FiPrinter />
          Print
        </button>
      </div>

      {/* Report title */}
      <header className="report-heading">
        <h1>{plan.companyName || "Company"}</h1>

        <h2>Officer-wise Sales Target Achievement Report</h2>

        <p>
          {plan.targetCode || "-"} — {plan.targetName || "-"}
        </p>
      </header>

      {/* Plan information */}
      <div className="plan-info">
        <div>
          <strong>Month:</strong> {formatMonth(plan.month, plan.year)}
        </div>

        <div>
          <strong>Period:</strong> {formatDate(plan.fromDate)} to{" "}
          {formatDate(plan.toDate)}
        </div>

        <div>
          <strong>Status:</strong> {plan.status || "-"}
        </div>

        <div>
          <strong>Total Zones:</strong> {zones.length}
        </div>
      </div>

      {/* Report table */}
      <table className="report-table">
        <thead>
          <tr>
            <th>SL</th>
            <th>Month</th>
            <th>Zone</th>
            <th>Employee Name</th>
            <th>Designation</th>
            <th>Target Ton</th>
            <th>Zone Target</th>
            <th>Sold Bag</th>
            <th>Return Bag</th>
            <th>Achieve Bag</th>
            <th>Achievement Ton</th>
            <th>Achievement %</th>
            <th>Honorarium</th>
          </tr>
        </thead>

        <tbody>
          {!zones.length ? (
            <tr>
              <td colSpan={13} className="no-data">
                No target achievement data found.
              </td>
            </tr>
          ) : (
            zones.map((zone) => {
              const employees = Array.isArray(zone?.employees)
                ? zone.employees
                : [];

              return (
                <React.Fragment key={zone.zoneLineId || zone.zoneId}>
                  {employees.map((employee, index) => {
                    serial += 1;

                    return (
                      <tr key={employee.targetLineId || employee.employeeId}>
                        <td className="text-center">{serial}</td>

                        <td>{formatMonth(plan.month, plan.year)}</td>

                        {index === 0 && (
                          <td
                            rowSpan={employees.length}
                            className="vertical-middle text-center"
                          >
                            <strong>
                              {zone.zoneName || `Zone #${zone.zoneId}`}
                            </strong>
                          </td>
                        )}

                        <td className="employee-name">
                          {employee.employeeName ||
                            `Employee #${employee.employeeId}`}
                        </td>

                        <td>{employee.designationName || "-"}</td>

                        <td className="text-right">
                          {formatNumber(employee.targetTon, 4)}
                        </td>

                        {index === 0 && (
                          <td
                            rowSpan={employees.length}
                            className="vertical-middle text-right"
                          >
                            <strong>
                              {formatNumber(zone.savedZoneTargetTon, 4)}
                            </strong>
                          </td>
                        )}

                        <td className="text-right">
                          {formatNumber(employee.soldBagQty, 4)}
                        </td>

                        <td className="return-value text-right">
                          {formatNumber(employee.returnBagQty, 4)}
                        </td>

                        <td className="text-right">
                          <strong>
                            {formatNumber(employee.achievementBagQty, 4)}
                          </strong>
                        </td>

                        <td className="text-right">
                          <strong>
                            {formatNumber(employee.achievementTon, 4)}
                          </strong>
                        </td>

                        <td className="text-right">
                          {formatNumber(employee.achievementPercent, 2)}%
                        </td>

                        <td className="text-right">
                          {formatNumber(employee.honorarium, 2)}
                        </td>
                      </tr>
                    );
                  })}

                  <tr className="zone-total">
                    <td colSpan={5} className="text-right">
                      {zone.zoneName || "Zone"} Total
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.totals?.targetTon, 4)}
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.savedZoneTargetTon, 4)}
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.totals?.soldBagQty, 4)}
                    </td>

                    <td className="return-value text-right">
                      {formatNumber(zone.totals?.returnBagQty, 4)}
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.totals?.achievementBagQty, 4)}
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.totals?.achievementTon, 4)}
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.totals?.achievementPercent, 2)}%
                    </td>

                    <td className="text-right">
                      {formatNumber(zone.totals?.honorarium, 2)}
                    </td>
                  </tr>
                </React.Fragment>
              );
            })
          )}
        </tbody>

        {!!zones.length && (
          <tfoot>
            <tr className="grand-total">
              <td colSpan={5} className="text-right">
                Grand Total
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.targetTon, 4)}
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.targetTon, 4)}
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.soldBagQty, 4)}
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.returnBagQty, 4)}
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.achievementBagQty, 4)}
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.achievementTon, 4)}
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.achievementPercent, 2)}%
              </td>

              <td className="text-right">
                {formatNumber(grandTotal.honorarium, 2)}
              </td>
            </tr>
          </tfoot>
        )}
      </table>

      {/* Signatures */}
      <div className="signature-area">
        <div className="signature">Sr. Manager</div>

        <div className="signature">AGM</div>

        <div className="signature">AGM Accounts</div>

        <div className="signature">GM</div>

        <div className="signature">MD</div>
      </div>
    </div>
  );
}
