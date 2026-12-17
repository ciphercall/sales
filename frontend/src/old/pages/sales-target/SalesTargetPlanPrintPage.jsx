import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiArrowLeft, FiPrinter } from "react-icons/fi";

import SalesTargetPlanService from "@/services/SalesTargetPlanService.js";
import ZoneService from "@/services/ZoneService.js";
import EmployeeService from "@/services/EmployeeService.js";
import LetterHead from "@/old/components/encaps/print/LetterHead.jsx";
import CompanyService from "@/services/CompanyService.js";

const numberValue = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value) =>
  numberValue(value).toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.mergedData)) return response.mergedData;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.mergedData)) {
    return response.data.mergedData;
  }

  return [];
};

const findName = (list, value, idKeys, nameKeys, fallback = "-") => {
  const found = list.find((item) =>
    idKeys.some((key) => String(item?.[key] ?? "") === String(value ?? "")),
  );

  if (!found) return fallback;

  for (const key of nameKeys) {
    if (found?.[key]) return found[key];
  }

  return fallback;
};

const getPlanTotal = (zones = []) =>
  zones.reduce(
    (total, zone) => ({
      targetQty: total.targetQty + numberValue(zone?.targetQty),

      targetBagQty: total.targetBagQty + numberValue(zone?.targetBagQty),

      targetWeightKg: total.targetWeightKg + numberValue(zone?.targetWeightKg),

      targetAmount: total.targetAmount + numberValue(zone?.targetAmount),
    }),
    {
      targetQty: 0,
      targetBagQty: 0,
      targetWeightKg: 0,
      targetAmount: 0,
    },
  );

const getMonthName = (month) => {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  return months[Number(month) - 1] || "-";
};

export default function SalesTargetPlanPrintPage() {
  const [searchParams] = useSearchParams();

  const service = useMemo(() => new SalesTargetPlanService(), []);

  const zoneService = useMemo(() => new ZoneService(), []);
  const employeeService = useMemo(() => new EmployeeService(), []);
  const companyService = useMemo(() => new CompanyService(), []);

  const [plans, setPlans] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [zones, setZones] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const filters = useMemo(
    () => ({
      search: searchParams.get("search") || "",
      companyId: searchParams.get("companyId") || "",
      year: searchParams.get("year") || "",
      month: searchParams.get("month") || "",
      status: searchParams.get("status") || "",
      periodType: searchParams.get("periodType") || "",
      zoneId: searchParams.get("zoneId") || "",
      employeeId: searchParams.get("employeeId") || "",
      fromDate: searchParams.get("fromDate") || "",
      toDate: searchParams.get("toDate") || "",
    }),
    [searchParams],
  );

  useEffect(() => {
    const loadPrintData = async () => {
      setLoading(true);
      setError("");

      try {
        const [firstResponse, companyResponse, zoneResponse, employeeResponse] =
          await Promise.all([
            service.getAll({
              ...filters,
              page: 1,
              limit: 500,
            }),
            companyService.getAll(),
            zoneService.getAll(),
            employeeService.getSalesEmpList(),
          ]);

        const firstPageData = Array.isArray(firstResponse?.data)
          ? firstResponse.data
          : [];

        const lastPage = Number(firstResponse?.meta?.last_page || 1);

        let allPlans = [...firstPageData];

        /*
         * API limit সর্বোচ্চ 500 হলেও সব pagination page
         * load করে print করা হবে।
         */
        if (lastPage > 1) {
          const requests = [];

          for (let page = 2; page <= lastPage; page += 1) {
            requests.push(
              service.getAll({
                ...filters,
                page,
                limit: 500,
              }),
            );
          }

          const remainingResponses = await Promise.all(requests);

          remainingResponses.forEach((response) => {
            if (Array.isArray(response?.data)) {
              allPlans = [...allPlans, ...response.data];
            }
          });
        }

        setPlans(allPlans);
        setCompanies(getList(companyResponse));
        setZones(getList(zoneResponse));
        setEmployees(getList(employeeResponse));
      } catch (err) {
        setPlans([]);
        setError(err?.response?.data?.message || "Failed to load print data.");
      } finally {
        setLoading(false);
      }
    };

    loadPrintData();
  }, [service, companyService, zoneService, employeeService, filters]);

  const grandTotal = useMemo(
    () =>
      plans.reduce(
        (total, plan) => {
          const planTotal = getPlanTotal(plan?.zones || []);

          return {
            targetQty: total.targetQty + planTotal.targetQty,

            targetBagQty: total.targetBagQty + planTotal.targetBagQty,

            targetWeightKg: total.targetWeightKg + planTotal.targetWeightKg,

            targetAmount: total.targetAmount + planTotal.targetAmount,
          };
        },
        {
          targetQty: 0,
          targetBagQty: 0,
          targetWeightKg: 0,
          targetAmount: 0,
        },
      ),
    [plans],
  );

  if (loading) {
    return (
      <div className="p-10 text-center font-semibold">
        Loading print data...
      </div>
    );
  }

  if (error) {
    return <div className="p-10 text-center text-red-600">{error}</div>;
  }

  return (
    <div className="print-page">
      <style>{`
        @page {
          size: A4 landscape;
          margin: 10mm;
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
          padding: 18px;
        }

        .print-header {
          text-align: center;
          margin-bottom: 15px;
        }

        .print-header h1 {
          margin: 0;
          font-size: 22px;
        }

        .print-header p {
          margin: 5px 0 0;
          font-size: 12px;
        }

        .filter-info {
          margin-bottom: 12px;
          padding: 8px;
          border: 1px solid #d1d5db;
          font-size: 11px;
        }

        .print-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 10px;
        }

        .print-table th,
        .print-table td {
          padding: 6px;
          border: 1px solid #9ca3af;
          text-align: left;
          vertical-align: top;
        }

        .print-table th {
          background: #e5e7eb;
          font-weight: 700;
        }

        .print-table tfoot td {
          background: #f3f4f6;
          font-weight: 700;
        }

        .number {
          text-align: right !important;
          white-space: nowrap;
        }

        .employee-name {
          display: block;
          margin-bottom: 3px;
        }

        .print-actions {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 12px;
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
  padding: 8px 18px;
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

        .no-data {
          padding: 25px !important;
          text-align: center !important;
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
      <LetterHead />
      <div className="print-actions no-print">
        <button
          type="button"
          className="action-button back-button"
          onClick={() => {
            window.location.href = "/old-employee-target-plan/sales-target-plans";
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

      <header className="print-header">
        <h1>Sales Target Plan Report</h1>

        <p>
          Total Records: {plans.length} | Printed: {new Date().toLocaleString()}
        </p>
      </header>

      <div className="filter-info">
        <strong>Applied Filters:</strong>{" "}
        {filters.search ? `Search: ${filters.search}, ` : ""}
        {filters.year ? `Year: ${filters.year}, ` : ""}
        {filters.month ? `Month: ${getMonthName(filters.month)}, ` : ""}
        {filters.status ? `Status: ${filters.status}, ` : ""}
        {filters.fromDate ? `From: ${filters.fromDate}, ` : ""}
        {filters.toDate ? `To: ${filters.toDate}` : ""}
        {!Object.values(filters).some(Boolean) && "All Data"}
      </div>

      <table className="print-table">
        <thead>
          <tr>
            <th>SL</th>
            <th>Code</th>
            <th>Target Name</th>
            <th>Company</th>
            <th>Zones</th>
            <th>Employees</th>
            <th className="number">Qty</th>
            <th className="number">Bags</th>
            <th className="number">Weight (KG)</th>
            <th className="number">Amount</th>
            <th>Period</th>
            <th>Duration</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {!plans.length ? (
            <tr>
              <td colSpan={13} className="no-data">
                No sales target data found.
              </td>
            </tr>
          ) : (
            plans.map((plan, index) => {
              const planZones = Array.isArray(plan?.zones) ? plan.zones : [];

              const planEmployees = planZones.flatMap(
                (zone) => zone?.children || [],
              );

              const uniqueEmployeeIds = [
                ...new Set(
                  planEmployees
                    .map((employee) => employee?.employeeId)
                    .filter(Boolean),
                ),
              ];

              const total = getPlanTotal(planZones);

              return (
                <tr key={plan.id}>
                  <td>{index + 1}</td>

                  <td>{plan.targetCode || "-"}</td>

                  <td>{plan.targetName || "-"}</td>

                  <td className="">
                    {findName(
                      companies,
                      plan.companyId,
                      ["companyId", "id"],
                      ["nameEn", "companyName", "name"],
                      `Company #${plan.companyId || "-"}`,
                    )}
                  </td>

                  <td>
                    {planZones.length
                      ? planZones
                          .map((zone) =>
                            findName(
                              zones,
                              zone.zoneId,
                              ["zoneId", "id"],
                              ["zoneName", "name"],
                              `Zone #${zone.zoneId}`,
                            ),
                          )
                          .join(", ")
                      : "-"}
                  </td>

                  <td>
                    {uniqueEmployeeIds.length
                      ? uniqueEmployeeIds.map((employeeId) => (
                          <span key={employeeId} className="employee-name">
                            {findName(
                              employees,
                              employeeId,
                              ["employeeId", "id"],
                              ["employeeName", "name"],
                              `Employee #${employeeId}`,
                            )}
                          </span>
                        ))
                      : "-"}
                  </td>

                  <td className="number">{formatNumber(total.targetQty)}</td>

                  <td className="number">{formatNumber(total.targetBagQty)}</td>

                  <td className="number">
                    {formatNumber(total.targetWeightKg)}
                  </td>

                  <td className="number">{formatNumber(total.targetAmount)}</td>

                  <td>
                    {plan.periodType || "-"}
                    <br />
                    {getMonthName(plan.month)} / {plan.year}
                  </td>

                  <td>
                    {plan.fromDate || "-"}
                    <br />
                    to {plan.toDate || "-"}
                  </td>

                  <td>{plan.status || "-"}</td>
                </tr>
              );
            })
          )}
        </tbody>

        {!!plans.length && (
          <tfoot>
            <tr>
              <td colSpan={6}>Grand Total</td>

              <td className="number">{formatNumber(grandTotal.targetQty)}</td>

              <td className="number">
                {formatNumber(grandTotal.targetBagQty)}
              </td>

              <td className="number">
                {formatNumber(grandTotal.targetWeightKg)}
              </td>

              <td className="number">
                {formatNumber(grandTotal.targetAmount)}
              </td>

              <td colSpan={3} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
