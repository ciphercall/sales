import React, { useEffect, useMemo, useState } from "react";

import "./SalesEmployeeFlatPrint.css";

const SalesEmployeeFlatPrint = () => {
  const [printData, setPrintData] = useState(null);

  useEffect(() => {
    try {
      const savedData = localStorage.getItem("salesEmployeeFlatPrintData");

      if (!savedData) {
        return;
      }

      const parsedData = JSON.parse(savedData);

      setPrintData(parsedData);
    } catch (error) {
      console.error("Print data parse error:", error);
    }
  }, []);

  const generatedDate = useMemo(() => {
    if (!printData?.generatedAt) {
      return formatDateTime(new Date());
    }

    return formatDateTime(new Date(printData.generatedAt));
  }, [printData]);

  if (!printData) {
    return (
      <div className="sefp-empty-page">
        <div className="sefp-empty-card">
          <h2>Print data পাওয়া যায়নি</h2>

          <p>Employee list page থেকে আবার Print button click করুন।</p>

          <button type="button" onClick={() => window.close()}>
            Close
          </button>
        </div>
      </div>
    );
  }

  const employees = Array.isArray(printData.employees)
    ? printData.employees
    : [];

  return (
    <div className="sefp-page">
      <style>{`
        @page {
          size: A4 landscape;
          margin: 8mm;
        }
      `}</style>

      <div className="sefp-action-bar no-print">
        <button
          type="button"
          className="sefp-back-button"
          onClick={() => window.close()}
        >
          Close
        </button>

        <button
          type="button"
          className="sefp-print-button"
          onClick={() => window.print()}
        >
          Print
        </button>
      </div>

      <main className="sefp-document">
        <header className="sefp-header">
          <div className="sefp-company">
            <div className="sefp-logo">Sales & Accounts</div>

            <div>
              <h1>Demo Trading Ltd.</h1>

              <p>Sales & Accounts Management System</p>
            </div>
          </div>

          <div className="sefp-report-meta">
            <span>Report Date</span>
            <strong>{generatedDate}</strong>
          </div>
        </header>

        <section className="sefp-title">
          <h2>Sales Employee List</h2>

          <p>Approved sales employee setup and zone assignment report</p>
        </section>

        <section className="sefp-filter-summary">
          <div>
            <span>Employee</span>

            <strong>{printData?.filters?.employee || "All Employees"}</strong>
          </div>

          <div>
            <span>Zone</span>

            <strong>{printData?.filters?.zone || "All Zones"}</strong>
          </div>

          <div>
            <span>Department</span>

            <strong>
              {printData?.filters?.department || "All Departments"}
            </strong>
          </div>

          <div>
            <span>Total Employees</span>

            <strong>{employees.length}</strong>
          </div>
        </section>

        <section className="sefp-table-section">
          <table className="sefp-table">
            <thead>
              <tr>
                <th className="sefp-sl">SL</th>
                <th>Employee</th>
                <th>Contact</th>
                <th>Company</th>
                <th>Sector</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Zone</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {employees.length === 0 ? (
                <tr>
                  <td colSpan="9" className="sefp-no-data">
                    No employee data found.
                  </td>
                </tr>
              ) : (
                employees.map((employee, index) => (
                  <tr key={employee.id}>
                    <td className="sefp-center">{index + 1}</td>

                    <td>
                      <strong>{employee.employeeName || "-"}</strong>

                      <small>ID: {employee.employeeId || "-"}</small>
                    </td>

                    <td>
                      <span>{employee.phone_number || "-"}</span>

                      <small>Office: {employee.officeNumber || "-"}</small>
                    </td>

                    <td>{employee.companyName || "-"}</td>

                    <td>{employee.sectorName || "-"}</td>

                    <td>{employee.departmentName || "-"}</td>

                    <td>{employee.designationName || "-"}</td>

                    <td>{employee.zoneName || "Not Assigned"}</td>

                    <td>
                      <span className="sefp-status">
                        {employee.status || "approved"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>

        <footer className="sefp-footer">
          <div>
            <span>Prepared by</span>
            <strong>_________________________</strong>
          </div>

          <div>
            <span>Checked by</span>
            <strong>_________________________</strong>
          </div>

          <div>
            <span>Approved by</span>
            <strong>_________________________</strong>
          </div>
        </footer>

        <div className="sefp-print-footer">
          <span>Generated from Sales & Accounts</span>

          <span>Total approved employees: {employees.length}</span>
        </div>
      </main>
    </div>
  );
};

const formatDateTime = (date) => {
  if (!date || Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
};

export default SalesEmployeeFlatPrint;
